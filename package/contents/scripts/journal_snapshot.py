#!/usr/bin/env python3
"""Local, opt-in, short-lived snapshots of the accessible systemd journal."""
import argparse
import datetime as dt
import fcntl
import os
from pathlib import Path
import re
import select
import stat
import subprocess
import tempfile
import time

INTERVAL = 600
RETENTION = 1800
MAX_BYTES = 64 * 1024 * 1024
NAME = re.compile(r"^journal-\d{8}T\d{6}Z--\d{8}T\d{6}Z\.log$")
TEMP_NAME = re.compile(r"^\.snapshot-[a-z0-9_]{8}$")


def state_dir():
    root = Path(os.environ.get("XDG_STATE_HOME") or Path.home() / ".local/state")
    return root / "glassy-system-monitor" / "journal"


def stamp(epoch):
    return dt.datetime.fromtimestamp(epoch, dt.timezone.utc).strftime("%Y%m%dT%H%M%SZ")


def window(now):
    end = int(now) // INTERVAL * INTERVAL
    return end - INTERVAL, end


def filename(start, end):
    return f"journal-{stamp(start)}--{stamp(end)}.log"


def private_dir(path):
    path.mkdir(parents=True, mode=0o700, exist_ok=True)
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid():
        raise RuntimeError("Journal output must be a real directory owned by the current user")
    path.chmod(0o700)


def prune(path, now):
    for item in path.iterdir():
        if not (NAME.fullmatch(item.name) or TEMP_NAME.fullmatch(item.name)):
            continue
        try:
            info = item.lstat()
            if stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid() and now - info.st_mtime >= RETENTION:
                item.unlink()
        except FileNotFoundError:
            pass


def command(start, end):
    # journalctl bounds are inclusive. Exclude the next window's first instant.
    return ["journalctl", "--no-pager", "--quiet", "--output=short-iso-precise",
            f"--since=@{start}", f"--until=@{end - 1}.999999"]


def capture(path, start, end, max_bytes=MAX_BYTES):
    target = path / filename(start, end)
    if target.exists() or target.is_symlink():
        return False
    # Write privately; publish only when the snapshot is complete.
    fd, tmp = tempfile.mkstemp(prefix=".snapshot-", dir=path)
    proc = None
    try:
        with os.fdopen(fd, "wb") as out:
            out.write(f"# UTC window [{stamp(start)}, {stamp(end)})\n"
                      "# Accessible systemd journal; system records depend on account permissions.\n".encode())
            proc = subprocess.Popen(command(start, end), stdout=subprocess.PIPE,
                                    stderr=subprocess.STDOUT)
            written = 0
            truncated = False
            try:
                deadline = time.monotonic() + 60
                while True:
                    remaining = deadline - time.monotonic()
                    if remaining <= 0 or not select.select([proc.stdout], [], [], remaining)[0]:
                        raise TimeoutError("journalctl snapshot timed out")
                    chunk = os.read(proc.stdout.fileno(), 65536)
                    if not chunk:
                        break
                    room = max_bytes - written
                    if len(chunk) > room:
                        out.write(chunk[:room])
                        truncated = True
                        proc.terminate()
                        break
                    out.write(chunk)
                    written += len(chunk)
                code = proc.wait(timeout=15)
            finally:
                if proc.poll() is None:
                    proc.kill()
                    proc.wait()
                proc.stdout.close()
            if truncated:
                out.write(b"\n# TRUNCATED: configured size limit reached; see the original journal for remaining entries.\n")
            elif code:
                raise RuntimeError(f"journalctl exited with {code}; snapshot not published")
            out.flush()
            os.fsync(out.fileno())
        os.replace(tmp, target)
        return True
    finally:
        try:
            os.unlink(tmp)
        except FileNotFoundError:
            pass


def run(path, now=None, max_bytes=MAX_BYTES, managed=False):
    private_dir(path)
    lock = os.open(path / ".lock", os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    try:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        now = time.time() if now is None else now
        prune(path, now)
        if managed and not enabled(path):
            return False
        start, end = window(now)
        return capture(path, start, end, max_bytes)
    except BlockingIOError:
        return False
    finally:
        os.close(lock)


def enabled(path):
    try:
        info = (path / ".enabled").lstat()
        return stat.S_ISREG(info.st_mode) and info.st_uid == os.getuid()
    except FileNotFoundError:
        return False


def set_enabled(path, value):
    private_dir(path)
    flag = path / ".enabled"
    if value:
        fd = os.open(flag, os.O_CREAT | os.O_WRONLY | os.O_NOFOLLOW, 0o600)
        os.close(fd)
    else:
        flag.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--directory", type=Path, default=state_dir())
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--managed", action="store_true", help="Collect only when enabled; always prune")
    mode.add_argument("--set-enabled", choices=("yes", "no"))
    mode.add_argument("--enabled", action="store_true", help="Check collection flag")
    mode.add_argument("--directory-url", action="store_true", help="Prepare directory and print its file URL")
    parser.add_argument("--max-mib", type=int, default=64,
                        help="Maximum journal payload per snapshot; truncation is marked")
    args = parser.parse_args()
    if not 1 <= args.max_mib <= 1024:
        parser.error("--max-mib must be between 1 and 1024")
    if args.set_enabled is not None:
        set_enabled(args.directory, args.set_enabled == "yes")
    elif args.enabled:
        raise SystemExit(0 if enabled(args.directory) else 1)
    elif args.directory_url:
        private_dir(args.directory)
        print(args.directory.absolute().as_uri())
    else:
        run(args.directory, max_bytes=args.max_mib * 1024 * 1024, managed=args.managed)


if __name__ == "__main__":
    main()

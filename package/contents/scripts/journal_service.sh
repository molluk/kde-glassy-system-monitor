#!/bin/sh
# Explicit local operations only. No privileges, networking or automatic opt-in.
set -eu
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
bin="$HOME/.local/lib/glassy-system-monitor"
units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
timer=glassy-journal.timer
service=glassy-journal.service
snapshot() { python3 "$src/journal_snapshot.py" "$@"; }

prepare() {
    command -v python3 >/dev/null
    command -v journalctl >/dev/null
    command -v systemctl >/dev/null
    install -d -m 700 "$bin"
    install -d "$units"
    install -m 600 "$src/journal_snapshot.py" "$bin/journal_snapshot.py"
    install -m 644 "$src/systemd/$service" "$units/$service"
    install -m 644 "$src/systemd/$timer" "$units/$timer"
    systemctl --user daemon-reload
}
stop_existing() {
    systemctl --user show-environment >/dev/null
    state=$(systemctl --user show "$timer" -p LoadState --value || true)
    if [ "$state" = loaded ]; then
        systemctl --user stop "$timer"
    fi
    state=$(systemctl --user show "$service" -p LoadState --value || true)
    if [ "$state" = loaded ]; then
        systemctl --user stop "$service"
    fi
}
status_ui() {
    command -v python3 >/dev/null
    command -v systemctl >/dev/null
    # An inaccessible manager is an error, not a disabled collector.
    systemctl --user show-environment >/dev/null
    active=no
    if systemctl --user is-active --quiet "$timer"; then active=yes; fi
    if snapshot --enabled; then
        if [ "$active" = yes ]; then
            printf 'enabled\n'
        else
            printf 'inactive\n'
        fi
    elif [ "$active" = yes ]; then
        # Recognize an older timer installed before the explicit opt-in flag.
        execstart=$(systemctl --user show "$service" -p ExecStart --value)
        case "$execstart" in
            *--managed*) printf 'disabled\n' ;;
            *) printf 'legacy\n' ;;
        esac
    else
        printf 'disabled\n'
    fi
}
if [ "$#" -ne 1 ]; then
    echo "Usage: journal_service.sh install|enable|disable|status|status-ui|directory|uninstall" >&2
    exit 2
fi
case "$1" in
    install|enable|disable|uninstall)
        : "${XDG_RUNTIME_DIR:?XDG_RUNTIME_DIR is required for local service control}"
        umask 077
        exec 9>"$XDG_RUNTIME_DIR/glassy-journal-control.lock"
        flock -n 9 || { echo "Another journal operation is running" >&2; exit 1; }
        ;;
esac
case "$1" in
    install|enable)
        stop_existing
        prepare
        snapshot --set-enabled yes
        if ! systemctl --user enable --now "$timer"; then
            snapshot --set-enabled no
            exit 1
        fi
        systemctl --user start --no-block "$service"
        ;;
    disable)
        # Keep the cleanup timer alive, but never read journalctl when disabled.
        stop_existing
        snapshot --set-enabled no
        prepare
        systemctl --user enable --now "$timer"
        systemctl --user start --no-block "$service"
        ;;
    status-ui)
        status_ui
        ;;
    status)
        status_ui
        systemctl --user show "$timer" -p ActiveState -p NextElapseUSecRealtime
        systemctl --user show "$service" -p Result -p ExecMainStatus
        ;;
    directory)
        snapshot --directory-url
        ;;
    uninstall)
        stop_existing
        snapshot --set-enabled no
        if [ -f "$units/$timer" ]; then
            systemctl --user disable "$timer"
        fi
        rm -f "$units/$timer" "$units/$service" "$bin/journal_snapshot.py"
        systemctl --user daemon-reload
        # Preserve existing snapshots; no timer remains after uninstall.
        ;;
    *) echo "Unknown operation: $1" >&2; exit 2 ;;
esac

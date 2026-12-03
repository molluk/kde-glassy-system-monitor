#!/bin/sh
# Explicit installation only. Never enabled automatically by the widget.
set -eu
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
bin="$HOME/.local/lib/glassy-system-monitor"
units="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
if [ "$#" -ne 1 ]; then
    echo "Usage: sh tools/journal_service.sh install|disable|status|uninstall" >&2
    exit 2
fi
case "$1" in
    install)
        command -v python3 >/dev/null
        command -v journalctl >/dev/null
        command -v systemctl >/dev/null
        install -d -m 700 "$bin"
        install -d "$units"
        install -m 600 "$src/journal_snapshot.py" "$bin/journal_snapshot.py"
        install -m 644 "$src/systemd/glassy-journal.service" "$units/glassy-journal.service"
        install -m 644 "$src/systemd/glassy-journal.timer" "$units/glassy-journal.timer"
        systemctl --user daemon-reload
        systemctl --user enable --now glassy-journal.timer
        systemctl --user start glassy-journal.service
        ;;
    disable)
        systemctl --user disable --now glassy-journal.timer
        systemctl --user stop glassy-journal.service
        ;;
    status)
        systemctl --user status glassy-journal.timer --no-pager
        systemctl --user show glassy-journal.service -p Result -p ExecMainStatus
        ;;
    uninstall)
        systemctl --user disable --now glassy-journal.timer
        systemctl --user stop glassy-journal.service
        rm -f "$units/glassy-journal.timer" "$units/glassy-journal.service" "$bin/journal_snapshot.py"
        systemctl --user daemon-reload
        # Saved snapshots are deliberately not deleted on uninstall.
        ;;
    *) echo "Unknown operation: $1" >&2; exit 2 ;;
esac

import QtQuick
import "OsFetch.js" as OsFetch
import "Probes.js" as Probes

// Local, user-triggered service management. Never use a remote monitor's
// command source or a config draft to enable the collector.
Item {
    id: control
    property alias sourceComponent: source.sourceComponent
    property string status: "unknown"
    property string statusError: ""
    property string actionError: ""
    property string operation: ""
    property string pending: ""
    readonly property bool busy: pending !== ""
    readonly property bool collecting: status === "enabled" || status === "legacy"
    readonly property bool canDisable: collecting || status === "inactive"

    function request(op) {
        if (busy || ["status-ui", "enable", "disable", "directory"].indexOf(op) < 0)
            return;
        if (op !== "status-ui")
            actionError = "";
        const url = Qt.resolvedUrl("../scripts/journal_service.sh").toString();
        if (!url.startsWith("file:///")) {
            if (op === "status-ui") {
                status = "error";
                statusError = "Local packaged script unavailable";
            } else
                actionError = "Local packaged script unavailable";
            return;
        }
        const path = decodeURIComponent(url.slice(7));
        operation = op;
        pending = OsFetch.shellCmd("timeout -k 2s 25s sh " + Probes.quote(path) + " " + op + "; printf '\\n__GLASSY_JOURNAL_RC__%s\\n' \"$?\"");
        source.connectSource(pending);
        deadline.restart();
    }
    function finish(stdout, stderr) {
        const op = operation;
        pending = "";
        operation = "";
        deadline.stop();
        const match = /(?:^|\n)__GLASSY_JOURNAL_RC__(\d+)\s*$/.exec(stdout);
        const value = match ? stdout.slice(0, match.index).trim() : "";
        const ok = match && Number(match[1]) === 0;
        const error = String(stderr || "").trim().slice(-500) || (ok ? "" : "Command failed or timed out");
        if (op === "status-ui") {
            if (ok && ["enabled", "disabled", "inactive", "legacy"].indexOf(value) >= 0) {
                status = value;
                statusError = "";
            } else {
                status = "error";
                statusError = error || "Unexpected status";
            }
        } else if (op === "directory") {
            if (!ok || !value.startsWith("file:///") || value.indexOf("\n") >= 0 || !Qt.openUrlExternally(value))
                actionError = error || "Could not open the journal directory";
        } else {
            if (!ok)
                actionError = error;
            // The systemd manager, not the last requested action, is the source of truth.
            Qt.callLater(function() { control.request("status-ui"); });
        }
    }
    CommandSource {
        id: source
        onNewData: function(name, data) {
            if (name !== control.pending)
                return;
            source.disconnectSource(name);
            control.finish(String(data["stdout"] || ""), String(data["stderr"] || ""));
        }
    }
    Timer {
        id: deadline
        interval: 30000
        repeat: false
        onTriggered: {
            source.reset();
            control.finish("", "Command timed out");
        }
    }
}

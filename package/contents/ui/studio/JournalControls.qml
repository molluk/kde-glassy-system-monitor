import QtQuick
import "Theme.js" as Theme

Column {
    id: pane
    required property var studio
    readonly property var service: studio.journalController
    readonly property bool available: service !== null
    spacing: 8
    implicitHeight: childrenRect.height

    function label(value) { return studio.localized(value); }
    function refresh() { if (available && !service.busy) service.request("status-ui"); }

    Timer {
        interval: 5000
        repeat: true
        triggeredOnStart: true
        running: pane.available && pane.visible && pane.studio.onScreen
        onTriggered: pane.refresh()
    }
    Text {
        width: parent.width
        text: pane.label(!pane.available ? "Journal service unavailable" : ({
            enabled: "Collection enabled",
            disabled: "Collection disabled",
            legacy: "Legacy collector active",
            inactive: "Collector inactive — enable again",
            error: "Journal service unavailable"
        })[pane.service.status] || "Checking service status…")
        color: pane.available && pane.service.collecting ? "#55cfa3" : Theme.text
        font.family: Theme.fontFamily
        font.pixelSize: 12
        wrapMode: Text.WordWrap
    }
    Flow {
        width: parent.width
        spacing: 6
        StudioButton {
            width: Math.min(parent.width, implicitWidth)
            height: implicitHeight
            primary: true
            enabled: pane.available && !pane.service.busy && ["disabled", "inactive", "legacy", "error"].indexOf(pane.service.status) >= 0
            text: pane.label("Enable journal collection")
            onClicked: pane.service.request("enable")
        }
        StudioButton {
            width: Math.min(parent.width, implicitWidth)
            height: implicitHeight
            enabled: pane.available && !pane.service.busy && (pane.service.canDisable || pane.service.status === "error")
            text: pane.label("Disable journal collection")
            onClicked: pane.service.request("disable")
        }
        StudioButton {
            width: Math.min(parent.width, implicitWidth)
            height: implicitHeight
            enabled: pane.available && !pane.service.busy
            text: pane.label("Open journal folder")
            onClicked: pane.service.request("directory")
        }
        StudioButton {
            width: Math.min(parent.width, implicitWidth)
            height: implicitHeight
            enabled: pane.available && !pane.service.busy
            text: pane.label("Refresh status")
            onClicked: pane.refresh()
        }
    }
    Text {
        width: parent.width
        visible: pane.available && (pane.service.busy || pane.service.actionError !== "" || pane.service.statusError !== "")
        text: !pane.available ? "" : pane.service.busy ? pane.label("Working…") : pane.label("Journal operation failed — retry") + "\n" + (pane.service.actionError || pane.service.statusError)
        color: Theme.muted
        font.family: Theme.fontFamily
        font.pixelSize: 11
        wrapMode: Text.Wrap
    }
    Text {
        width: parent.width
        text: pane.label("Local machine only") + " · " + pane.label("Files expire after 30 minutes even when collection is disabled.")
        color: Theme.muted
        font.family: Theme.fontFamily
        font.pixelSize: 11
        wrapMode: Text.WordWrap
    }
}

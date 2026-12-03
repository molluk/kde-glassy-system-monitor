import QtQuick
import QtQuick.Layouts
import "SectionModels.js" as SectionModels
import "Sections.js" as Sections
import "GpuTelemetry.js" as Telemetry

ColumnLayout {
    id: section

    required property var monitor
    required property var cfg
    readonly property string sectionId: "cpu"
    // This section's own text and number colours (Colours › Per section).
    readonly property color ink: Sections.sectionColor(cfg, sectionId, "text") || monitor.textColor
    readonly property string numbers: Sections.sectionColor(cfg, sectionId, "value")
    // Shared with the website studio; see SectionModels.js.
    readonly property var model: SectionModels.cpu(monitor, cfg)
    readonly property bool coresShown: (cfg.showCpuCoreUsage === undefined ? model.cores : !!cfg.showCpuCoreUsage) && monitor.corePercents.length > 0
    readonly property real preferredHeight: header.implicitHeight + chart.wantedHeight + legend.implicitHeight + (coresShown ? coreGrid.implicitHeight : 0) + (heatmap.visible ? heatmap.implicitHeight + 4 : 0) + (sensorReadings.visible ? sensorReadings.implicitHeight + 4 : 0) + 12
    readonly property real minimumHeight: preferredHeight - chart.slack

    spacing: 4

    SectionHeader {
        id: header
        fontFamily: section.monitor.fontFamily
        textScale: section.monitor.textScale
        Layout.fillWidth: true
        title: section.model.title
        reading: section.model.reading
        readingColor: section.numbers || (section.model.readingColor || section.ink)
        textColor: section.ink
        monitor: section.monitor
        lineKey: "cpuTotal"
    }

    MetricChart {
        id: chart
        Layout.fillWidth: true
        Layout.fillHeight: true
        Layout.minimumHeight: 40
        monitor: section.monitor
        cfg: section.cfg
        sectionId: "cpu"
        clock: section.monitor.cpuClock
        maxValue: section.model.maxValue
        ticks: section.model.ticks
        markers: section.model.markers || []
        bands: section.model.bands || []
        gapColor: section.model.gapColor || "#ff4444"
        centerText: section.model.centerText
        centerSubText: section.model.centerSubText
        series: section.model.series(style)
    }

    Legend {
        id: legend
        Layout.fillWidth: true
        visible: !!section.cfg.showLegend && section.model.legend.length > 0
        monitor: section.monitor
        ink: section.ink
        numbers: section.numbers
        indent: chart.plotLeft
        entries: section.model.legend
    }

    // Per-core readings; click hides a core, hover singles it out.
    GridLayout {
        id: coreGrid
        Layout.fillWidth: true
        visible: section.coresShown
        columns: section.width > 360 ? 3 : 2
        columnSpacing: 10
        rowSpacing: 0

        Repeater {
            model: section.monitor.corePercents.length
            Item {
                id: coreItem
                required property int index
                readonly property bool shown: !section.model.cores || !section.monitor.isCoreDisabled(index)
                readonly property color tint: section.model.coreColors[index % section.model.coreColors.length]
                Layout.fillWidth: true
                implicitHeight: Math.round(20 * section.monitor.textScale)

                RowLayout {
                    anchors.fill: parent
                    anchors.leftMargin: chart.plotLeft > 0 ? 2 : 0
                    spacing: 5
                    Rectangle {
                        Layout.alignment: Qt.AlignVCenter
                        implicitWidth: 8
                        implicitHeight: 8
                        radius: 2
                        color: coreItem.shown ? coreItem.tint : "transparent"
                        border.color: coreItem.tint
                        border.width: 1
                    }
                    Text {
                        font.family: section.monitor.fontFamily
                        Layout.fillWidth: true
                        text: Sections.translated(section.cfg, "Core ") + (coreItem.index + 1)
                        color: section.ink
                        opacity: coreItem.shown ? 0.7 : 0.35
                        font.pixelSize: Math.round(10 * section.monitor.textScale)
                        font.strikeout: !coreItem.shown
                        elide: Text.ElideRight
                    }
                    Text {
                        font.family: section.monitor.fontFamily
                        text: (section.monitor.corePercents[coreItem.index] || 0).toFixed(0) + "%"
                        color: section.numbers || coreItem.tint
                        opacity: coreItem.shown ? 1 : 0.4
                        font.pixelSize: Math.round(10 * section.monitor.textScale)
                        font.bold: true
                        horizontalAlignment: Text.AlignRight
                        Layout.minimumWidth: 30
                    }
                }
                MouseArea {
                    anchors.fill: parent
                    enabled: section.model.cores
                    cursorShape: Qt.PointingHandCursor
                    hoverEnabled: true
                    onClicked: section.monitor.toggleCoreDisabled(coreItem.index)
                    onEntered: section.monitor.hoveredCore = coreItem.index
                    onExited: if (section.monitor.hoveredCore === coreItem.index)
                        section.monitor.hoveredCore = -1
                }
            }
        }
    }
    ColumnLayout {
        id: heatmap
        objectName: "cpuHeatmap"
        Layout.fillWidth: true
        visible: !!section.cfg.showCpuHeatmap && section.monitor.corePercents.length > 0
        spacing: 3
        Text {
            Layout.fillWidth: true
            text: Sections.translated(section.cfg, "Logical CPU heatmap")
            color: section.ink
            opacity: 0.7
            font.family: section.monitor.fontFamily
            font.pixelSize: Math.round(10 * section.monitor.textScale)
            elide: Text.ElideRight
        }
        GridLayout {
            id: tiles
            Layout.fillWidth: true
            columns: Math.max(1, Math.min(8, Math.floor(section.width / Math.max(46, 48 * section.monitor.textScale))))
            columnSpacing: 3
            rowSpacing: 3
            Repeater {
                model: section.monitor.corePercents.length
                Rectangle {
                    id: tile
                    required property int index
                    readonly property real usage: Math.max(0, Math.min(100, Number(section.monitor.corePercents[index]) || 0))
                    Layout.fillWidth: true
                    Layout.preferredWidth: 1
                    implicitHeight: Math.round(30 * section.monitor.textScale)
                    radius: 4
                    color: Qt.alpha(Telemetry.heatColor(usage), 0.22 + usage / 150)
                    border.color: Qt.alpha(Telemetry.heatColor(usage), 0.8)
                    border.width: 1
                    Column {
                        anchors.centerIn: parent
                        spacing: 0
                        Text {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: "CPU" + (tile.index + 1)
                            color: section.ink
                            font.family: section.monitor.fontFamily
                            font.pixelSize: Math.round(9 * section.monitor.textScale)
                        }
                        Text {
                            anchors.horizontalCenter: parent.horizontalCenter
                            text: tile.usage.toFixed(0) + "%"
                            color: section.ink
                            font.family: section.monitor.fontFamily
                            font.pixelSize: Math.round(10 * section.monitor.textScale)
                            font.bold: true
                        }
                    }
                }
            }
        }
    }
    SensorReadings {
        id: sensorReadings
        Layout.fillWidth: true
        monitor: section.monitor
        cfg: section.cfg
        targetSection: "cpu"
    }
}

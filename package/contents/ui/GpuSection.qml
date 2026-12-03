import QtQuick
import QtQuick.Layouts
import "SectionModels.js" as SectionModels
import "Format.js" as Format
import "Sections.js" as Sections
import "GpuTelemetry.js" as Telemetry

ColumnLayout {
    id: section

    required property var monitor
    required property var cfg
    readonly property string sectionId: "gpu"
    // This section's own text and number colours (Colours › Per section).
    readonly property color ink: Sections.sectionColor(cfg, sectionId, "text") || monitor.textColor
    readonly property string numbers: Sections.sectionColor(cfg, sectionId, "value")
    // Shared with the website studio; see SectionModels.js.
    readonly property var model: SectionModels.gpu(monitor, cfg)
    readonly property bool enginesShown: !!cfg.gpuShowEngines && (monitor.gpuComputePercent >= 0 || monitor.gpuDecPercent >= 0 || monitor.gpuEncPercent >= 0 || monitor.gpuVramUsed >= 0)
    readonly property var selectedReading: {
        const reported = monitor.selectedGpuTelemetry || Telemetry.empty("", "", monitor.gpuVendor);
        const reading = Object.assign({}, reported);
        // Prefer the fast selected-card poll. Extended readings are independent.
        if (monitor.gpuTemperature >= 0)
            reading.temperature = monitor.gpuTemperature;
        if (monitor.gpuFanPercent >= 0)
            reading.fanPercent = monitor.gpuFanPercent;
        if (monitor.gpuFanRpms.length)
            reading.fans = monitor.gpuFanRpms;
        return reading;
    }
    readonly property var otherCards: cfg.gpuShowAllCards ? (monitor.gpuTelemetryRows || []).filter(r => r.id !== selectedReading.id) : []
    readonly property real preferredHeight: header.implicitHeight + chart.wantedHeight + (thermalLegend.visible ? thermalLegend.implicitHeight + 4 : 0) + (enginesShown ? engines.implicitHeight : 0) + (details.visible ? details.implicitHeight + 4 : 0) + (otherGpuGroup.visible ? otherGpuGroup.implicitHeight + 4 : 0) + (sensorReadings.visible ? sensorReadings.implicitHeight + 4 : 0) + 12
    readonly property real minimumHeight: preferredHeight - chart.slack
    readonly property color dimText: Qt.rgba(ink.r, ink.g, ink.b, 0.55)
    readonly property var vendor: ({
            nvidia: ["NVIDIA", "#1dbb55"],
            amd: ["AMD", "#eb2929"],
            intel: ["Intel", "#0078e5"]
        })[monitor.gpuVendor] || null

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
        Rectangle {
            anchors.verticalCenter: parent.verticalCenter
            visible: !!section.vendor
            radius: 3
            color: section.vendor ? Qt.alpha(section.vendor[1], 0.2) : "transparent"
            implicitWidth: vendorLabel.implicitWidth + 10
            implicitHeight: vendorLabel.implicitHeight + 4
            Text {
                id: vendorLabel
                font.family: section.monitor.fontFamily
                anchors.centerIn: parent
                text: section.vendor ? section.vendor[0] : ""
                color: section.vendor ? section.vendor[1] : "transparent"
                font.pixelSize: Math.round(9 * section.monitor.textScale)
                font.bold: true
                font.letterSpacing: 0.5
            }
        }
        Text {
            font.family: section.monitor.fontFamily
            anchors.verticalCenter: parent.verticalCenter
            visible: section.monitor.gpuFreqMhz > 0
            text: section.monitor.gpuFreqMhz + " MHz"
            color: section.dimText
            font.pixelSize: Math.round(10 * section.monitor.textScale)
        }
        Text {
            font.family: section.monitor.fontFamily
            anchors.verticalCenter: parent.verticalCenter
            visible: section.monitor.gpuVendor === "" && section.monitor.gpuNoDataTicks > 3
            text: Sections.translated(section.cfg, "No GPU data")
            color: section.dimText
            font.pixelSize: Math.round(10 * section.monitor.textScale)
        }
    }

    MetricChart {
        id: chart
        objectName: "gpuLoadChart"
        Layout.fillWidth: true
        Layout.fillHeight: true
        Layout.minimumHeight: 40
        monitor: section.monitor
        cfg: section.cfg
        sectionId: "gpu"
        clock: section.monitor.gpuClock
        maxValue: section.model.maxValue
        ticks: SectionModels.gpuThermalStyle(style) ? section.model.thermalTicks : section.model.ticks
        markers: section.model.markers || []
        bands: section.model.bands || []
        gapColor: section.model.gapColor || "#ff4444"
        centerText: section.model.centerText
        centerSubText: section.model.centerSubText
        series: section.model.series(style)
    }

    Legend {
        id: thermalLegend
        objectName: "gpuThermalLegend"
        Layout.fillWidth: true
        visible: !!section.cfg.showLegend && SectionModels.gpuThermalStyle(chart.style) && section.model.legend.length > 0
        monitor: section.monitor
        ink: section.ink
        indent: chart.plotLeft
        entries: section.model.legend
    }

    // VRAM bar and engine shares, when the backend can tell.
    ColumnLayout {
        id: engines
        Layout.fillWidth: true
        Layout.leftMargin: chart.plotLeft
        visible: section.enginesShown
        spacing: 3

        RowLayout {
            Layout.fillWidth: true
            visible: section.monitor.gpuVramUsed >= 0
            spacing: 6
            Text {
                font.family: section.monitor.fontFamily
                text: "VRAM"
                color: section.dimText
                font.pixelSize: Math.round(10 * section.monitor.textScale)
                font.bold: true
            }
            Rectangle {
                Layout.fillWidth: true
                Layout.alignment: Qt.AlignVCenter
                visible: section.monitor.gpuVramTotal > 0
                implicitHeight: 6
                radius: 3
                color: Qt.rgba(section.ink.r, section.ink.g, section.ink.b, 0.12)
                Rectangle {
                    height: parent.height
                    radius: parent.radius
                    width: parent.width * Math.max(0, Math.min(1, section.monitor.gpuVramTotal > 0 ? section.monitor.gpuVramUsed / section.monitor.gpuVramTotal : 0))
                    color: section.monitor.gpuColor
                    Behavior on width {
                        NumberAnimation {
                            duration: 280
                            easing.type: Easing.OutCubic
                        }
                    }
                }
            }
            Item {
                Layout.fillWidth: section.monitor.gpuVramTotal <= 0
            }
            Text {
                font.family: section.monitor.fontFamily
                text: section.monitor.gpuVramTotal > 0 ? Format.bytes(section.monitor.gpuVramUsed) + " / " + Format.bytes(section.monitor.gpuVramTotal) : Format.bytes(section.monitor.gpuVramUsed)
                color: section.dimText
                font.pixelSize: Math.round(10 * section.monitor.textScale)
            }
        }

        Row {
            spacing: 10
            Repeater {
                model: [[Sections.translated(section.cfg, "Compute"), section.monitor.gpuComputePercent], [Sections.translated(section.cfg, "Decode"), section.monitor.gpuDecPercent], [Sections.translated(section.cfg, "Encode"), section.monitor.gpuEncPercent]].filter(e => e[1] >= 0)
                Row {
                    required property var modelData
                    readonly property bool busy: modelData[1] > 1
                    spacing: 4
                    Rectangle {
                        anchors.verticalCenter: parent.verticalCenter
                        width: 6
                        height: 6
                        radius: 3
                        color: Qt.alpha(section.monitor.gpuColor, parent.busy ? 0.95 : 0.35)
                    }
                    Text {
                        font.family: section.monitor.fontFamily
                        text: parent.modelData[0]
                        color: section.dimText
                        font.pixelSize: Math.round(10 * section.monitor.textScale)
                    }
                    Text {
                        font.family: section.monitor.fontFamily
                        text: parent.modelData[1].toFixed(0) + "%"
                        color: parent.busy ? section.numbers || section.monitor.gpuColor : section.dimText
                        font.pixelSize: Math.round(10 * section.monitor.textScale)
                        font.bold: parent.busy
                    }
                }
            }
        }
    }
    GpuDetails {
        id: details
        Layout.fillWidth: true
        Layout.leftMargin: chart.plotLeft
        monitor: section.monitor
        cfg: section.cfg
        ink: section.ink
        numbers: section.numbers
        reading: section.selectedReading
        history: section.monitor.gpuTemperatureHistories[reading.id] || []
        showIdentity: !!section.cfg.gpuShowAllCards
    }

    ColumnLayout {
        id: otherGpuGroup
        objectName: "otherGpuGroup"
        Layout.fillWidth: true
        visible: !!section.cfg.gpuShowAllCards && section.otherCards.length > 0
        spacing: 5
        Text {
            Layout.fillWidth: true
            text: Sections.translated(section.cfg, "Other GPUs")
            color: section.ink
            font.family: section.monitor.fontFamily
            font.pixelSize: Math.round(11 * section.monitor.textScale)
            font.bold: true
        }
        Repeater {
            model: section.otherCards.length
            GpuDetails {
                required property int index
                Layout.fillWidth: true
                monitor: section.monitor
                cfg: section.cfg
                ink: section.ink
                numbers: section.numbers
                reading: section.otherCards[index] || Telemetry.empty("", "", "")
                history: section.monitor.gpuTemperatureHistories[reading.id] || []
                showIdentity: true
                showUsage: true
            }
        }
    }
    SensorReadings {
        id: sensorReadings
        Layout.fillWidth: true
        monitor: section.monitor
        cfg: section.cfg
        targetSection: "gpu"
        hideDefaultGpuPower: !!section.cfg.gpuShowPowerLimit && section.selectedReading.power >= 0
    }
}

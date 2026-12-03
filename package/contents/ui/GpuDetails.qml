import QtQuick
import QtQuick.Layouts
import "Sections.js" as Sections
import "Format.js" as Format
import "GpuTelemetry.js" as Telemetry

// Selected card extras and independent summaries for additional devices.
ColumnLayout {
    id: details
    required property var monitor
    required property var cfg
    required property var reading
    required property color ink
    property string numbers: ""
    property var history: []
    readonly property var powerHistory: (monitor.gpuPowerHistories || {})[reading.id] || []
    readonly property var tempStats: (monitor.gpuSessionTemperatureStats || {})[reading.id] || null
    readonly property var powerStats: (monitor.gpuSessionPowerStats || {})[reading.id] || null
    function statText(stats, formatter) { return stats ? [formatter(stats.min), formatter(stats.mean), formatter(stats.max)].join(" / ") : "—"; }
    property bool showIdentity: false
    property bool showUsage: false
    readonly property real scaleText: monitor.textScale
    readonly property color dim: Qt.rgba(ink.r, ink.g, ink.b, 0.62)
    readonly property int alert: Telemetry.alertLevel(cfg, reading.temperature)
    readonly property color thermalTint: alert === 2 ? "#ff6666" : alert === 1 ? "#ffaa44" : ink
    function tr(label) { return Sections.translated(cfg, label); }
    function value(n, decimals, unit) {
        return n >= 0 ? Number(n).toFixed(decimals) + unit : "—";
    }
    function watts(n) { return value(n, 1, cfg.interfaceLanguage === "ru" ? " Вт" : " W"); }
    function temp(n) { return value(n, 0, "°C"); }
    function mhz(n) { return value(n, 0, cfg.interfaceLanguage === "ru" ? " МГц" : " MHz"); }
    readonly property var rows: {
        const a = [], r = reading;
        if (showUsage && cfg.gpuShowEngines)
            a.push(["VRAM", r.vramUsed >= 0 ? Format.bytes(r.vramUsed) + (r.vramTotal > 0 ? " / " + Format.bytes(r.vramTotal) : "") : "—", ink]);
        if (cfg.gpuShowPowerLimit)
            a.push([tr("Power / limit"), r.power >= 0 || r.limit >= 0 ? watts(r.power) + " / " + watts(r.limit) : "—", ink]);
        if (cfg.gpuShowTemperature)
            a.push([tr("Temperature"), temp(r.temperature), thermalTint]);
        if (cfg.gpuShowFans) {
            if (r.fanPercent >= 0)
                a.push([tr("Fan speed"), value(r.fanPercent, 0, "%"), ink]);
            else if (r.fans && r.fans.length)
                for (const fan of r.fans)
                    a.push([tr("Fan ") + fan.label, value(fan.rpm, 0, cfg.interfaceLanguage === "ru" ? " об/мин" : " RPM"), ink]);
            else
                a.push([tr("Fan speed"), "—", ink]);
        }
        if (cfg.gpuShowMemoryClock)
            a.push([tr("Memory clock"), mhz(r.memoryClock), ink]);
        if (cfg.gpuShowExtraTemps) {
            a.push([tr("Hot Spot"), temp(r.hotspot), ink]);
            a.push([tr("VRAM temperature"), temp(r.memoryTemp), ink]);
        }
        if (cfg.gpuShowPstate)
            a.push([tr("Performance state"), r.pstate || "—", ink]);
        if (cfg.gpuShowClockReasons)
            a.push([tr("Clock limit reasons"), r.clockReasons === null || r.clockReasons === undefined ? "—" : r.clockReasons.length ? r.clockReasons.map(x => tr(x)).join(", ") : tr("No active clock limits"), ink]);
        if (cfg.gpuShowMemoryUtil)
            a.push([tr("Memory controller"), value(r.memoryUtil, 0, "%"), ink]);
        if (cfg.gpuShowVramFree)
            a.push([tr("Free VRAM"), (r.vramFree >= 0 ? Format.bytes(r.vramFree) : "—") + " · " + value(Telemetry.vramPercent(r), 1, "%"), ink]);
        if (cfg.gpuShowComputeProcesses) {
            const list = r.computeProcesses;
            if (!list || !list.length)
                a.push([tr("Compute processes"), list ? tr("No compute processes") : "—", ink]);
            else {
                for (const proc of list.slice(0, 8))
                    a.push([proc.name + " · " + proc.pid, proc.bytes >= 0 ? Format.bytes(proc.bytes) : "—", ink]);
                if (list.length > 8)
                    a.push([tr("More processes"), "+" + (list.length - 8), ink]);
            }
        }
        if (cfg.gpuShowThermalStats)
            a.push([tr("Session temperature min / avg / max"), statText(tempStats, temp), ink]);
        if (cfg.gpuShowPowerHistory)
            a.push([tr("Session power min / avg / max"), statText(powerStats, watts), ink]);
        if (cfg.gpuShowPcie)
            a.push(["PCIe", r.pcieGen >= 1 || r.pcieWidth >= 1 ? (r.pcieGen >= 1 ? "Gen " + r.pcieGen : "Gen —") + " ×" + (r.pcieWidth >= 1 ? r.pcieWidth : "—") : "—", ink]);
        return a;
    }
    visible: showIdentity || showUsage || rows.length > 0 || !!cfg.gpuShowTempHistory || alert > 0
    spacing: 3

    RowLayout {
        Layout.fillWidth: true
        visible: details.showIdentity && details.reading.id !== ""
        Text {
            Layout.fillWidth: true
            text: (details.reading.name || details.reading.vendor.toUpperCase() || "GPU") + " · " + details.reading.id
            color: details.ink
            font.family: details.monitor.fontFamily
            font.pixelSize: Math.round(10 * details.scaleText)
            font.bold: true
            elide: Text.ElideRight
        }
    }
    RowLayout {
        Layout.fillWidth: true
        visible: details.showUsage
        spacing: 6
        Text {
            text: details.tr("GPU load")
            font.family: details.monitor.fontFamily
            font.pixelSize: Math.round(10 * details.scaleText)
            color: details.dim
        }
        Rectangle {
            Layout.fillWidth: true
            implicitHeight: 6
            radius: 3
            color: Qt.alpha(details.ink, 0.13)
            Rectangle {
                height: parent.height
                width: parent.width * Math.max(0, Math.min(1, details.reading.util / 100))
                radius: parent.radius
                color: details.monitor.gpuColor
            }
        }
        Text {
            text: details.value(details.reading.util, 0, "%")
            color: details.numbers || details.monitor.gpuColor
            font.family: details.monitor.fontFamily
            font.pixelSize: Math.round(10 * details.scaleText)
            font.bold: true
        }
    }
    Repeater {
        model: details.rows.length
        RowLayout {
            id: metric
            required property int index
            readonly property var row: details.rows[index] || ["", "—", details.ink]
            Layout.fillWidth: true
            spacing: 6
            Text {
                Layout.fillWidth: true
                text: metric.row[0]
                color: details.dim
                font.family: details.monitor.fontFamily
                font.pixelSize: Math.round(10 * details.scaleText)
                elide: Text.ElideRight
            }
            Text {
                Layout.maximumWidth: Math.max(50, details.width * 0.65)
                wrapMode: Text.Wrap
                text: metric.row[1]
                // Keep warning colours even when a custom number colour is set.
                color: metric.row[2] !== details.ink ? metric.row[2] : details.numbers || details.ink
                font.family: details.monitor.fontFamily
                font.pixelSize: Math.round(10 * details.scaleText)
                font.bold: true
            }
        }
    }
    RowLayout {
        Layout.fillWidth: true
        visible: details.alert > 0
        Text {
            Layout.fillWidth: true
            text: "⚠ " + details.tr(details.alert === 2 ? "GPU temperature critical" : "GPU temperature warning")
            color: details.thermalTint
            font.family: details.monitor.fontFamily
            font.pixelSize: Math.round(10 * details.scaleText)
            font.bold: true
            wrapMode: Text.WordWrap
        }
        Text {
            text: details.temp(details.reading.temperature)
            color: details.thermalTint
            font.family: details.monitor.fontFamily
            font.pixelSize: Math.round(10 * details.scaleText)
            font.bold: true
        }
    }
    ColumnLayout {
        Layout.fillWidth: true
        visible: !!details.cfg.gpuShowTempHistory
        spacing: 1
        RowLayout {
            Layout.fillWidth: true
            Text {
                Layout.fillWidth: true
                text: details.tr("Temperature history")
                color: details.dim
                font.family: details.monitor.fontFamily
                font.pixelSize: Math.round(10 * details.scaleText)
                elide: Text.ElideRight
            }
            Text {
                readonly property var samples: details.history.filter(v => v !== null && v >= 0)
                text: details.tr("Peak") + " " + (samples.length ? details.temp(Math.max.apply(null, samples)) : "—")
                color: details.ink
                font.family: details.monitor.fontFamily
                font.pixelSize: Math.round(10 * details.scaleText)
            }
        }
        GpuTemperatureChart {
            Layout.fillWidth: true
            Layout.preferredHeight: Math.round(42 * details.scaleText)
            values: details.history
            sampleLimit: Math.max(10, Math.min(300, Number(details.cfg.historySize) || 60))
            thresholdsEnabled: !!details.cfg.gpuShowTempAlerts
            warning: Telemetry.thresholds(details.cfg).warn
            critical: Telemetry.thresholds(details.cfg).crit
            tint: details.monitor.gpuColor
            gridTint: details.dim
        }
    }
    ColumnLayout {
        Layout.fillWidth: true
        visible: !!details.cfg.gpuShowPowerHistory
        spacing: 1
        RowLayout {
            Layout.fillWidth: true
            Text {
                Layout.fillWidth: true
                text: details.tr("Power history")
                color: details.dim
                font.family: details.monitor.fontFamily
                font.pixelSize: Math.round(10 * details.scaleText)
            }
            Text {
                text: details.watts(details.reading.power)
                color: details.ink
                font.family: details.monitor.fontFamily
                font.pixelSize: Math.round(10 * details.scaleText)
            }
        }
        GpuTemperatureChart {
            Layout.fillWidth: true
            Layout.preferredHeight: Math.round(42 * details.scaleText)
            values: details.powerHistory
            sampleLimit: Math.max(10, Math.min(300, Number(details.cfg.historySize) || 60))
            minimumTop: Math.max(10, details.reading.limit > 0 ? details.reading.limit : 50)
            tint: details.cfg.gpuPowerHistoryColor || "#ffca67"
            gridTint: details.dim
        }
    }
}

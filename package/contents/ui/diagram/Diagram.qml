import QtQuick
import "DiagramData.js" as Data

// One chart, whatever it shows. Sections hand over series and a scale; the
// diagram picks a renderer and lays out its own labels. Text (axis labels,
// gauge readouts, meter captions) is always QML Text, never shader or canvas.
//
//   series: [{ values, value, color, alpha, width, fill, glow, head, gaps,
//              bands, ring, label, text }]
//   values are raw numbers scaled by maxValue; a negative or null value is a
//   gap (lost ping), `value` is the current reading gauges and meters show.
Item {
    id: chart

    property string style: "line"
    property var series: []
    property real maxValue: 100
    property int historySize: 60
    property int sampleSerial: 0
    // Drawn scroll phase from the metric's SampleClock; ignored when static.
    property real livePhase: 0
    property bool smoothScroll: true
    property bool smoothLines: true
    property real lineWidth: 2.2
    // 0 disables glow; up to 1 for the full halo.
    property real glow: 0.6
    // Canvas renderer only: blur the halo on the GPU instead of stroking it.
    property bool bloom: true
    property bool axis: true
    property bool strongGrid: false
    property var ticks: []
    property var markers: []
    property var bands: []
    property color gapColor: "#ff4444"
    property color textColor: "white"
    property string fontFamily: Qt.application.font.family
    // Multiplies the axis and meter label sizes (and the axis gutter).
    property real textScale: 1
    // "gpu" (fragment shader) or "canvas" (Context2D, the pre-shader path).
    property string renderer: "gpu"
    property bool onScreen: true
    property string centerText: ""
    property string centerSubText: ""

    // Shared range selector for the time-aware metric sections.
    property bool historyRangeEnabled: false
    property int historyRangeSeconds: 60
    property real sampleIntervalMs: 1000
    property real lastSampleTime: 0
    property bool rangeMenuOpen: false
    signal historyRangeSelected(int seconds)
    readonly property var rangeOptions: [
        { seconds: 60, label: "1m" },
        { seconds: 300, label: "5m" },
        { seconds: 900, label: "15m" },
        { seconds: 1800, label: "30m" },
        { seconds: 3600, label: "1h" },
        { seconds: 86400, label: "24h" }
    ]
    readonly property string historyRangeLabel: {
        for (const option of rangeOptions)
            if (option.seconds === historyRangeSeconds)
                return option.label;
        return "1m";
    }

    // Hover state is independent of the GPU/Canvas renderer: the overlay is
    // QML and therefore behaves identically on both rendering paths.
    property real hoverX: -1
    property real hoverY: -1
    readonly property bool hoverActive: scrolling && hoverX >= plotLeft && hoverX <= plotLeft + plotWidth && normalized.length > 0 && normalized[0].values.length > 1
    readonly property int hoverIndex: {
        if (!hoverActive)
            return -1;
        const n = normalized[0].values.length;
        const phase = smoothScroll ? Math.max(0, Math.min(1, livePhase)) : 1;
        const raw = n - 2 + (hoverX - (plotLeft + plotWidth)) / Math.max(1, step) + phase;
        // The newest sample is still just outside the plot until its scroll
        // phase reaches the edge; do not snap the crosshair to an invisible point.
        const maxIndex = smoothScroll && phase < 0.999 ? n - 2 : n - 1;
        return Math.max(0, Math.min(maxIndex, Math.round(raw)));
    }
    readonly property real hoverLineX: {
        if (!hoverActive || hoverIndex < 0)
            return hoverX;
        const n = normalized[0].values.length;
        const phase = smoothScroll ? Math.max(0, Math.min(1, livePhase)) : 1;
        return plotLeft + plotWidth + (hoverIndex - (n - 2) - phase) * step;
    }
    readonly property real hoverTimestamp: {
        if (hoverIndex < 0 || !normalized.length)
            return 0;
        const first = normalized[0];
        if (first.times && first.times[hoverIndex] !== undefined)
            return first.times[hoverIndex];
        return lastSampleTime > 0 ? lastSampleTime - (first.values.length - 1 - hoverIndex) * sampleIntervalMs : 0;
    }
    readonly property string hoverTimeText: hoverTimestamp > 0 ? Qt.formatDateTime(new Date(hoverTimestamp), historyRangeEnabled && historyRangeSeconds >= 86400 ? "dd.MM HH:mm" : historyRangeEnabled && historyRangeSeconds >= 3600 ? "HH:mm" : "HH:mm:ss") : "—";
    readonly property var hoverEntries: {
        if (hoverIndex < 0)
            return [];
        const entries = [];
        for (const item of normalized) {
            const raw = item.values[hoverIndex];
            const supplied = item.tooltipValues && item.tooltipValues[hoverIndex] !== undefined ? item.tooltipValues[hoverIndex] : undefined;
            const value = supplied !== undefined ? supplied : raw === null || raw === undefined || !isFinite(raw) ? "—" : Number(raw).toFixed(1);
            entries.push({ label: item.label || "Metric", value: value, color: item.color });
        }
        return entries;
    }
    readonly property var hoverPoints: {
        if (!hoverActive || hoverIndex < 0)
            return [];
        const points = [];
        const n = normalized[0].values.length;
        const phase = smoothScroll ? Math.max(0, Math.min(1, livePhase)) : 1;
        const x = plotLeft + plotWidth + (hoverIndex - (n - 2) - phase) * step;
        for (const item of normalized) {
            const value = item.values[hoverIndex];
            if (value === null || value === undefined || !isFinite(value) || value < 0)
                continue;
            points.push({ x: x, y: Data.yOf(value, maxValue, height), color: item.color });
        }
        return points;
    }

    readonly property bool scrolling: Data.scrolls(style)
    readonly property bool meter: style === "meter"
    readonly property real plotLeft: scrolling && axis ? Math.round(38 * textScale) : 0
    readonly property real plotWidth: Math.max(0, width - plotLeft)
    readonly property real step: plotWidth / Math.max(1, Math.max(10, historySize) - 1)
    readonly property var normalized: series.map(s => Data.normalize(s, {
            lineWidth: chart.lineWidth,
            fill: chart.style === "area" ? 0.62 : chart.style === "line" ? 0.35 : 0
        }))
    readonly property bool empty: normalized.every(s => Data.isGauge(style) || meter ? s.value === undefined && s.values.length === 0 : s.values.length < (style === "bars" ? 1 : 2))
    // The API is Unknown until the window is exposed; assume a GPU until then.
    readonly property bool shaderCapable: GraphicsInfo.api !== GraphicsInfo.Software
    readonly property bool usingShader: renderer === "gpu" && shaderCapable && !(gpuLoader.item && gpuLoader.item.failed)
    // Labels at least 20 px (scaled) apart: the ends always, middle ones when there's room.
    readonly property var visibleTicks: {
        const out = [];
        let lastY = -1e9;
        const sorted = ticks.slice().sort((a, b) => b.value - a.value);
        sorted.forEach((t, i) => {
            const y = Data.yOf(t.value, maxValue, height);
            const end = i === 0 || i === sorted.length - 1;
            if (end && i > 0 && y - lastY < 20 * textScale && out.length > 1)
                out.pop();
            if (end || y - lastY >= 20 * textScale) {
                out.push(t);
                lastY = y;
            }
        });
        return out;
    }

    // Canvas renderer only: both sides of a paint, for stall detection.
    signal paintRequested
    signal painted

    // Redraw from scratch, e.g. after the widget was off screen.
    function repaint() {
        if (canvasLoader.item)
            canvasLoader.item.requestPaint();
    }

    Loader {
        id: gpuLoader
        anchors.fill: parent
        active: !chart.meter && chart.renderer === "gpu" && chart.shaderCapable
        visible: chart.usingShader
        sourceComponent: DiagramShader {
            diagram: chart
        }
    }
    Loader {
        id: canvasLoader
        anchors.fill: parent
        active: !chart.meter && !chart.usingShader
        sourceComponent: DiagramCanvas {
            diagram: chart
        }
    }

    // Axis labels: a bold number, the unit small beneath it.
    Repeater {
        model: chart.scrolling && chart.axis && !chart.empty ? chart.visibleTicks : []
        Column {
            required property var modelData
            readonly property int split: modelData.text.lastIndexOf(" ")
            x: chart.plotLeft - 4 - width
            y: Data.yOf(modelData.value, chart.maxValue, chart.height) - Math.round(9 * chart.textScale)
            Text {
                font.family: chart.fontFamily
                anchors.right: parent.right
                text: parent.split > 0 ? parent.modelData.text.slice(0, parent.split) : parent.modelData.text
                color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.65)
                font.pixelSize: Math.round(10 * chart.textScale)
                font.bold: true
            }
            Text {
                font.family: chart.fontFamily
                anchors.right: parent.right
                visible: parent.split > 0
                text: parent.modelData.text.slice(parent.split + 1)
                color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.38)
                font.pixelSize: Math.round(8 * chart.textScale)
            }
        }
    }

    // Gauge readout in the ring's centre.
    Column {
        readonly property real radius: Math.min(chart.plotWidth, chart.height) * 0.36
        visible: Data.isGauge(chart.style) && chart.centerText !== ""
        anchors.horizontalCenter: parent.horizontalCenter
        anchors.verticalCenter: parent.verticalCenter
        Text {
            font.family: chart.fontFamily
            anchors.horizontalCenter: parent.horizontalCenter
            text: chart.centerText
            color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.92)
            font.pixelSize: Math.max(8, Math.round(parent.radius * 0.40))
            font.bold: true
        }
        Text {
            font.family: chart.fontFamily
            anchors.horizontalCenter: parent.horizontalCenter
            visible: chart.centerSubText !== ""
            text: chart.centerSubText
            color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.42)
            font.pixelSize: Math.max(7, Math.round(parent.radius * 0.22))
        }
    }

    // Meters are plain rounded rectangles in both renderers.
    Grid {
        id: meters
        visible: chart.meter
        readonly property int count: chart.normalized.length
        columns: count > 8 ? 4 : count > 4 ? 2 : 1
        readonly property int rowCount: Math.max(1, Math.ceil(count / columns))
        readonly property real barHeight: count > 4 ? Math.max(6, Math.min(10, (chart.height - 10 - (rowCount - 1) * 18) / rowCount)) : 12
        x: 10
        width: chart.width - 20
        anchors.verticalCenter: parent.verticalCenter
        columnSpacing: 8
        rowSpacing: 6
        Repeater {
            model: chart.meter ? chart.normalized : []
            Column {
                required property var modelData
                readonly property real fraction: Math.max(0, Math.min(1, Data.gaugeValue(modelData) / chart.maxValue))
                width: (meters.width - (meters.columns - 1) * meters.columnSpacing) / meters.columns
                spacing: 2
                opacity: modelData.alpha
                Item {
                    width: parent.width
                    height: caption.implicitHeight
                    Text {
                        id: caption
                        font.family: chart.fontFamily
                        width: parent.width - reading.implicitWidth - 6
                        text: parent.parent.modelData.label
                        elide: Text.ElideRight
                        color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.65)
                        font.pixelSize: Math.round(9 * chart.textScale)
                    }
                    Text {
                        id: reading
                        font.family: chart.fontFamily
                        anchors.right: parent.right
                        text: parent.parent.modelData.text
                        color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.9)
                        font.pixelSize: Math.round(9 * chart.textScale)
                        font.bold: true
                    }
                }
                Rectangle {
                    width: parent.width
                    height: meters.barHeight
                    radius: height / 2
                    color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.08)
                    Rectangle {
                        visible: chart.glow > 0 && parent.parent.modelData.glow && parent.parent.fraction > 0
                        x: -3
                        y: -3
                        width: fill.width + 6
                        height: parent.height + 6
                        radius: height / 2
                        color: Qt.alpha(parent.parent.modelData.color, 0.18)
                    }
                    Rectangle {
                        id: fill
                        visible: parent.parent.fraction > 0
                        width: Math.max(parent.height, parent.width * parent.parent.fraction)
                        height: parent.height
                        radius: height / 2
                        color: parent.parent.modelData.color
                    }
                }
            }
        }
    }

    // Transparent hover surface; it does not consume clicks or interfere with
    // the chart's existing section controls.
    MouseArea {
        id: hoverArea
        objectName: "chartHoverArea"
        anchors.fill: parent
        z: 20
        enabled: chart.scrolling && !chart.empty
        hoverEnabled: true
        acceptedButtons: Qt.NoButton
        cursorShape: chart.hoverActive ? Qt.CrossCursor : Qt.ArrowCursor
        onEntered: {
            chart.hoverX = mouseX;
            chart.hoverY = mouseY;
        }
        onPositionChanged: function(mouse) {
            if (mouse.x >= chart.plotLeft && mouse.x <= chart.plotLeft + chart.plotWidth) {
                chart.hoverX = mouse.x;
                chart.hoverY = mouse.y;
            } else {
                chart.hoverX = -1;
            }
        }
        onExited: {
            chart.hoverX = -1;
            chart.hoverY = -1;
        }
    }

    Rectangle {
        visible: chart.hoverActive
        z: 30
        x: chart.hoverLineX
        y: chart.height * Data.TOP_PAD
        width: 1
        height: chart.height * Data.USED
        color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.55)
    }

    Repeater {
        model: chart.hoverPoints
        delegate: Rectangle {
            required property var modelData
            z: 31
            width: 8
            height: 8
            radius: 4
            x: modelData.x - width / 2
            y: modelData.y - height / 2
            color: modelData.color
            border.width: 1.5
            border.color: Qt.rgba(0, 0, 0, 0.75)
        }
    }

    Rectangle {
        id: hoverTooltip
        visible: chart.hoverActive
        z: 45
        width: Math.max(112, Math.min(220, chart.width - 8))
        height: tooltipColumn.implicitHeight + 14
        radius: 8
        color: Qt.rgba(0.10, 0.12, 0.16, 0.96)
        border.width: 1
        border.color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.22)
        x: Math.max(chart.plotLeft + 2, Math.min(chart.width - width - 4, chart.hoverLineX + 12))
        y: Math.max(4, Math.min(chart.height - height - 4, chart.hoverY + 10))

        Column {
            id: tooltipColumn
            anchors.fill: parent
            anchors.margins: 7
            spacing: 4
            Text {
                width: parent.width
                text: chart.hoverTimeText
                color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.65)
                font.family: chart.fontFamily
                font.pixelSize: Math.round(10 * chart.textScale)
                font.bold: true
            }
            Repeater {
                model: chart.hoverEntries
                delegate: Row {
                    required property var modelData
                    width: tooltipColumn.width
                    spacing: 8
                    Text {
                        width: Math.max(40, parent.width - 76)
                        text: parent.modelData.label
                        color: parent.modelData.color
                        font.family: chart.fontFamily
                        font.pixelSize: Math.round(10 * chart.textScale)
                        elide: Text.ElideRight
                    }
                    Text {
                        width: 68
                        text: parent.modelData.value
                        color: chart.textColor
                        font.family: chart.fontFamily
                        font.pixelSize: Math.round(10 * chart.textScale)
                        font.bold: true
                        horizontalAlignment: Text.AlignRight
                    }
                }
            }
        }
    }

    // Compact dropdown keeps the plot usable on narrow Plasma panels.
    Rectangle {
        id: rangeButton
        visible: chart.historyRangeEnabled && chart.scrolling
        z: 60
        anchors.right: parent.right
        anchors.top: parent.top
        anchors.rightMargin: 4
        anchors.topMargin: 3
        width: 42
        height: 19
        radius: 5
        color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.10)
        border.width: 1
        border.color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.14)
        Text {
            anchors.centerIn: parent
            text: chart.historyRangeLabel + " ▾"
            color: chart.textColor
            font.family: chart.fontFamily
            font.pixelSize: Math.round(9 * chart.textScale)
            font.bold: true
        }
        MouseArea {
            anchors.fill: parent
            cursorShape: Qt.PointingHandCursor
            onClicked: chart.rangeMenuOpen = !chart.rangeMenuOpen
        }
    }

    Rectangle {
        id: rangeMenu
        visible: chart.rangeMenuOpen && chart.historyRangeEnabled && chart.scrolling
        z: 70
        width: Math.max(112, Math.min(224, chart.width - 8))
        height: 28
        radius: 7
        anchors.right: parent.right
        anchors.top: rangeButton.bottom
        anchors.rightMargin: 4
        anchors.topMargin: 3
        color: Qt.rgba(0.10, 0.12, 0.16, 0.98)
        border.width: 1
        border.color: Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.22)
        Row {
            id: rangeOptionsRow
            anchors.fill: parent
            anchors.margins: 4
            spacing: 2
            Repeater {
                model: chart.rangeOptions
                delegate: Rectangle {
                    required property var modelData
                    width: (rangeOptionsRow.width - 10) / chart.rangeOptions.length
                    height: 20
                    radius: 4
                    color: modelData.seconds === chart.historyRangeSeconds
                        ? Qt.rgba(chart.textColor.r, chart.textColor.g, chart.textColor.b, 0.18) : "transparent"
                    Text {
                        anchors.centerIn: parent
                        text: parent.modelData.label
                        color: chart.textColor
                        font.family: chart.fontFamily
                        font.pixelSize: Math.round(9 * chart.textScale)
                        font.bold: parent.modelData.seconds === chart.historyRangeSeconds
                    }
                    MouseArea {
                        anchors.fill: parent
                        cursorShape: Qt.PointingHandCursor
                        onClicked: {
                            chart.historyRangeSelected(parent.modelData.seconds);
                            chart.rangeMenuOpen = false;
                            chart.hoverX = -1;
                        }
                    }
                }
            }
        }
    }
}

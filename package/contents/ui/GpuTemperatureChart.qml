import QtQuick

// Fixed time scale; missing samples break the line instead of implying 0°C.
// No frame ticker: render only on samples, size or style changes.
Canvas {
    id: chart
    property var values: []
    property int sampleLimit: 60
    property bool thresholdsEnabled: false
    property real minimumTop: 110
    property real warning: 75
    property real critical: 85
    property color tint: "#ff6688"
    property color gridTint: "#888888"
    onMinimumTopChanged: requestPaint()
    onValuesChanged: requestPaint()
    onSampleLimitChanged: requestPaint()
    onThresholdsEnabledChanged: requestPaint()
    onWarningChanged: requestPaint()
    onCriticalChanged: requestPaint()
    onTintChanged: requestPaint()
    onGridTintChanged: requestPaint()
    onWidthChanged: requestPaint()
    onHeightChanged: requestPaint()
    onVisibleChanged: if (visible) requestPaint()
    renderTarget: Canvas.Image
    onPaint: {
        const ctx = getContext("2d");
        ctx.reset();
        const w = width, h = height;
        if (w <= 0 || h <= 2)
            return;
        const data = values || [];
        const valid = data.filter(v => v !== null && v >= 0);
        const top = Math.max(minimumTop, thresholdsEnabled ? critical + 5 : 0, valid.length ? Math.max.apply(null, valid) * 1.05 : 0);
        const y = v => 1 + (h - 2) * (1 - Math.max(0, Math.min(1, v / top)));
        function line(value, color) {
            ctx.beginPath();
            ctx.strokeStyle = color;
            ctx.lineWidth = 1;
            ctx.moveTo(0, y(value));
            ctx.lineTo(w, y(value));
            ctx.stroke();
        }
        line(0, Qt.alpha(gridTint, 0.3));
        if (thresholdsEnabled) {
            line(warning, Qt.alpha("#ffaa44", 0.5));
            line(critical, Qt.alpha("#ff6666", 0.5));
        }
        const count = Math.max(2, sampleLimit);
        let active = false;
        ctx.beginPath();
        ctx.strokeStyle = tint;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = "round";
        for (let i = 0; i < data.length; ++i) {
            const v = data[i];
            if (v === null || !(v >= 0)) {
                active = false;
                continue;
            }
            const x = w * (count - data.length + i) / (count - 1);
            if (!active) {
                ctx.moveTo(x, y(v));
                // Show a single valid sample as a tiny stroke.
                ctx.lineTo(x + 0.4, y(v));
            } else
                ctx.lineTo(x, y(v));
            active = true;
        }
        ctx.stroke();
    }
}

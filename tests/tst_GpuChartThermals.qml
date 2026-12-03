import QtQuick
import QtTest
import "../package/contents/ui/SectionModels.js" as Models
import "../package/contents/ui/GpuTelemetry.js" as Telemetry
import "../package/contents/ui/diagram/DiagramData.js" as Data

TestCase {
    name: "GpuChartThermals"

    function monitor() {
        return { gpuPercent: 33, gpuHistory: [10, 20, 33],
            gpuChartTemperatureHistory: [34, null, 36],
            gpuChartVramTemperatureHistory: [null, null, null] };
    }
    function settings() {
        return { gpuChartShowTemperatureLine: true, gpuChartShowVramTemperatureLine: true,
            gpuTemperatureChartMax: 120, gpuColor: "#ee5588" };
    }
    function test_coreAndUnavailableMemory() {
        const m = Models.gpu(monitor(), settings());
        const s = m.series("line");
        compare(s.length, 2);
        compare(s[1].color, "#ffb347");
        compare(s[1].values[1], null);
        compare(s[1].values[2], 30);
        compare(s[1].fill, 0);
        compare(m.legend[1].value, "36°C");
        compare(m.legend[2].value, "—");
        compare(m.thermalTicks[0].text, "100% 120°C");
    }
    function test_memoryAvailable() {
        const sample = monitor();
        sample.gpuChartVramTemperatureHistory = [null, 60, 72];
        const model = Models.gpu(sample, settings());
        const s = model.series("area");
        compare(s.length, 3);
        compare(s[2].color, "#45caff");
        compare(s[2].values[0], null);
        compare(s[2].values[1], 50);
        compare(s[2].values[2], 60);
        compare(model.legend[2].value, "72°C");
        compare(model.series("donut").length, 1);
        compare(model.series("bars").length, 1);
    }
    function test_switchAndColour() {
        const cfg = settings();
        cfg.gpuChartShowVramTemperatureLine = false;
        cfg.gpuTemperatureLineColor = "#00ffff";
        const m = Models.gpu(monitor(), cfg);
        compare(m.series("line")[1].color, "#00ffff");
        cfg.gpuChartShowTemperatureLine = false;
        compare(Models.gpu(monitor(), cfg).series("line").length, 1);
        compare(Models.gpu(monitor(), cfg).legend.length, 0);
    }
    function test_alignmentAndLimit() {
        compare(Models.appendThermalSample([], 3, 40, 10), [null, null, null, 40]);
        compare(Models.appendThermalSample([40], 1, -1, 10), [40, null]);
        compare(Models.appendThermalSample([40], 0, 44, 10), [44]);
        let history = [];
        for (let i = 0; i < 25; i++)
            history = Models.appendThermalSample(history, Math.min(i, 11), i, 10);
        compare(history.length, 11);
        compare(history[0], 14);
        compare(history[10], 24);
    }
    function test_missingSamples() {
        compare(Models.thermalChartValues([null, -1, 0, undefined, 120, 140], 100), [null, null, 0, null, 100, 100]);
        const m = monitor();
        m.gpuChartTemperatureHistory = [null, null, null];
        const g = Models.gpu(m, settings());
        compare(g.series("line").length, 1);
        compare(g.thermalTicks[0].text, "100%");
    }
    function test_perDeviceMemorySensor() {
        const text = "N|00000000:03:00.0, RTX 2080 Ti, 33, 1240, 22528, 36, 48, 36.4, 200, 6800, 3, 16\nN|00000000:04:00.0, NVIDIA, 50, 2048, 12288, 45, 0, 70, 170, 7000, 3, 8\nQ|GPU 00000000:03:00.0\nQ|GPU Current Temp : 36 C\nQ|Memory Current Temp : N/A\nQ|Memory Max Operating Temp : N/A\nQ|GPU 00000000:04:00.0\nQ|Memory Current Temp : 67 C";
        const rows = Telemetry.parse(text);
        compare(rows[0].memoryTemp, -1);
        compare(rows[1].memoryTemp, 67);
        verify(Telemetry.command("0000:03:00.0", "", "nvidia", false, true).indexOf(" -q -d TEMPERATURE") >= 0);
    }
    function test_gpuLoadBlendsGreenToRedAtConfiguredThresholds() {
        const cfg = settings();
        cfg.loadColors = true;
        cfg.loadWarn = 70;
        cfg.loadCrit = 90;
        cfg.gpuColor = "#ee5588";
        cfg.loadCritColor = "#ff0000";
        const sample = monitor();
        sample.gpuPercent = 80;
        sample.gpuHistory = [50, 70, 80, 90, 100];
        const model = Models.gpu(sample, cfg);
        const line = model.series("line")[0];
        compare(line.color, "#44ddaa", "threshold mode starts green despite a custom GPU accent");
        compare(line.blendBands, true);
        compare(line.bands, [0, 0, 0.5, 1, 1]);
        compare(model.markers[0].value, 90, "the red marker is at the critical threshold");
        verify(model.readingColor.r > 0.45 && model.readingColor.g > 0.45, "80% is halfway between green and red");
        sample.gpuPercent = 90;
        const critical = Models.gpu(sample, cfg);
        verify(critical.readingColor.r > 0.99 && critical.readingColor.g < 0.01, "the critical threshold is red");
    }

    function test_shaderBlendBandEncoding() {
        const series = Data.normalize({
            values: [20, 40, 60],
            color: "#44ddaa",
            bands: [0, 0.5, 1],
            blendBands: true
        }, { lineWidth: 2.2, fill: 0.35 });
        const encoded = Data.encode([series], 100, "line", 2);
        compare(encoded.bytes[8] & 8, 8, "continuous-band flag is stored in the series header");
        const at = i => (Data.ROW + i) * 4 + 2;
        compare(encoded.bytes[at(0)], 0);
        compare(encoded.bytes[at(1)], 128);
        compare(encoded.bytes[at(2)], 255);
    }

    function test_shaderGapEncoding() {
        const series = Models.gpu(monitor(), settings()).series("line").map(s => Data.normalize(s, {lineWidth: 2.2, fill: 0.35}));
        const encoded = Data.encode(series, 100, "line", 2);
        const gap = (Data.ROW + encoded.stride + 1) * 4;
        compare(encoded.bytes[gap], 255);
        compare(encoded.bytes[gap + 1], 255);
    }
}

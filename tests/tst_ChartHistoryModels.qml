import QtQuick
import QtTest
import "../package/contents/ui/HistoryStore.js" as HistoryStore
import "../package/contents/ui/SectionModels.js" as Models

TestCase {
    name: "ChartHistoryModels"

    function test_gpuLoadCoreAndVramShareOneTimeline() {
        var store = HistoryStore.empty();
        var start = 5000000;
        for (var i = 0; i <= 60; i++)
            store = HistoryStore.append(store, [i, 40 + i, 50 + i], start + i * 1000);

        var monitor = {
            gpuPercent: 60,
            gpuHistory: [58, 59, 60],
            gpuChartTemperatureHistory: [],
            gpuChartVramTemperatureHistory: [],
            chartHistories: { gpu: store },
            isLineDisabled: function () { return false; }
        };
        var cfg = {
            gpuChartShowTemperatureLine: true,
            gpuChartShowVramTemperatureLine: true,
            gpuTemperatureChartMax: 120,
            chartHistoryRangeSeconds: 60,
            historySize: 60,
            gpuColor: "#ee5588"
        };

        var model = Models.gpu(monitor, cfg);
        var series = model.series("line");
        compare(series.length, 3);
        compare(series[0].values[60], 60);
        compare(series[1].tooltipValues[60], "100°C");
        compare(series[2].tooltipValues[60], "110°C");
        compare(series[0].times[0], series[1].times[0]);
        compare(series[1].times[60], series[2].times[60]);
    }

    function test_rangeSelectionChangesTheVisibleWindow() {
        var store = HistoryStore.empty();
        var start = 8000000;
        for (var i = 0; i <= 1800; i++)
            store = HistoryStore.append(store, [50 + i % 50], start + i * 1000);

        var monitor = {
            gpuPercent: 50,
            gpuHistory: [1798, 1799, 1800],
            gpuChartTemperatureHistory: [],
            gpuChartVramTemperatureHistory: [],
            chartHistories: { gpu: store },
            isLineDisabled: function () { return false; }
        };
        var cfg = {
            gpuChartShowTemperatureLine: false,
            gpuChartShowVramTemperatureLine: false,
            gpuTemperatureChartMax: 120,
            chartHistoryRangeSeconds: 300,
            historySize: 60,
            gpuColor: "#ee5588"
        };

        var fiveMinutes = Models.gpu(monitor, cfg).series("line")[0].values;
        cfg.chartHistoryRangeSeconds = 60;
        var oneMinute = Models.gpu(monitor, cfg).series("line")[0].values;
        compare(fiveMinutes.length, 61);
        compare(oneMinute.length, 61);
        compare(fiveMinutes[0], 50);
        compare(oneMinute[0], 90);
        compare(fiveMinutes[60], 50);
        compare(oneMinute[60], 50);
    }
}

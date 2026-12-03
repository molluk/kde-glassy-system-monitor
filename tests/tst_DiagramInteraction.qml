import QtQuick
import QtTest
import "../package/contents/ui/diagram" as Charts

TestCase {
    id: tests
    name: "DiagramInteraction"
    when: windowShown

    property var chart: null
    property int selectedRange: 0

    function samples() {
        var values = [], times = [], labels = [];
        for (var i = 0; i <= 60; i++) {
            values.push(i);
            times.push(100000 + i * 1000);
            labels.push(i + "%");
        }
        return [{ label: "GPU load", color: "#ff66aa", values: values, times: times, tooltipValues: labels }];
    }

    Component {
        id: chartComponent
        Charts.Diagram {
            width: 320
            height: 120
            renderer: "canvas"
            style: "line"
            smoothScroll: false
            bloom: false
            glow: 0
            historyRangeEnabled: true
            historyRangeSeconds: 60
            series: tests.samples()
            maxValue: 100
            onHistoryRangeSelected: tests.selectedRange = seconds
        }
    }

    function init() {
        selectedRange = 0;
        chart = createTemporaryObject(chartComponent, tests);
        verify(chart !== null);
        wait(30);
    }

    function test_hoverShowsHistoricalValue() {
        mouseMove(chart, chart.plotLeft + chart.plotWidth - 1, 52);
        tryVerify(function () { return chart.hoverActive; });
        compare(chart.hoverIndex, 60);
        compare(chart.hoverEntries.length, 1);
        compare(chart.hoverEntries[0].value, "60%");
        compare(chart.hoverPoints.length, 1);
        mouseMove(chart, chart.plotLeft - 2, 52);
        tryVerify(function () { return !chart.hoverActive; });
    }

    function test_rangeMenuEmitsSelectedPeriod() {
        mouseClick(chart, chart.width - 20, 10);
        tryVerify(function () { return chart.rangeMenuOpen; });
        mouseClick(chart, chart.width / 2, 39);
        tryVerify(function () { return selectedRange === 300; });
        verify(!chart.rangeMenuOpen);
    }
}

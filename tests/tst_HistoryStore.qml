import QtQuick
import QtTest
import "../package/contents/ui/HistoryStore.js" as HistoryStore

TestCase {
    name: "HistoryStore"

    function test_recentWindowKeepsSampleResolution() {
        var store = HistoryStore.empty();
        var start = 1000000;
        for (var i = 0; i <= 60; i++)
            store = HistoryStore.append(store, [i, 100 - i], start + i * 1000);

        compare(store.raw.length, 61);
        compare(store.archive.length, 0);
        compare(store.originTime, start);
        var selected = HistoryStore.selectRange(store, 60000, 60);
        compare(selected.values.length, 2);
        compare(selected.values[0].length, 61);
        compare(selected.values[0][0], 0);
        compare(selected.values[0][60], 60);
        compare(selected.values[1][60], 40);
        compare(selected.sourceCount, 61);
    }

    function test_oldSamplesFoldIntoMinuteBuckets() {
        var store = HistoryStore.empty();
        var start = 2000000;
        for (var i = 0; i <= 32; i++)
            store = HistoryStore.append(store, [i, i * 2], start + i * 60000);

        compare(store.archive.length, 1);
        compare(store.raw.length, 32);
        var selected = HistoryStore.selectRange(store, 3600000, 60);
        verify(selected.sourceCount >= 32);
        compare(selected.values[0][60], 32);
        compare(selected.values[1][60], 64);
    }

    function test_24HourWindowUsesArchivedAndRawSamples() {
        var store = HistoryStore.empty();
        var start = 3000000;
        for (var i = 0; i <= 25 * 60; i++)
            store = HistoryStore.append(store, [i], start + i * 60000);

        verify(store.archive.length > 1000);
        verify(store.raw.length <= 32);
        var selected = HistoryStore.selectRange(store, 24 * 60 * 60000, 60);
        verify(selected.sourceCount >= 1400);
        compare(selected.values[0][60], 1500);
    }

    function test_missingValuesRemainGaps() {
        var store = HistoryStore.empty();
        store = HistoryStore.append(store, [10, null], 4000000);
        store = HistoryStore.append(store, [20, null], 4001000);
        store = HistoryStore.append(store, [30, null], 4002000);
        var selected = HistoryStore.selectRange(store, 2000, 10);
        compare(selected.values[0][10], 30);
        for (var i = 0; i < selected.values[1].length; i++)
            compare(selected.values[1][i], null);
    }
}

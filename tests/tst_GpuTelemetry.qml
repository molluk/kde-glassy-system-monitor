import QtQuick
import QtTest
import "../package/contents/ui/GpuTelemetry.js" as T

TestCase {
    name: "GpuTelemetry"

    function test_multiDevice() {
        const rows = T.parse("D|0000:01:00.0|card1|0x10de\nN|00000000:01:00.0, RTX 2080 Ti, 98, 11000, 22528, 71, 0, 199.4, 200, 6800, 3, 16\nQ|GPU 00000000:01:00.0\nQ|Memory Current Temp : N/A\nD|0000:02:00.0|card2|0x1002\nS|gpu_busy_percent|43\nS|hwmon3/temp1_input|52000\nS|hwmon3/temp2_label|junction\nS|hwmon3/temp2_input|78000\nS|hwmon3/temp3_label|mem\nS|hwmon3/temp3_input|62000\nS|hwmon3/fan1_input|0\nS|hwmon3/power1_average|50000000\nS|hwmon3/power1_cap|100000000\nS|current_link_speed|16.0 GT/s PCIe\nS|current_link_width|8\nS|mclk|1: 1000Mhz *");
        compare(rows.length, 2);
        compare(rows[0].id, "0000:01:00.0");
        compare(rows[0].power, 199.4);
        compare(rows[0].limit, 200);
        compare(rows[0].fanPercent, 0);
        compare(rows[0].memoryClock, 6800);
        compare(rows[0].memoryTemp, -1);
        compare(rows[0].vramTotal, 22528 * 1048576);
        compare(rows[1].temperature, 52);
        compare(rows[1].hotspot, 78);
        compare(rows[1].memoryTemp, 62);
        compare(rows[1].fans[0].rpm, 0);
        compare(rows[1].power, 50);
        compare(rows[1].limit, 100);
        compare(rows[1].pcieGen, 4);
        compare(rows[1].pcieWidth, 8);
        compare(rows[1].memoryClock, 1000);
        compare(T.selected(rows, "00000000:02:00.0", "").id, rows[1].id);
    }

    function test_unavailable() {
        const rows = T.parse("N|00000000:03:00.0, NVIDIA, N/A, N/A, N/A, N/A, [Not Supported], N/A, N/A, N/A, N/A, N/A");
        compare(rows.length, 1);
        compare(rows[0].temperature, -1);
        compare(rows[0].power, -1);
        compare(rows[0].fanPercent, -1);
        compare(rows[0].pcieGen, -1);
        compare(T.parse("D|0000:02:00.0|card2|0x1002\nS|hwmon0/temp2_input|76000")[0].hotspot, -1);
        compare(T.parse("").length, 0);
        compare(T.command("bad", "/tmp/foo; id", "nvidia", false, false), "");
        verify(T.command("", "", "", true, false).indexOf(" -q -d TEMPERATURE") < 0);
        verify(T.command("", "", "", true, true).indexOf(" -q -d TEMPERATURE") >= 0);
    }

    function test_history() {
        let h = {};
        for (let i = 0; i < 15; ++i)
            h = T.nextHistory(h, [{id: "a", temperature: 40 + i}, {id: "b", temperature: i === 14 ? -1 : 60}], 10);
        compare(h.a.length, 10);
        compare(h.a[0], 45);
        compare(h.a[9], 54);
        compare(h.b[9], null);
        h = T.nextHistory(h, [{id: "a", temperature: 55}], 10);
        verify(h.b === undefined);
    }

    function test_thresholds() {
        const cfg = {gpuShowTempAlerts: true, gpuTempWarn: 75, gpuTempCrit: 85};
        compare(T.alertLevel(cfg, 74), 0);
        compare(T.alertLevel(cfg, 75), 1);
        compare(T.alertLevel(cfg, 85), 2);
        compare(T.alertLevel(cfg, -1), 0);
        compare(T.alertLevel(cfg, null), 0);
        compare(T.alertLevel({gpuShowTempAlerts: false}, 99), 0);
        compare(T.thresholds({gpuTempWarn: 90, gpuTempCrit: 80}).crit, 90);
    }

    function test_notifications() {
        const cfg = {gpuShowTempAlerts: true, gpuTempWarn: 75, gpuTempCrit: 85};
        const sample = temp => [{id: "a", temperature: temp}, {id: "b", temperature: 40}];
        let r = T.notificationTransitions({}, sample(76), cfg, 1000);
        compare(r.events.length, 1);
        compare(r.events[0].level, 1);
        r = T.notificationTransitions(r.state, sample(74), cfg, 2000);
        compare(r.state.a.level, 1);
        compare(r.events.length, 0);
        r = T.notificationTransitions(r.state, sample(86), cfg, 3000);
        compare(r.events.length, 1);
        compare(r.events[0].level, 2);
        r = T.notificationTransitions(r.state, sample(70), cfg, 4000);
        compare(r.state.a.level, 0);
        r = T.notificationTransitions(r.state, sample(86), cfg, 5000);
        compare(r.events.length, 0);
    }

    function test_intel() {
        const row = {id: "a", vendor: "intel", util: -1, rc6: 1500};
        compare(T.withIntelUsage([row], [], 1000)[0].util, -1);
        compare(T.withIntelUsage([row], [{id: "a", rc6: 1000}], 1000)[0].util, 50);
        compare(T.withIntelUsage([row], [{id: "a", rc6: 1600}], 1000)[0].util, -1);
    }

    function test_heatmap() {
        compare(T.heatColor(0), "#347b72");
        compare(T.heatColor(50), "#e4cd65");
        compare(T.heatColor(95), "#ff5263");
    }
}

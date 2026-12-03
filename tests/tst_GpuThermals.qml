import QtQuick
import QtTest
import "../package/contents/ui/Probes.js" as Probes

TestCase {
    name: "GpuThermals"
    function test_nvidia() {
        var t = Probes.nvidiaThermals("98, 1545, 0, 0, 11100, 22528, 71, 0");
        compare(t.temperature, 71);
        compare(t.fanPercent, 0);
        t = Probes.nvidiaThermals("98, 1545, 0, 0, 11100, 22528, N/A, [Not Supported]");
        compare(t.temperature, -1);
        compare(t.fanPercent, -1);
        t = Probes.nvidiaThermals("");
        compare(t.temperature, -1);
        compare(t.fanPercent, -1);
    }
    function test_hwmon() {
        var t = Probes.parseGpuHwmon("temp1_input|65000\nfan1_input|0\nfan2_input|1234\ninvalid");
        compare(t.temperature, 65);
        compare(t.fanRpms.length, 2);
        compare(t.fanRpms[0].rpm, 0);
        compare(t.fanRpms[1].rpm, 1234);
        compare(Probes.parseGpuHwmon("").temperature, -1);
        compare(Probes.gpuHwmonCommand("/sys/class/drm/card1; echo bad"), "");
        verify(Probes.gpuHwmonCommand("/sys/class/drm/card1").length > 0);
    }
}

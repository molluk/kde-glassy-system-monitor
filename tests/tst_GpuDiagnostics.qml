import QtQuick
import QtTest
import "../package/contents/ui/GpuTelemetry.js" as T

TestCase {
    name: "GpuDiagnostics"
    function test_perDevice() {
        const rows = T.parse("N|00000000:03:00.0, RTX 2080 Ti, 98, 10000, 22528, 71, 48, 199, 200, 6800, 3, 16\nN|00000000:04:00.0, RTX 3060, 20, 1000, 12288, 40, 0, 30, 170, 7000, 3, 8\nX|00000000:03:00.0, GPU-a123, P2, 41, 12000\nX|00000000:04:00.0, GPU-b456, P8, 0, 11000\nR|GPU 00000000:03:00.0\nR|SW Power Cap : Active\nR|HW Thermal Slowdown : Not Active\nR|GPU 00000000:04:00.0\nR|GPU Idle : Active\nP|GPU-a123, 123, /usr/bin/llama-server, 10000\nPOK");
        compare(rows.length, 2);
        compare(rows[0].pstate, "P2");
        compare(rows[0].memoryUtil, 41);
        compare(rows[0].vramFree, 12000 * 1048576);
        compare(rows[0].clockReasons, ["Software power cap"]);
        compare(rows[0].computeProcesses[0].name, "llama-server");
        compare(rows[1].clockReasons, ["Idle"]);
        compare(rows[1].computeProcesses.length, 0);
        verify(T.vramPercent(rows[0]) > 44 && T.vramPercent(rows[0]) < 45);
    }
    function test_unavailable() {
        const rows = T.parse("X|00000000:03:00.0, GPU-a123, N/A, N/A, N/A");
        compare(rows[0].pstate, "");
        compare(rows[0].memoryUtil, -1);
        compare(rows[0].vramFree, -1);
        compare(rows[0].clockReasons, null);
        compare(rows[0].computeProcesses, null);
        compare(T.vramPercent(rows[0]), -1);
        verify(T.command("0000:03:00.0", "", "nvidia", false, false, {}).indexOf("query-compute-apps") < 0);
        verify(T.command("0000:03:00.0", "", "nvidia", false, false, {processes:true}).indexOf("query-compute-apps") >= 0);
    }
}

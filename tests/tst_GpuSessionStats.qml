import QtQuick
import QtTest
import "../package/contents/ui/GpuTelemetry.js" as T
TestCase {
    name: "GpuSessionStats"
    function test_stats() {
        let s = T.nextStats({}, [{id:"a",temperature:30},{id:"b",temperature:50}], "temperature");
        s = T.nextStats(s, [{id:"a",temperature:70},{id:"b",temperature:-1}], "temperature");
        compare(s.a, {count:2,min:30,max:70,mean:50});
        compare(s.b, {count:1,min:50,max:50,mean:50});
        s = T.nextStats(s, [{id:"a",temperature:null}], "temperature");
        compare(s.a.count,2);
        verify(s.b === undefined);
    }
    function test_history() {
        let h = {};
        for (let i=0;i<15;i++)
            h=T.nextMetricHistory(h,[{id:"a",power:i},{id:"b",power:-1}],10,"power");
        compare(h.a.length,10);
        compare(h.a[0],5);
        compare(h.a[9],14);
        compare(h.b[9],null);
    }
}

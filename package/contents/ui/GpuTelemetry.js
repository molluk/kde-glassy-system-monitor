.pragma library

// Independent device telemetry. Every sample is keyed by canonical PCI BDF,
// never by the order of nvidia-smi output or the unstable DRM card index.
function pciKey(value) {
    var match = /^([0-9a-f]{4}|[0-9a-f]{8}):([0-9a-f]{2}):([0-9a-f]{2}\.[0-7])$/i.exec(String(value || "").trim());
    if (!match)
        return "";
    var domain = parseInt(match[1], 16).toString(16);
    while (domain.length < 4)
        domain = "0" + domain;
    return (domain + ":" + match[2] + ":" + match[3]).toLowerCase();
}

function number(value, max) {
    var s = String(value === undefined || value === null ? "" : value).trim();
    if (!/^\d+(?:\.\d+)?$/.test(s))
        return -1;
    var v = Number(s);
    return isFinite(v) && v <= (max === undefined ? Number.MAX_VALUE : max) ? v : -1;
}

function empty(id, card, vendor) {
    return { id: id, card: card || "", vendor: vendor || "", name: "", util: -1,
        vramUsed: -1, vramTotal: -1, temperature: -1, fanPercent: -1, fans: [],
        power: -1, limit: -1, memoryClock: -1, hotspot: -1, memoryTemp: -1,
        pcieGen: -1, pcieWidth: -1, rc6: -1, pstate: "", memoryUtil: -1, vramFree: -1, clockReasons: null, computeProcesses: null, uuid: "" };
}

var NVIDIA_FIELDS = "pci.bus_id,name,utilization.gpu,memory.used,memory.total,temperature.gpu,fan.speed,power.draw,enforced.power.limit,clocks.current.memory,pcie.link.gen.current,pcie.link.width.current";

function command(pci, cardPath, vendor, all, extraTemps, diagnostics) {
    diagnostics = diagnostics || {};
    var key = pciKey(pci);
    var card = /^\/sys\/class\/drm\/card\d+$/.test(cardPath || "") ? cardPath : "";
    if (!all && !key && !card)
        return "";
    var out = "export LC_ALL=C; ";
    // Restrict the selected-device path; no user-controlled shell fragments.
    var paths = all ? "/sys/class/drm/card[0-9]*" : card;
    if (paths) {
        out += "for d in " + paths + "; do c=$(basename \"$d\"); " +
            "case \"$c\" in *-*) continue;; card[0-9]*) ;; *) continue;; esac; " +
            "v=$(cat \"$d/device/vendor\" 2>/dev/null) || continue; " +
            "p=$(basename \"$(readlink -f \"$d/device\" 2>/dev/null)\"); " +
            "printf 'D|%s|%s|%s\\n' \"$p\" \"$c\" \"$v\"; " +
            "for f in gpu_busy_percent mem_info_vram_used mem_info_vram_total current_link_speed current_link_width; do " +
            "[ -r \"$d/device/$f\" ] && printf 'S|%s|%s\\n' \"$f\" \"$(cat \"$d/device/$f\" 2>/dev/null)\"; done; " +
            "[ ! -r \"$d/gt/gt0/rc6_residency_ms\" ] || printf 'S|rc6|%s\\n' \"$(cat \"$d/gt/gt0/rc6_residency_ms\" 2>/dev/null)\"; " +
            "if [ -r \"$d/device/pp_dpm_mclk\" ]; then awk '/\\*/ {print \"S|mclk|\" $0; exit}' \"$d/device/pp_dpm_mclk\" 2>/dev/null; fi; " +
            "for h in \"$d\"/device/hwmon/hwmon*; do [ -d \"$h\" ] || continue; hn=$(basename \"$h\"); " +
            "for f in \"$h\"/temp[0-9]*_input \"$h\"/temp[0-9]*_label \"$h\"/fan[0-9]*_input \"$h\"/power1_average \"$h\"/power1_input \"$h\"/power1_cap \"$h\"/freq[0-9]*_input \"$h\"/freq[0-9]*_label; do " +
            "[ -r \"$f\" ] || continue; printf 'S|%s/%s|%s\\n' \"$hn\" \"$(basename \"$f\")\" \"$(cat \"$f\" 2>/dev/null)\"; done; done; done; ";
    }
    if (all || vendor === "nvidia") {
        var target = !all && key ? " -i " + key : "";
        // A single CSV query for every NVIDIA card in all-GPU mode.
        out += "if command -v nvidia-smi >/dev/null 2>&1; then timeout -k 1s 4s nvidia-smi --query-gpu=" + NVIDIA_FIELDS +
            " --format=csv,noheader,nounits" + target + " 2>/dev/null | sed 's/^/N|/'; ";
        // Separate optional query: unsupported memory temperature must never
        // invalidate the standard utilization/power/clock query.
        if (extraTemps)
            out += "timeout -k 1s 4s nvidia-smi -q -d TEMPERATURE" + target + " 2>/dev/null | sed 's/^/Q|/'; ";
        // Optional queries cannot invalidate the existing GPU load query.
        if (diagnostics.state || diagnostics.memory || diagnostics.free || diagnostics.processes)
            out += "timeout -k 1s 4s nvidia-smi --query-gpu=pci.bus_id,uuid,pstate,utilization.memory,memory.free --format=csv,noheader,nounits" + target + " 2>/dev/null | sed 's/^/X|/'; ";
        if (diagnostics.reasons)
            out += "timeout -k 1s 4s nvidia-smi -q -d PERFORMANCE" + target + " 2>/dev/null | sed 's/^/R|/'; ";
        if (diagnostics.processes)
            out += "if p=$(timeout -k 1s 4s nvidia-smi --query-compute-apps=gpu_uuid,pid,process_name,used_gpu_memory --format=csv,noheader,nounits" + target + " 2>/dev/null); then printf '%s\\n' \"$p\" | sed 's/^/P|/'; printf 'POK\\n'; fi; ";
        out += "fi; ";
    }
    return out;
}

function linkGeneration(value) {
    var match = /^\s*(\d+(?:\.\d+)?)\s*GT\/s/i.exec(String(value || ""));
    if (!match)
        return -1;
    var speeds = [2.5, 5, 8, 16, 32, 64, 128];
    var i = speeds.indexOf(Number(match[1]));
    return i < 0 ? -1 : i + 1;
}

function parse(text) {
    var rows = {}, sys = {}, current = "", qid = "", rid = "", processRows = [], processOk = false;
    function ensure(id, card, vendor) {
        if (!rows[id])
            rows[id] = empty(id, card, vendor);
        return rows[id];
    }
    String(text || "").split("\n").forEach(function (line) {
        if (line.indexOf("D|") === 0) {
            var fields = line.split("|");
            var card = /^card\d+$/.test(fields[2] || "") ? fields[2] : "";
            current = pciKey(fields[1]) || card;
            if (!current)
                return;
            var vendor = ({ "0x10de": "nvidia", "0x1002": "amd", "0x8086": "intel" })[fields[3]] || "other";
            ensure(current, card, vendor);
            sys[current] = {};
        } else if (line.indexOf("S|") === 0 && current && sys[current]) {
            var parts = line.split("|");
            sys[current][parts[1]] = parts.slice(2).join("|").trim();
        } else if (line.indexOf("N|") === 0) {
            var csv = line.slice(2).split(",").map(function (s) { return s.trim(); });
            var id = pciKey(csv[0]);
            if (!id || csv.length < 12)
                return;
            var row = ensure(id, "", "nvidia");
            row.vendor = "nvidia";
            row.name = csv[1];
            var fieldsN = ["util", "vramUsed", "vramTotal", "temperature", "fanPercent", "power", "limit", "memoryClock", "pcieGen", "pcieWidth"];
            var maxima = [100, undefined, undefined, 200, 100, undefined, undefined, undefined, 7, 64];
            fieldsN.forEach(function (field, i) {
                var v = number(csv[i + 2], maxima[i]);
                if (v >= 0)
                    row[field] = (field === "vramUsed" || field === "vramTotal") ? v * 1048576 : v;
            });
        } else if (line.indexOf("X|") === 0) {
            var x = line.slice(2).split(",").map(function(s) { return s.trim(); });
            var xid = pciKey(x[0]);
            if (!xid || x.length < 5)
                return;
            var extra = ensure(xid, "", "nvidia");
            extra.uuid = /^GPU-[0-9a-f-]+$/i.test(x[1]) ? x[1] : "";
            extra.pstate = /^P\d{1,2}$/.test(x[2]) ? x[2] : "";
            extra.memoryUtil = number(x[3], 100);
            var free = number(x[4]);
            extra.vramFree = free >= 0 ? free * 1048576 : -1;
        } else if (line.indexOf("R|") === 0) {
            var rawReason = line.slice(2).trim();
            var device = /^GPU\s+(\S+)$/.exec(rawReason);
            if (device) {
                rid = pciKey(device[1]);
                return;
            }
            var reason = /^(.+?)\s*:\s*(Active|Not Active)$/i.exec(rawReason);
            var name = reason ? clockReasonLabel(reason[1]) : "";
            if (rid && rows[rid] && name) {
                if (rows[rid].clockReasons === null)
                    rows[rid].clockReasons = [];
                if (reason[2].toLowerCase() === "active" && rows[rid].clockReasons.indexOf(name) < 0)
                    rows[rid].clockReasons.push(name);
            }
        } else if (line.indexOf("P|") === 0) {
            var process = /^([^,]+),\s*(\d+),\s*(.*),\s*([^,]+)$/.exec(line.slice(2));
            if (process && /^GPU-[0-9a-f-]+$/i.test(process[1].trim())) {
                var memory = number(process[4]);
                processRows.push({uuid: process[1].trim(), pid: Number(process[2]), name: process[3].trim().split("/").pop(),
                    bytes: memory >= 0 ? memory * 1048576 : -1});
            }
        } else if (line.trim() === "POK") {
            processOk = true;
        } else if (line.indexOf("Q|") === 0) {
            var raw = line.slice(2).trim();
            var gpu = /^GPU\s+(\S+)$/.exec(raw);
            if (gpu) {
                qid = pciKey(gpu[1]);
                return;
            }
            var temp = /^(Memory Current Temp|GPU Hot Spot Temp|GPU Hotspot Temp)\s*:\s*(\d+(?:\.\d+)?)\s*C$/i.exec(raw);
            if (temp && qid && rows[qid]) {
                var value = number(temp[2], 200);
                if (value >= 0)
                    rows[qid][/^memory/i.test(temp[1]) ? "memoryTemp" : "hotspot"] = value;
            }
        }
    });
    Object.keys(sys).forEach(function (id) {
        var row = rows[id], data = sys[id];
        function set(field, value) {
            if (row[field] < 0 && value >= 0)
                row[field] = value;
        }
        set("util", number(data.gpu_busy_percent, 100));
        set("rc6", number(data.rc6));
        set("vramUsed", number(data.mem_info_vram_used));
        set("vramTotal", number(data.mem_info_vram_total));
        set("pcieGen", linkGeneration(data.current_link_speed));
        set("pcieWidth", number(data.current_link_width, 64));
        var clk = /(\d+(?:\.\d+)?)\s*MHz/i.exec(data.mclk || "");
        if (clk)
            set("memoryClock", number(clk[1]));
        // Prefer average to instantaneous when both are available.
        var keys = Object.keys(data);
        ["power1_average", "power1_input", "power1_cap"].forEach(function (name) {
            keys.filter(function (k) { return k.split("/")[1] === name; }).forEach(function (k) {
                var v = number(data[k]);
                if (v >= 0)
                    set(name === "power1_cap" ? "limit" : "power", v / 1000000);
            });
        });
        keys.forEach(function (k) {
            var t = /^(hwmon\d+\/temp\d+)_input$/.exec(k);
            var f = /^(hwmon\d+\/fan(\d+))_input$/.exec(k);
            var c = /^(hwmon\d+\/freq\d+)_input$/.exec(k);
            var v = number(data[k]);
            if (t && v >= 0 && v <= 200000) {
                var label = String(data[t[1] + "_label"] || "").toLowerCase();
                if (/junction|hot\s*spot/.test(label))
                    set("hotspot", v / 1000);
                else if (/mem|vram/.test(label))
                    set("memoryTemp", v / 1000);
                else if (/edge|core|gpu/.test(label) || (!label && /\/temp1$/.test(t[1])))
                    set("temperature", v / 1000);
            } else if (f && v >= 0 && v <= 100000) {
                row.fans.push({ label: f[2], rpm: v });
            } else if (c && v >= 0 && /mclk|memory/i.test(data[c[1] + "_label"] || "")) {
                set("memoryClock", v / 1000000);
            }
        });
    });
    return Object.keys(rows).sort().map(function (key) {
        var row = rows[key];
        if (row.vendor !== "nvidia" && row.vramTotal > 0 && row.vramUsed >= 0 && row.vramUsed <= row.vramTotal)
            row.vramFree = row.vramTotal - row.vramUsed;
        if (processOk && row.uuid)
            row.computeProcesses = processRows.filter(function(p) { return p.uuid === row.uuid; }).sort(function(a,b) { return b.bytes - a.bytes || a.pid - b.pid; });
        return row;
    });
}

function selected(rows, pci, path) {
    var key = pciKey(pci), card = String(path || "").split("/").pop();
    return rows.find(function (row) { return (key && row.id === key) || (card && row.card === card); }) || null;
}

function thresholds(cfg) {
    var warn = number(cfg.gpuTempWarn, 110), crit = number(cfg.gpuTempCrit, 110);
    warn = Math.max(40, warn < 0 ? 75 : warn);
    crit = Math.max(warn, crit < 0 ? 85 : crit);
    return { warn: warn, crit: crit };
}

function alertLevel(cfg, value) {
    if (!cfg.gpuShowTempAlerts || value === null || value === undefined || !(value >= 0))
        return 0;
    var t = thresholds(cfg);
    return value >= t.crit ? 2 : value >= t.warn ? 1 : 0;
}

function nextHistory(previous, rows, limit) {
    var out = {};
    var n = Math.max(10, Math.min(300, Number(limit) || 60));
    rows.forEach(function (row) {
        var old = Array.isArray(previous[row.id]) ? previous[row.id] : [];
        out[row.id] = old.concat([row.temperature >= 0 ? row.temperature : null]).slice(-n);
    });
    return out;
}

function heatColor(value) {
    var n = Math.max(0, Math.min(100, Number(value) || 0));
    return n >= 90 ? "#ff5263" : n >= 70 ? "#ff9f43" : n >= 40 ? "#e4cd65" : n >= 15 ? "#55bd9b" : "#347b72";
}

// Intel idle residency is cumulative. Diff only identical PCI devices,
// never the first sample or a reset counter.
function withIntelUsage(rows, previous, elapsedMs) {
    return rows.map(function (row) {
        if (row.vendor !== "intel" || row.util >= 0 || row.rc6 < 0 || !(elapsedMs > 0))
            return row;
        var old = previous.find(function (r) { return r.id === row.id; });
        if (!old || old.rc6 < 0 || row.rc6 < old.rc6)
            return row;
        return Object.assign({}, row, { util: Math.min(100, Math.max(0, 100 * (1 - (row.rc6 - old.rc6) / elapsedMs))) });
    });
}

// Notifications on threshold transitions, with 3°C hysteresis on recovery.
// Escalation to critical bypasses the warning cooldown once; otherwise a
// per-device five-minute cooldown prevents repeated notifications.
function notificationTransitions(previous, rows, cfg, now) {
    var state = {}, events = [], t = thresholds(cfg);
    rows.forEach(function (row) {
        var old = previous[row.id] || { level: 0, last: -1, lastLevel: 0 };
        if (row.temperature < 0) {
            state[row.id] = old;
            return;
        }
        var level = alertLevel(cfg, row.temperature);
        if (old.level === 2 && row.temperature > t.crit - 3)
            level = 2;
        else if (old.level >= 1 && level === 0 && row.temperature > t.warn - 3)
            level = 1;
        var next = { level: level, last: old.last, lastLevel: old.lastLevel };
        if (level > old.level && (old.last < 0 || now - old.last >= 300000 || level > old.lastLevel)) {
            events.push({ row: row, level: level });
            next.last = now;
            next.lastLevel = level;
        }
        state[row.id] = next;
    });
    return { state: state, events: events };
}

function clockReasonLabel(label) {
    var names = {"gpu idle":"Idle","applications clocks setting":"Applications clocks",
        "sw power cap":"Software power cap","hw slowdown":"Hardware slowdown","sync boost":"Sync boost",
        "sw thermal slowdown":"Software thermal slowdown","hw thermal slowdown":"Hardware thermal slowdown",
        "hw power brake slowdown":"Hardware power brake","display clock setting":"Display clocks"};
    return names[String(label || "").trim().toLowerCase()] || "";
}
function vramPercent(row) {
    return row.vramTotal > 0 && row.vramUsed >= 0 && row.vramUsed <= row.vramTotal ? row.vramUsed / row.vramTotal * 100 : -1;
}

// Session statistics use an online mean and retain no unbounded sample list.
// Power history is separate from temperature and uses the same slow poll.
function metricSample(v) {
    return typeof v === "number" && isFinite(v) && v >= 0 ? v : null;
}
function nextStats(previous, rows, field) {
    var result = {};
    rows.forEach(function(row) {
        var old = previous[row.id] || null, v = metricSample(row[field]);
        if (v === null) {
            if (old) result[row.id] = old;
            return;
        }
        var count = old ? old.count + 1 : 1;
        result[row.id] = {count: count, min: old ? Math.min(old.min,v) : v,
            max: old ? Math.max(old.max,v) : v, mean: old ? old.mean + (v-old.mean)/count : v};
    });
    return result;
}
function nextMetricHistory(previous, rows, limit, field) {
    var out = {}, n = Math.max(10, Math.min(300, Number(limit) || 60));
    rows.forEach(function(row) {
        out[row.id] = (previous[row.id] || []).concat([metricSample(row[field])]).slice(-n);
    });
    return out;
}

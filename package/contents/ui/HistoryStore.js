.pragma library

// Two-tier chart history:
// - the most recent 30 minutes plus one bucket-alignment margin stay raw;
// - older samples are folded into one-minute buckets for a further 24 hours.
// The chart renderer receives a small, time-aligned resample (normally 61 points).
var RAW_WINDOW_MS = 31 * 60 * 1000;
var ARCHIVE_WINDOW_MS = 24 * 60 * 60 * 1000;
var MINUTE_MS = 60 * 1000;

function empty() {
    return { raw: [], archive: [], originTime: 0 };
}

function valid(value) {
    return typeof value === "number" && isFinite(value) && value >= 0;
}

function cleanValues(values) {
    return (values || []).map(function (value) {
        return valid(value) ? value : null;
    });
}

function addArchiveSample(archive, sample) {
    var minute = Math.floor(sample.time / MINUTE_MS) * MINUTE_MS;
    var bucket = archive.length && archive[archive.length - 1].time === minute
        ? archive[archive.length - 1] : null;
    if (!bucket) {
        bucket = { time: minute, samples: 0, sum: [], count: [], min: [], max: [] };
        archive.push(bucket);
    }
    bucket.samples++;
    for (var i = 0; i < sample.values.length; i++) {
        var value = sample.values[i];
        if (!valid(value))
            continue;
        var count = bucket.count[i] || 0;
        bucket.sum[i] = (bucket.sum[i] || 0) + value;
        bucket.count[i] = count + 1;
        bucket.min[i] = count ? Math.min(bucket.min[i], value) : value;
        bucket.max[i] = count ? Math.max(bucket.max[i], value) : value;
    }
}

// Returns a new store so QML observes the property change.
function append(store, values, timestamp) {
    store = store || empty();
    var now = typeof timestamp === "number" && isFinite(timestamp) ? timestamp : Date.now();
    var raw = (store.raw || []).slice();
    var archive = (store.archive || []).slice();
    var originTime = typeof store.originTime === "number" && store.originTime > 0 ? store.originTime : now;
    raw.push({ time: now, values: cleanValues(values) });

    while (raw.length && now - raw[0].time > RAW_WINDOW_MS)
        addArchiveSample(archive, raw.shift());

    // Keep a little extra margin for a minute bucket crossing the 24-hour edge.
    var cutoff = now - ARCHIVE_WINDOW_MS - RAW_WINDOW_MS;
    while (archive.length && archive[0].time + MINUTE_MS < cutoff)
        archive.shift();

    return { raw: raw, archive: archive, originTime: originTime };
}

function seriesCount(store) {
    var count = 0;
    (store.raw || []).forEach(function (sample) {
        count = Math.max(count, (sample.values || []).length);
    });
    (store.archive || []).forEach(function (bucket) {
        count = Math.max(count, (bucket.sum || []).length, (bucket.count || []).length);
    });
    return count;
}

function makeBins(points, count) {
    var sums = [], counts = [], mins = [], maxs = [], samples = [];
    for (var b = 0; b <= points; b++) {
        sums[b] = [];
        counts[b] = [];
        mins[b] = [];
        maxs[b] = [];
        samples[b] = 0;
        for (var s = 0; s < count; s++) {
            sums[b][s] = 0;
            counts[b][s] = 0;
            mins[b][s] = null;
            maxs[b][s] = null;
        }
    }
    return { sums: sums, counts: counts, mins: mins, maxs: maxs, samples: samples };
}

function addToBin(bins, index, values, weight, minValues, maxValues) {
    bins.samples[index]++;
    for (var s = 0; s < values.length; s++) {
        var value = values[s];
        if (!valid(value))
            continue;
        bins.sums[index][s] += value * weight;
        bins.counts[index][s] += weight;
        var low = minValues && valid(minValues[s]) ? minValues[s] : value;
        var high = maxValues && valid(maxValues[s]) ? maxValues[s] : value;
        bins.mins[index][s] = bins.mins[index][s] === null ? low : Math.min(bins.mins[index][s], low);
        bins.maxs[index][s] = bins.maxs[index][s] === null ? high : Math.max(bins.maxs[index][s], high);
    }
}

function addMinute(map, timestamp) {
    var minute = Math.floor(timestamp / MINUTE_MS) * MINUTE_MS;
    var key = String(minute);
    if (!map[key])
        map[key] = { time: minute, samples: 0, sum: [], count: [], min: [], max: [] };
    return map[key];
}

// Select a time window and resample it to points + 1 positions. The extra point
// is intentional: the live chart's scroll animation moves it into the right edge.
function selectRange(store, rangeMs, points) {
    store = store || empty();
    points = Math.max(10, Math.floor(points || 60));
    rangeMs = Math.max(1000, Number(rangeMs) || 60000);
    var raw = store.raw || [];
    var archive = store.archive || [];
    var latest = raw.length ? raw[raw.length - 1].time
        : archive.length ? archive[archive.length - 1].time + MINUTE_MS : 0;
    var origin = typeof store.originTime === "number" && store.originTime > 0 ? store.originTime : latest;
    var binWidth = rangeMs / points;
    // Anchor display buckets to the first sample. The chart scrolls only when
    // a time bucket advances, not on every source poll at every zoom level.
    var end = origin + Math.floor(Math.max(0, latest - origin) / binWidth) * binWidth;
    var start = end - rangeMs;
    var count = seriesCount(store);
    var bins = makeBins(points, count);
    var sourceCount = 0;
    var availableStart = 0;

    if (rangeMs <= RAW_WINDOW_MS) {
        for (var r = 0; r < raw.length; r++) {
            var sample = raw[r];
            if (sample.time < start || sample.time > latest)
                continue;
            var index = Math.max(0, Math.min(points, Math.round((sample.time - start) / binWidth)));
            addToBin(bins, index, sample.values, 1, null, null);
            sourceCount++;
            availableStart = availableStart === 0 ? sample.time : Math.min(availableStart, sample.time);
        }
    } else {
        // Combine archived minute aggregates with the still-raw tail. This also
        // handles the minute that straddles the raw/archive boundary.
        var minuteMap = {};
        for (var a = 0; a < archive.length; a++) {
            var archived = archive[a];
            if (archived.time + MINUTE_MS < start || archived.time > latest)
                continue;
            var target = addMinute(minuteMap, archived.time);
            target.samples += archived.samples || 0;
            for (var s = 0; s < (archived.sum || []).length; s++) {
                var n = archived.count[s] || 0;
                if (!n)
                    continue;
                target.sum[s] = (target.sum[s] || 0) + archived.sum[s];
                target.count[s] = (target.count[s] || 0) + n;
                target.min[s] = target.min[s] === undefined ? archived.min[s] : Math.min(target.min[s], archived.min[s]);
                target.max[s] = target.max[s] === undefined ? archived.max[s] : Math.max(target.max[s], archived.max[s]);
            }
        }
        for (r = 0; r < raw.length; r++) {
            sample = raw[r];
            if (sample.time < start || sample.time > latest)
                continue;
            target = addMinute(minuteMap, sample.time);
            target.samples++;
            for (s = 0; s < sample.values.length; s++) {
                var v = sample.values[s];
                if (!valid(v))
                    continue;
                var oldCount = target.count[s] || 0;
                target.sum[s] = (target.sum[s] || 0) + v;
                target.count[s] = oldCount + 1;
                target.min[s] = oldCount ? Math.min(target.min[s], v) : v;
                target.max[s] = oldCount ? Math.max(target.max[s], v) : v;
            }
        }

        var minutes = Object.keys(minuteMap).map(function (key) { return minuteMap[key]; });
        minutes.sort(function (a, b) { return a.time - b.time; });
        for (var m = 0; m < minutes.length; m++) {
            var minuteBucket = minutes[m];
            var minuteTime = minuteBucket.time + MINUTE_MS / 2;
            var bin = Math.max(0, Math.min(points, Math.round((minuteTime - start) / binWidth)));
            var averages = [], lows = [], highs = [];
            for (s = 0; s < count; s++) {
                var c = minuteBucket.count[s] || 0;
                averages[s] = c ? minuteBucket.sum[s] / c : null;
                lows[s] = c ? minuteBucket.min[s] : null;
                highs[s] = c ? minuteBucket.max[s] : null;
            }
            addToBin(bins, bin, averages, 1, lows, highs);
            sourceCount++;
            availableStart = availableStart === 0 ? minuteBucket.time : Math.min(availableStart, minuteBucket.time);
        }
    }

    var values = [], minimums = [], maximums = [], times = [];
    var maxHold = Math.max(2000, binWidth * 2);
    var lastValues = [], lastTimes = [];
    for (var i = 0; i < count; i++) {
        values[i] = [];
        minimums[i] = [];
        maximums[i] = [];
        lastValues[i] = null;
        lastTimes[i] = 0;
    }
    for (var b = 0; b <= points; b++) {
        var pointTime = start + b * binWidth;
        times[b] = b === points ? latest : pointTime;
        for (s = 0; s < count; s++) {
            if (bins.counts[b][s] > 0) {
                var average = bins.sums[b][s] / bins.counts[b][s];
                values[s][b] = average;
                minimums[s][b] = bins.mins[b][s];
                maximums[s][b] = bins.maxs[b][s];
                lastValues[s] = average;
                lastTimes[s] = pointTime;
            } else if (bins.samples[b] === 0 && lastValues[s] !== null && pointTime - lastTimes[s] <= maxHold) {
                // Hold a slow sensor's last reading across an empty display bin,
                // but never bridge a bin that explicitly reported missing data.
                values[s][b] = lastValues[s];
                minimums[s][b] = lastValues[s];
                maximums[s][b] = lastValues[s];
            } else {
                values[s][b] = null;
                minimums[s][b] = null;
                maximums[s][b] = null;
                if (bins.samples[b] > 0) {
                    lastValues[s] = null;
                    lastTimes[s] = pointTime;
                }
            }
        }
    }

    return {
        values: values,
        times: times,
        minimums: minimums,
        maximums: maximums,
        sourceCount: sourceCount,
        startTime: start,
        endTime: end,
        latestSampleTime: latest,
        availableStartTime: availableStart,
        rangeMs: rangeMs
    };
}

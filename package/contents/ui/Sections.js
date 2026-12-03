.pragma library

// The section catalogue. One widget shows any of these, in the order the
// `sections` setting lists them; older installs stored a single index in
// `activeSection`, which parse() still honours when `sections` is empty.

var ALL = [
    { id: "cpu", stock: "CPU", short: "CPU", colorKey: "cpuColor", label: "CPU", titleKey: "cpuTitle", icon: "M9 4v2M15 4v2M9 18v2M15 18v2M4 9h2M4 15h2M18 9h2M18 15h2M7 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM10 10h4v4h-4z" },
    { id: "memory", stock: "Memory", short: "RAM", colorKey: "memColor", label: "Memory", titleKey: "memoryTitle", icon: "M4 7h16v10H4zM8 7v10M12 7v10M16 7v10M6 17v3M18 17v3" },
    { id: "network", stock: "Network", short: "Net", colorKey: "dlColor", label: "Network", titleKey: "networkTitle", icon: "M7 4v16M4 17l3 3 3-3M17 20V4M14 7l3-3 3 3" },
    { id: "ping", stock: "Ping", short: "Ping", colorKey: "pingColor", label: "Ping", titleKey: "pingTitle", icon: "M3 12h4l3-7 4 14 3-7h4" },
    { id: "disk", stock: "Disk I/O", short: "Disk", colorKey: "diskRdColor", label: "Disk I/O", titleKey: "diskTitle", icon: "M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" },
    { id: "gpu", stock: "GPU", short: "GPU", colorKey: "gpuColor", label: "GPU", titleKey: "gpuTitle", icon: "M3 7h18v10H3zM7 17v3M17 17v3M8 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0M15 10h2M15 14h2" },
    { id: "sensors", stock: "Hardware Sensors", short: "Temp", label: "Sensors", titleKey: "hwSensorsTitle", icon: "M10 14.8V5a2 2 0 1 1 4 0v9.8a4 4 0 1 1-4 0zM12 9v7" },
    { id: "power", stock: "Power", short: "Battery", label: "Power", titleKey: "powerTitle", icon: "M5 7h13a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1zM19 10h2v4h-2M12 9l-2 3h4l-2 3" },
    { id: "system", stock: "System Info", short: "Uptime", label: "System", titleKey: "osInfoTitle", icon: "M4 5h16v11H4zM8 20h8M12 16v4" },
    { id: "storage", short: "Space", colorKey: "storageColor", label: "Storage", titleKey: "storageTitle", icon: "M4 14h16v5H4zM4 14l2.5-8h11l2.5 8M7 16.5h3" },
    { id: "processes", short: "Top", colorKey: "processColor", label: "Processes", titleKey: "processesTitle", icon: "M4 6h9M4 12h13M4 18h6M17 5v3M20 9v11M14 15v5" },
    { id: "load", stock: "Load", short: "Load", colorKey: "loadColor", label: "Load & uptime", titleKey: "loadTitle", icon: "M4 19h16M6 16l4-5 3 3 5-7M4 5v14" },
    { id: "fans", stock: "Fans", short: "Fans", colorKey: "fanColor", label: "Fans", titleKey: "fansTitle", icon: "M12 12m-2 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0M12 10c0-4 1-7 4-7 2 0 2 3 0 5l-2 2M14 12c4 0 7 1 7 4 0 2-3 2-5 0l-2-2M12 14c0 4-1 7-4 7-2 0-2-3 0-5l2-2M10 12c-4 0-7-1-7-4 0-2 3-2 5 0l2 2" },
    { id: "services", stock: "Services", short: "Units", colorKey: "serviceColor", label: "Services", titleKey: "servicesTitle", icon: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5" },
    { id: "containers", stock: "Containers", short: "Pods", colorKey: "containerColor", label: "Containers", titleKey: "containersTitle", icon: "M3 9h18v10H3zM3 9l2-4h14l2 4M8 9v10M13 9v10M18 9v10" },
    { id: "custom", stock: "Load Average", short: "Load", colorKey: "customCmdColor", label: "Custom", titleKey: "customCmdTitle", icon: "M5 8l4 4-4 4M11 16h8" }
];

var IDS = ALL.map(function (s) { return s.id; });

// Readings only a panel pill shows (no card section of their own): the
// network window's busiest app, from the host's NetworkService.
var PILL_ONLY = [
    { id: "netapps", short: "Apps", colorKey: "dlColor", label: "Network apps", icon: "M4 6h16v12H4zM4 10h16M8 14h3" }
];
var PILL_IDS = IDS.concat(PILL_ONLY.map(function (s) { return s.id; }));

// Order of the legacy activeSection indices.
var LEGACY = ["ping", "network", "cpu", "memory", "custom", "disk", "gpu", "sensors", "system", "power"];

function parse(value, legacyIndex, known) {
    var ids = known || IDS;
    var out = [];
    var list = Array.isArray(value) ? value : String(value || "").split(",");
    for (var i = 0; i < list.length; i++) {
        var id = String(list[i]).trim();
        if (ids.indexOf(id) !== -1 && out.indexOf(id) === -1)
            out.push(id);
    }
    if (out.length)
        return out;
    return [LEGACY[legacyIndex] || "cpu"];
}

// What a panel pill shows: `panelSections` when set, else the card's first
// section. The pill may show sections the card does not.
function panelIds(cfg) {
    var picked = String(cfg.panelSections || "").trim() ? parse(cfg.panelSections, undefined, PILL_IDS) : [];
    return picked.length ? picked : [parse(cfg.sections, cfg.activeSection)[0]];
}

function info(id) {
    for (var i = 0; i < ALL.length; i++)
        if (ALL[i].id === id)
            return ALL[i];
    for (var k = 0; k < PILL_ONLY.length; k++)
        if (PILL_ONLY[k].id === id)
            return PILL_ONLY[k];
    return ALL[0];
}

// The first two colours of the shown sections, for colour-led materials.
function colors(ids, cfg, fallback) {
    var out = [];
    ids.forEach(function (id) {
        var key = info(id).colorKey;
        var c = key ? String(cfg[key] || "") : "";
        if (c && out.indexOf(c) === -1)
            out.push(c);
    });
    while (out.length < 2)
        out.push(out[0] || fallback);
    return out.slice(0, 2);
}

// The chart colours each section draws with, for the per-section colour grid.
var CHART_COLORS = {
    cpu: [["cpuColor", "Line"]],
    memory: [["memColor", "RAM"], ["swapColor", "Swap"]],
    network: [["dlColor", "Down"], ["ulColor", "Up"]],
    ping: [["pingColor", "Normal"], ["pingWarnColor", "Slow"], ["pingCritColor", "Critical"]],
    disk: [["diskRdColor", "Read"], ["diskWrColor", "Write"]],
    gpu: [["gpuColor", "Line"]],
    power: [["powerColor", "Battery"], ["powerLoadColor", "Load"]],
    storage: [["storageColor", "Bars"]],
    processes: [["processColor", "Bars"]],
    load: [["loadColor", "Line"]],
    fans: [["fanColor", "Bars"]],
    services: [["serviceColor", "Dots"]],
    containers: [["containerColor", "Bars"]],
    custom: [["customCmdColor", "Line"]]
};

// "#rrggbb" or Qt's "#aarrggbb"; anything else counts as unset.
function isColor(value) {
    return /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.test(String(value || ""));
}
// Perceived brightness 0–1 and opacity 0–1 of a hex colour.
function rgba(hex) {
    var h = String(hex).slice(1), a = 1;
    if (h.length === 8) {
        a = parseInt(h.slice(0, 2), 16) / 255;
        h = h.slice(2);
    }
    return { r: parseInt(h.slice(0, 2), 16) / 255, g: parseInt(h.slice(2, 4), 16) / 255, b: parseInt(h.slice(4, 6), 16) / 255, a: a };
}
function luminance(hex) {
    var c = rgba(hex);
    return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

// Per-section text and number colours, `sectionColors` as JSON:
// {"cpu":{"text":"#ffffff","value":"#44ddaa"}}. A missing part inherits.
var COLOR_PARTS = ["text", "value"];
function sectionColors(text) {
    var out = {};
    try {
        var data = JSON.parse(text || "{}");
        if (!data || typeof data !== "object" || Array.isArray(data))
            return out;
        IDS.forEach(function (id) {
            var own = data[id], clean = {};
            if (!own || typeof own !== "object")
                return;
            COLOR_PARTS.forEach(function (part) {
                if (isColor(own[part]))
                    clean[part] = String(own[part]).toLowerCase();
            });
            if (Object.keys(clean).length)
                out[id] = clean;
        });
    } catch (e) {}
    return out;
}
function sectionColor(cfg, id, part) {
    var own = sectionColors(cfg.sectionColors)[id];
    return own && own[part] || "";
}
// `sectionColors` with one part changed; "" goes back to inheriting.
function withSectionColor(text, id, part, value) {
    var map = sectionColors(text);
    var own = Object.assign({}, map[id] || {});
    if (isColor(value))
        own[part] = String(value).toLowerCase();
    else
        delete own[part];
    if (Object.keys(own).length)
        map[id] = own;
    else
        delete map[id];
    return Object.keys(map).length ? JSON.stringify(map) : "";
}

// The solid card's own colour (or the accent when it follows it), or ""
// for the paper default. Older settings gave solid an opaque `bgColor`,
// which still counts.
function solidColor(cfg, accent) {
    if (cfg.solidFollowAccent && isColor(accent))
        return String(accent);
    if (isColor(cfg.solidColor))
        return String(cfg.solidColor);
    var bg = String(cfg.bgColor || "");
    return isColor(bg) && rgba(bg).a >= 1 ? bg : "";
}

// The gradient material's colours, two or three, start to end; the first
// can follow the accent.
function gradientColors(cfg, accent) {
    var out = [cfg.gradientFollowAccent && isColor(accent) ? String(accent) : ownColor(cfg.gradientColor1, "#2b1055"), ownColor(cfg.gradientColor2, "#1c4f7a")];
    if (isColor(cfg.gradientColor3))
        out.push(String(cfg.gradientColor3));
    return out;
}

// Edge lines and rim light: the accent, the user's colour, or white.
function edgeColor(cfg, accent) {
    return cfg.edgeFollowAccent && isColor(accent) ? String(accent) : ownColor(cfg.edgeColor, "#ffffff");
}

// The opaque colour text sits on, for materials that have one: the solid
// card (paper when unset) and the gradient's average; "" otherwise.
function cardBase(cfg, accent) {
    if (cfg.surfaceStyle === "solid")
        return solidColor(cfg, accent) || "#efefe6";
    if (cfg.surfaceStyle !== "gradient")
        return "";
    var list = gradientColors(cfg, accent).map(rgba), mean = { r: 0, g: 0, b: 0 };
    list.forEach(function (c) { mean.r += c.r / list.length; mean.g += c.g / list.length; mean.b += c.b / list.length; });
    var hex = function (v) { return ("0" + Math.round(v * 255).toString(16)).slice(-2); };
    return "#" + hex(mean.r) + hex(mean.g) + hex(mean.b);
}

// Text colour of the card: the user's; on an opaque card (solid, gradient)
// dark ink on a light one and light ink on a dark one; otherwise the theme's.
function textColor(cfg, system, accent) {
    if (!cfg.useSystemTextColor)
        return String(cfg.customTextColor || "#ffffff");
    var base = cardBase(cfg, accent);
    if (!base)
        return String(system);
    return luminance(base) < 0.45 ? "#eef1f5" : "#1e241d";
}
// One section's text colour: its own, else the card's.
function sectionInk(cfg, id, system, accent) {
    return sectionColor(cfg, id, "text") || textColor(cfg, system, accent);
}

// The colours that light the colour-led materials: the atmosphere's own
// when set (the top light can follow the accent, which is also the
// fallback), else the first two section colours; the third is the
// atmosphere's depth, its own or a dark mix of the two lights.
function materialColors(ids, cfg, fallback) {
    var out = colors(ids, cfg, fallback);
    var atmosphere = cfg.surfaceStyle === "atmosphere";
    if (atmosphere && cfg.atmosphereFollowAccent && isColor(fallback))
        out[0] = String(fallback);
    else if (atmosphere && isColor(cfg.atmosphereColor1))
        out[0] = String(cfg.atmosphereColor1);
    if (atmosphere && isColor(cfg.atmosphereColor2))
        out[1] = String(cfg.atmosphereColor2);
    out.push(atmosphere && isColor(cfg.atmosphereColor3) ? String(cfg.atmosphereColor3) : depthColor(out[0], out[1]));
    return out;
}
function depthColor(c1, c2) {
    var a = rgba(c1), b = rgba(c2);
    var hex = function (v) { return ("0" + Math.round(v * 255).toString(16)).slice(-2); };
    return "#" + hex(a.r * 0.2 + b.r * 0.1) + hex(a.g * 0.2 + b.g * 0.1) + hex(a.b * 0.2 + b.b * 0.1);
}

// The glass and liquid tint as a 135° gradient: [[position, {r,g,b,a}], …]
// with every alpha scaled by `strength` (1 = the stock look). `custom`,
// `custom2` (the Custom tint's far end, "" = `custom`), `cover1`, `cover2`
// and `accent` are hex colours.
function glassTint(material, tint, custom, strength, cover1, cover2, custom2, accent) {
    var k = Math.max(0, Number(strength === undefined ? 1 : strength));
    var white = function (a) { return { r: 1, g: 1, b: 1, a: a / 255 }; };
    var tone = function (hex, a) { var c = rgba(hex); return { r: c.r, g: c.g, b: c.b, a: a }; };
    var liquid = material === "liquid", stops;
    if (tint === "frost")
        stops = liquid ? [[0, white(0x2e)], [0.5, white(0x10)], [1, white(0x22)]] : [[0, white(0x42)], [0.55, white(0x24)], [1, white(0x30)]];
    else if (tint === "smoke")
        stops = [[0, { r: 0.07, g: 0.09, b: 0.12, a: 0.64 }], [1, { r: 0.03, g: 0.04, b: 0.07, a: 0.4 }]];
    else if (tint === "cover")
        stops = [[0, tone(cover1, 0.38)], [1, tone(cover2, 0.22)]];
    else if (tint === "custom")
        stops = [[0, tone(custom, 0.4)], [1, tone(isColor(custom2) ? custom2 : custom, 0.22)]];
    else if (tint === "accent")
        stops = [[0, tone(accent || "#3daee9", 0.4)], [1, tone(accent || "#3daee9", 0.22)]];
    else
        stops = liquid ? [[0, white(0x1c)], [0.45, white(0x04)], [1, white(0x12)]] : [[0, white(0x24)], [0.55, white(0x08)], [1, white(0x12)]];
    stops.forEach(function (s) { s[1].a = Math.min(1, s[1].a * k); });
    return stops;
}

// The tint card's fill: its own colour, or, following the accent (Material
// You and the like), that colour tinted towards the accent at its own
// opacity, so a bright accent still leaves a card the text reads on.
var ACCENT_MIX = 0.4;
function tintFill(cfg, accent) {
    var fill = isColor(cfg.bgColor) ? String(cfg.bgColor) : "#800d0f1a";
    if (!cfg.tintFollowAccent || !isColor(accent))
        return fill;
    var f = rgba(fill), c = rgba(accent);
    var hex = function (v) { return ("0" + Math.round(v * 255).toString(16)).slice(-2); };
    var mix = function (a, b) { return hex(a + (b - a) * ACCENT_MIX); };
    return "#" + hex(f.a) + mix(f.r, c.r) + mix(f.g, c.g) + mix(f.b, c.b);
}
// A colour setting, or `fallback` while it is empty.
function ownColor(value, fallback) {
    return isColor(value) ? String(value) : fallback;
}

// The pill's caption: a title the user changed, else a short name. `stock`
// is the default title in main.xml, which counts as unchanged.
function shortTitle(id, cfg) {
    var s = info(id), own = String(cfg[s.titleKey] || "");
    var value = own && own !== s.stock ? own : s.short;
    return own && own !== s.stock && own !== s.label ? own : translated(cfg, value);
}

function title(id, cfg) {
    var s = info(id);
    var own = String(cfg[s.titleKey] || "");
    return own && own !== s.stock && own !== s.label ? own : translated(cfg, own || s.label);
}

// Grid cell of each section: they fill rows left to right, and a spanning
// section takes a whole row. Shared by MonitorView and the website studio.
function placement(ids, columns, spans) {
    var out = [];
    var row = 0, col = 0;
    ids.forEach(function (id) {
        var span = columns > 1 && spans.indexOf(id) !== -1;
        if (span && col > 0) {
            row++;
            col = 0;
        }
        var width = span ? columns : 1;
        out.push({ row: row, column: col, span: width });
        col += width;
        if (col >= columns) {
            row++;
            col = 0;
        }
    });
    return out;
}

// Manual coordinates are in logical pixels from the dashboard's content edge.
function positions(text) {
    var out = {};
    try {
        var data = JSON.parse(text || "{}");
        if (!data || typeof data !== "object" || Array.isArray(data))
            return out;
        IDS.forEach(function (id) {
            var p = data[id];
            if (!p || typeof p !== "object")
                return;
            var clean = {};
            ["x", "y", "width", "height"].forEach(function (key) {
                if (typeof p[key] === "number" && isFinite(p[key]))
                    clean[key] = Math.round(Math.max(({ width: 180, height: 40 })[key] || 0, Math.min(16384, p[key])));
            });
            out[id] = clean;
        });
    } catch (e) {}
    return out;
}

// `sectionPositions` with some of one section's x, y and width changed.
function position(text, id, change) {
    var map = positions(text);
    map[id] = Object.assign({}, map[id] || {}, change);
    return JSON.stringify(positions(JSON.stringify(map)));
}

// Positions to switch to Manual with, for the sections in `geometry` (from
// MonitorView.geometry(): where the grid has each one now): a section's
// saved position where it has one, else its place in the grid.
function seedPositions(text, geometry) {
    var saved = positions(text), out = {};
    Object.keys(geometry).forEach(function (id) {
        out[id] = saved[id] || geometry[id];
    });
    return JSON.stringify(positions(JSON.stringify(out)));
}

// Per-instance translation: never changes Plasma's global locale or stored keys.
var RU = {
    "Presets": "Пресеты",
    "Layout": "Компоновка",
    "Appearance": "Оформление",
    "Sections": "Разделы",
    "Performance": "Производительность",
    "Info": "О проекте",
    "Charts": "Графики",
    "Card": "Карточка",
    "Colours": "Цвета",
    "CPU": "ЦП",
    "GPU": "ГП",
    "Memory": "Память",
    "Network": "Сеть",
    "Ping": "Пинг",
    "Disk": "Диск",
    "Disk I/O": "Дисковый ввод-вывод",
    "Sensors": "Датчики",
    "Hardware sensors": "Датчики оборудования",
    "Hardware Sensors": "Датчики оборудования",
    "Power": "Питание",
    "System": "Система",
    "System info": "Сведения о системе",
    "System Info": "Сведения о системе",
    "Storage": "Накопители",
    "Processes": "Процессы",
    "Load": "Нагрузка",
    "Load & uptime": "Нагрузка и время работы",
    "Load Average": "Средняя нагрузка",
    "Fans": "Вентиляторы",
    "Services": "Службы",
    "Containers": "Контейнеры",
    "Custom": "Пользовательский",
    "Network apps": "Сетевые приложения",
    "Net": "Сеть",
    "Temp": "Темп.",
    "Battery": "Батарея",
    "Uptime": "Время работы",
    "Space": "Место",
    "Top": "Топ",
    "Units": "Службы",
    "Pods": "Поды",
    "Apps": "Приложения",
    "RAM": "ОЗУ",
    "Swap": "Подкачка",
    "Download": "Загрузка",
    "Upload": "Отдача",
    "Read": "Чтение",
    "Write": "Запись",
    "Total": "Всего",
    "CPU total": "ЦП всего",
    "Core": "Ядро",
    "Core ": "Ядро ",
    "Cores": "Ядра",
    "Compute": "Вычисления",
    "Decode": "Декод.",
    "Encode": "Кодир.",
    "VRAM": "VRAM",
    "Temperature": "Температура",
    "Fan speed": "Вентиляторы",
    "Fan ": "Вент. ",
    "No GPU data": "Нет данных ГП",
    "by memory": "по памяти",
    "by CPU": "по ЦП",
    "AVG": "СРЕД.",
    "JITTER": "ДЖИТТЕР",
    "LOSS": "ПОТЕРИ",
    "MIN / MAX": "МИН / МАКС",
    "UPTIME": "ВРЕМЯ РАБОТЫ",
    "PER CPU": "НА ЦП",
    "RUNNING": "АКТИВНЫЕ",
    "TASKS": "ЗАДАЧИ",
    "Latency": "Задержка",
    "latency": "задержка",
    "Charging": "Зарядка",
    "Saver": "Экономия",
    "Balanced": "Баланс",
    "Measured draw": "Потребление",
    "Power draw": "Потребление",
    "CPU pressure": "Нагрузка ЦП (PSI)",
    "Memory pressure": "Нагрузка памяти (PSI)",
    "CPU power": "Питание ЦП",
    "Profile": "Профиль",
    "Status": "Статус",
    "Cycle count": "Циклы зарядки",
    "Battery health": "Состояние батареи",
    "No battery or power sensors": "Нет батареи или датчиков мощности",
    "Language": "Язык",
    "Interface language": "Язык интерфейса",
    "Title": "Заголовок",
    "Looks": "Темы",
    "Card styles": "Стили карточки",
    "What the widget shows": "Разделы виджета",
    "Spacing": "Отступы",
    "Columns": "Столбцы",
    "Section positions": "Положение разделов",
    "Arrangement": "Расположение",
    "Position each section": "Позиция каждого раздела",
    "Placement": "Размещение",
    "Screen": "Экран",
    "Side": "Сторона",
    "X on screen": "X на экране",
    "Y on screen": "Y на экране",
    "Height on screen": "Положение по высоте",
    "Edge margin": "Отступ от края",
    "Width": "Ширина",
    "Height": "Высота",
    "Below windows": "Под окнами",
    "In a panel": "На панели",
    "Sections in the pill": "Разделы в мини-виджете",
    "Pill style": "Стиль мини-виджета",
    "Tray mode": "Режим трея",
    "Turn every": "Переключать каждые",
    "Icons": "Значки",
    "Card on hover": "Карточка при наведении",
    "Always compact": "Всегда компактный",
    "Pill background": "Фон мини-виджета",
    "Plain text": "Обычный текст",
    "Network totals": "Сетевой трафик",
    "Machine": "Компьютер",
    "Remote host": "Удалённый хост",
    "Chart": "График",
    "Style": "Стиль",
    "History": "История",
    "Smooth curves": "Плавные кривые",
    "Line weight": "Толщина линии",
    "Glow": "Свечение",
    "Glow strength": "Интенсивность свечения",
    "Colour by load": "Цвет по нагрузке",
    "Warning from": "Предупреждение от",
    "Critical from": "Критический уровень от",
    "Warning colour": "Цвет предупреждения",
    "Critical colour": "Критический цвет",
    "Labels": "Подписи",
    "Axis labels": "Подписи осей",
    "Stronger grid lines": "Усиленные линии сетки",
    "Legend": "Легенда",
    "Tight auto range": "Точный автомасштаб",
    "Material": "Материал",
    "Card colour": "Цвет карточки",
    "Follow accent colour": "Цвет акцента системы",
    "Glass tint": "Оттенок стекла",
    "Second colour": "Второй цвет",
    "Tint strength": "Насыщенность оттенка",
    "Top light follows accent": "Верхний свет по акценту",
    "Top light": "Верхний свет",
    "Bottom light": "Нижний свет",
    "Depth": "Глубина",
    "Glow size": "Размер свечения",
    "Start from accent": "Начать с акцента",
    "First colour": "Первый цвет",
    "Third colour": "Третий цвет",
    "Direction": "Направление",
    "Line width": "Ширина линии",
    "Frosted": "Матовое стекло",
    "Frost": "Матовость",
    "Wallpaper blur": "Размытие обоев",
    "Compositor glass": "Стекло композитора",
    "Card opacity": "Непрозрачность карточки",
    "Liquid glass": "Жидкое стекло",
    "Refraction": "Преломление",
    "Light follows pointer": "Свет следует за курсором",
    "Light colour": "Цвет света",
    "Depth & finish": "Глубина и отделка",
    "Shadow": "Тень",
    "Shadow colour": "Цвет тени",
    "Glass edge": "Край стекла",
    "Edge follows accent": "Край по акценту",
    "Edge colour": "Цвет края",
    "Film grain": "Зернистость",
    "Corners": "Углы",
    "Corner radius": "Радиус углов",
    "Top left": "Верхний левый",
    "Top right": "Верхний правый",
    "Bottom left": "Нижний левый",
    "Bottom right": "Нижний правый",
    "Palette": "Палитра",
    "Chart colours": "Цвета графиков",
    "Per section": "По разделам",
    "Text, numbers and charts": "Текст, числа и графики",
    "Card text": "Текст карточки",
    "Text colour": "Цвет текста",
    "Font": "Шрифт",
    "Text size": "Размер текста",
    "Chart colour": "Цвет графика",
    "Per-core lines": "Линии по ядрам",
    "Per-core usage": "Загрузка каждого ядра",
    "Core colours": "Цвета ядер",
    "RAM colour": "Цвет ОЗУ",
    "Swap colour": "Цвет подкачки",
    "Interface": "Интерфейс",
    "Wi-Fi name and IP": "Имя Wi-Fi и IP",
    "Download colour": "Цвет загрузки",
    "Upload colour": "Цвет отдачи",
    "GeoIP flags in connections": "Флаги GeoIP в соединениях",
    "Hosts": "Хосты",
    "Every": "Интервал",
    "Timeout": "Тайм-аут",
    "Average, jitter and loss": "Среднее, джиттер и потери",
    "Alerts": "Оповещения",
    "Slow above": "Медленно выше",
    "Loss alert above": "Потери выше",
    "Jitter warning above": "Джиттер выше",
    "Colour by latency": "Цвет по задержке",
    "Pulse the card on alerts": "Пульсация при оповещениях",
    "Slow colour": "Цвет высокой задержки",
    "Read colour": "Цвет чтения",
    "Write colour": "Цвет записи",
    "VRAM and engines": "VRAM и блоки ГП",
    "GPU temperature": "Температура ГП",
    "GPU fan speed": "Скорость вентиляторов ГП",
    "Display": "Отображение",
    "Warm from": "Тёплый от",
    "Hot from": "Горячий от",
    "Total draw": "Общее потребление",
    "Power profile buttons": "Кнопки профилей питания",
    "Where the power goes": "Источники потребления",
    "Pressure": "Давление ресурсов",
    "Battery flow colour": "Цвет потока батареи",
    "Load colour": "Цвет нагрузки",
    "Use a fetch tool": "Использовать утилиту fetch",
    "Fetch command": "Команда fetch",
    "Raw terminal text": "Текст терминала",
    "Distro logo": "Логотип дистрибутива",
    "Fields": "Поля",
    "Mount points": "Точки монтирования",
    "Top processes": "Топ процессов",
    "Sort by": "Сортировать по",
    "Rows": "Строки",
    "Group by name": "Группировать по имени",
    "Watch units": "Отслеживаемые службы",
    "Show": "Показать",
    "Namespace": "Пространство имён",
    "Stopped ones too": "Включая остановленные",
    "Custom sensor": "Пользовательский датчик",
    "Command": "Команда",
    "Unit": "Единица",
    "Chart maximum": "Максимум графика",
    "Rendering": "Отрисовка",
    "Renderer": "Рендерер",
    "Blurred glow": "Размытое свечение",
    "Motion and sampling": "Анимация и опрос",
    "Update every": "Обновлять каждые",
    "Smooth scrolling": "Плавная прокрутка",
    "Frame rate cap": "Лимит кадров",
    "About the project": "О проекте",
    "Choose readings": "Выбрать показания",
    "Sensor readings": "Показания датчиков",
    "Line": "Линия",
    "Filled area": "Область",
    "History bars": "Столбцы истории",
    "Donut": "Кольцо",
    "Pie": "Круговая",
    "Meters": "Шкалы",
    "Numbers only": "Только числа",
    "Monochrome": "Монохромный",
    "Tint": "Оттенок",
    "Glass": "Стекло",
    "Solid": "Сплошной",
    "Atmosphere": "Атмосфера",
    "Gradient": "Градиент",
    "Outline": "Контур",
    "Compact": "Компактно",
    "Normal": "Обычно",
    "Roomy": "Свободно",
    "One": "Один",
    "Two": "Два",
    "Three": "Три",
    "Automatic": "Автоматически",
    "Manual": "Вручную",
    "Left": "Слева",
    "Centre": "По центру",
    "Right": "Справа",
    "Exact": "Точно",
    "Values": "Значения",
    "Sparkline": "Мини-график",
    "Mini bars": "Мини-столбцы",
    "Clear": "Очистить",
    "Smoke": "Дым",
    "Section colours": "Цвета разделов",
    "Accent": "Акцент",
    "None": "Нет",
    "Soft": "Мягкая",
    "Lifted": "Приподнятая",
    "Monospace": "Моноширинный",
    "Power (W)": "Мощность (Вт)",
    "Battery %": "Заряд %",
    "Temp (°C)": "Темп. (°C)",
    "Everything": "Всё",
    "Name": "Имя",
    "GPU shader": "Шейдер ГП",
    "Canvas (classic)": "Canvas (классический)",
    "Defaults": "По умолчанию",
    "Default": "По умолчанию",
    "Search settings…": "Поиск настроек…",
    "Discard": "Отменить",
    "Discard changes not yet applied": "Отменить неприменённые изменения",
    "+ More sections": "+ Ещё разделы",
    "Only switched-on sections are listed; switch more on under Layout": "Показаны включённые разделы; другие доступны в разделе компоновки",
    "No settings match that search.": "Настройки не найдены.",
    "On Plasma": "В Plasma",
    "On Hyprland": "В Hyprland",
    "Arrange sections": "Расположить разделы",
    "Stop arranging": "Завершить размещение",
    "Arrange sections freely": "Свободное размещение разделов",
    "Done": "Готово",
    "WALLPAPER": "ОБОИ",
    "DATA": "ДАННЫЕ",
    "SHOW AS": "ВИД",
    "Shown in panels": "Показывать на панели",
    "Full width": "На всю ширину",
    "Give this section a row of its own": "Выделить отдельную строку",
    "Reset text and number colours": "Сбросить цвета текста и чисел",
    "Start again from the grid": "Вернуть исходную сетку",
    "Place every section where the automatic layout has it": "Расположить разделы по автоматической сетке",
    "Save card style": "Сохранить стиль карточки",
    "Save current": "Сохранить текущую тему",
    "Copy as JSON": "Копировать JSON",
    "Cancel import": "Отменить импорт",
    "Import JSON": "Импорт JSON",
    "Import and save": "Импортировать и сохранить",
    "Follow the automatic choice again": "Вернуться к автоматическому выбору",
    "Automatic choice": "Автоматический выбор",
    "not detected": "не обнаружено",
    "Rename": "Переименовать",
    "Reset order": "Сбросить порядок",
    "All": "Все",
    "No system fields detected yet": "Системные поля пока не найдены",
    "(not currently available)": "(сейчас недоступно)",
    "Check again": "Проверить снова",
    "Get update ↗": "Обновить ↗",
    "View latest release ↗": "Последний релиз ↗",
    "Contributors": "Участники",
    "See all on GitHub ↗": "Все на GitHub ↗",
    "Support the project": "Поддержать проект",
    "View source on GitHub ↗": "Исходный код на GitHub ↗",
    "Report an issue ↗": "Сообщить об ошибке ↗",
    "No sensor data.": "Нет данных датчиков.",
    "end?": "завершить?",
    "max ": "макс. ",
    " connections": " соединений",
    "⧉ window": "⧉ окно",
    " · over SSH": " · через SSH",
    "Show the load percentage of every logical CPU, independently of chart lines.": "Процент загрузки каждого логического процессора независимо от линий графика.",
    "Every thread as a faint chart line. Click a core in the readout grid to hide its line.": "Отдельная линия каждого потока. Нажмите на ядро в сетке показаний, чтобы скрыть его линию.",
    "Temperature of the selected GPU when the driver reports it.": "Температура выбранной видеокарты, если драйвер предоставляет данные.",
    "NVIDIA fan percentage or hardware fan RPM where available.": "Скорость вентилятора NVIDIA в процентах или обороты в минуту, если доступны.",
    "Compute, decode and encode shares where the driver reports them.": "Загрузка блоков вычисления, декодирования и кодирования, если доступна.",
    "Automatic prefers a card that reports its load.": "Автовыбор предпочитает видеокарту, передающую данные о загрузке.",
    "Comma-separated, reused in order for more cores.": "Через запятую; при большем числе ядер цвета повторяются.",
    "Room around and between sections.": "Отступы вокруг разделов и между ними.",
    "Sections fill the columns left to right. Mark a section full width to give it a row of its own.": "Разделы заполняют столбцы слева направо. Полная ширина выделяет разделу отдельную строку.",
    "Switch sections on, drag them into order by the grip, and give each chart section its own size and style. One widget shows them all; a panel pill shows the first, or the ones picked under Layout › In a panel.": "Включайте разделы, перетаскивайте их, задавайте размер и стиль каждого графика. На панели отображается первый или выбранные разделы.",
    "Automatic fills the columns above; Manual places each section where you put it, starting from the grid.": "Автоматический режим заполняет столбцы, ручной позволяет свободно размещать разделы.",
    "Move the whole card on the desktop as usual; this places the sections inside it.": "Перемещайте карточку на рабочем столе как обычно; здесь размещаются разделы внутри неё.",
    "0 sizes the card to its sections.": "0 — размер карточки определяется содержимым.",
    "0 sizes the card to its sections; taller gives charts more room.": "0 — размер по содержимому; большая высота даёт больше места графикам.",
    "None picked: the card's first section.": "Если ничего не выбрано, показывается первый раздел.",
    "One section at a time, turning over on its own; scroll over the pill to step through them.": "Разделы автоматически сменяются; прокрутка по мини-виджету переключает их вручную.",
    "Each section's icon in place of its caption.": "Значок раздела вместо подписи.",
    "Hovering the pill shows the full card; a click keeps it open.": "Наведение показывает карточку, нажатие закрепляет её.",
    "Show the panel pill even on the desktop.": "Показывать мини-виджет даже на рабочем столе.",
    "Use the text colour instead of each metric's colour.": "Использовать общий цвет текста вместо цвета метрики.",
    "Traffic since login, when the panel is tall enough.": "Трафик с момента входа в систему, если хватает высоты панели.",
    "The default for every section. Sections can override it under Layout.": "Стиль по умолчанию; отдельные разделы могут переопределять его в компоновке.",
    "Samples across the chart. More shows a longer span.": "Число отсчётов на графике. Больше — длиннее история.",
    "A soft halo around lines and rings.": "Мягкое свечение вокруг линий и колец.",
    "CPU, RAM and GPU lines turn amber, then red, while the load is high; a dashed line marks the warning level.": "При высокой загрузке линии ЦП, ОЗУ и ГП становятся оранжевыми, затем красными; пунктир отмечает порог предупреждения.",
    "Click an entry in the widget to hide that line; hover to highlight it.": "Нажмите на элемент легенды, чтобы скрыть линию; наведите для подсветки.",
    "Network and disk charts scale closer to their peak.": "Графики сети и диска масштабируются ближе к пиковым значениям.",
    "Scales the text in every section; raise it for small or distant screens.": "Масштаб текста во всех разделах; увеличьте для маленького или удалённого экрана.",
    "Automatic follows the default route, falling back to an active link. The network window (⧉ in the section header) shows every interface in detail.": "Автоматический выбор использует маршрут по умолчанию или активное подключение. Окно сети (⧉) показывает все интерфейсы.",
    "Comma-separated. Click a host in the widget to switch.": "Через запятую. Нажмите на хост в виджете для переключения.",
    "Automatic follows the busiest one.": "Автовыбор отслеживает наиболее загруженный диск.",
    "Bars under each reading, the values alone, or a compact grid without device headers.": "Полосы, только значения или компактная сетка без заголовков устройств.",
    "Also switchable in the widget.": "Можно переключить и в виджете.",
    "Balanced, performance and saver, through power-profiles-daemon.": "Баланс, производительность и экономия через power-profiles-daemon.",
    "CPU package, GPU and platform draw from energy counters and power sensors.": "Потребление ЦП, ГП и платформы по счётчикам энергии и датчикам мощности.",
    "How long tasks waited for CPU and memory (PSI).": "Время ожидания задач доступа к ЦП и памяти (PSI).",
    "Empty tries the known tools in turn.": "Пустое поле — поочерёдная проверка известных утилит.",
    "Render verbatim terminal text instead of formatted key-value card rows.": "Показывать исходный текст терминала вместо форматированных строк.",
    "Built-in readings and fetch-tool fields. Toggle visibility and reorder with the arrows.": "Встроенные показания и поля fetch. Включайте и меняйте порядок стрелками.",
    "Comma-separated, in order. Empty shows every real filesystem of 256 MiB or more.": "Через запятую. Пустое поле показывает все реальные файловые системы от 256 МиБ.",
    "A browser's many helper processes become one row.": "Вспомогательные процессы браузера объединяются в одну строку.",
    "Runs through sh and must print one number.": "Выполняется через sh и должна выводить одно число.",
    "Canvas renderer only: a GPU blur pass instead of a stroked halo.": "Только Canvas: размытие вместо обводки свечения.",
    "How often CPU, memory, network and disk are read.": "Частота опроса ЦП, памяти, сети и диска.",
    "Glide between samples instead of stepping.": "Плавный переход между отсчётами.",
    "Lower saves power; 24–30 already glides.": "Меньше — экономнее; 24–30 кадров уже достаточно для плавности.",
    "Interface language for this widget. Changes are previewed immediately.": "Язык этого виджета. Изменения сразу видны в предпросмотре.",
    "Number colour": "Цвет чисел",
    "Readings": "Показания",
    "Title, labels and axis of this section.": "Заголовок, подписи и оси этого раздела.",
    "The reading and values; crossed out keeps the chart colours.": "Показания и значения; сброс сохраняет цвета графика.",
    "What the Sensors section lists, grouped by device. A new name shows in every section.": "Показания раздела датчиков, сгруппированные по устройствам. Новое имя применяется во всех разделах.",
    "Shown under the CPU chart, e.g. package temperature or measured CPU power. None by default. A new name shows in every section.": "Под графиком ЦП: например, температура или мощность. По умолчанию ничего. Новое имя применяется во всех разделах.",
    "Shown under the GPU chart. GPU power is on by default. A new name shows in every section.": "Под графиком ГП. По умолчанию показывается мощность ГП. Новое имя применяется во всех разделах.",
    "The rows under the Power chart; every measured source by default. A new name shows in every section.": "Строки под графиком питания; по умолчанию все источники. Новое имя применяется во всех разделах.",
    "Colour and opacity of the tint. The last swatch removes the card.": "Цвет и прозрачность оттенка. Последний образец убирает фон карточки.",
    "Tints the glass; picking one switches the tint to Custom.": "Тонирует стекло; выбор цвета включает пользовательский оттенок.",
    "The tint fades into this one towards the bottom right.": "Переход оттенка к этому цвету в нижнем правом углу.",
    "How much colour the glass carries, for every tint. 100% is the stock look; 0% leaves only the blur.": "Насыщенность цвета стекла. 100% — исходный вид, 0% — только размытие.",
    "Text turns light on a dark card while it follows the theme.": "На тёмной карточке текст становится светлым, если используется системная тема.",
    "The glow from the top right corner.": "Свечение из правого верхнего угла.",
    "The glow from the bottom left corner.": "Свечение из левого нижнего угла.",
    "The colour beneath both lights.": "Цвет под обоими источниками света.",
    "How far the lights reach into the card.": "Размер световых областей внутри карточки.",
    "Optional; the gradient runs through all three.": "Необязательно; градиент проходит через три цвета.",
    "0° runs upwards, 90° to the right.": "0° — вверх, 90° — вправо.",
    "No fill, just the line; its colour is the edge colour below.": "Без заливки, только контур; его цвет задаётся ниже.",
    "Blur the tint into a soft glass gradient.": "Размыть оттенок в мягкий стеклянный градиент.",
    "How frosted the glass looks. 0% turns blur off; text and charts stay sharp.": "Степень матовости стекла. 0% отключает размытие; текст и графики остаются чёткими.",
    "Asks Plasma for its translucent background with native blur.": "Использовать полупрозрачный фон Plasma с системным размытием.",
    "Only the card fades; text and charts stay solid.": "Прозрачность меняется только у карточки.",
    "Bends the wallpaper at the edges with a subtle colour fringe.": "Искажает обои по краям с лёгкой цветной каймой.",
    "A soft highlight tracks the mouse.": "Мягкое свечение следует за курсором.",
    "The pointer light and the shine along the rim.": "Цвет света курсора и блика вдоль края.",
    "A coloured shadow reads as a glow on dark wallpapers.": "Цветная тень выглядит как свечение на тёмных обоях.",
    "Hairline border and a line of light along the top.": "Тонкая рамка и светлая линия сверху.",
    "The edge lines and rim light in the Plasma accent colour.": "Линии края и блик в цвете акцента Plasma.",
    "The edge lines and rim light of every material.": "Цвет краёв и бликов для всех материалов.",
    "Stops gradients from banding.": "Устраняет заметные полосы градиента.",
    "Every material but Tint uses one radius for all corners.": "Все материалы, кроме оттенка, используют единый радиус углов.",
    "Recolours every chart at once. Fine-tune any section below or in its own tab.": "Меняет цвет всех графиков. Настройка отдельных разделов доступна ниже или во вкладках.",
    "Every shown section in one place. Click a dot, then a colour; the crossed-out swatch follows the card again.": "Все видимые разделы в одном месте. Выберите точку и цвет; сброс возвращает цвет карточки.",
    "For the whole card; sections can override it above. Crossed out follows the Plasma theme.": "Для всей карточки; отдельные разделы могут переопределять цвет. Сброс возвращает цвет Plasma.",
    "Uses the Plasma accent colour and changes with it, including colour schemes made from the wallpaper (KDE Material You Colors).": "Использует цвет акцента Plasma и автоматически меняется вместе с ним, включая KDE Material You Colors.",
    "Uses a local MaxMind database when one is installed; otherwise flags are guessed from host names.": "Использует локальную базу MaxMind при наличии; иначе флаги определяются по именам хостов.",
    "Warning colour from here, critical from half again as much.": "Цвет предупреждения с этого значения, критический — с превышения на 50%.",
    "Automatic uses a whole-machine meter (platform counter, Corsair PSU, ACPI meter) when there is one, else adds CPU and GPU. Or pick the source that measures your whole system.": "Автовыбор использует общий измеритель системы при наличии, иначе суммирует ЦП и ГП. Можно вручную выбрать общий источник.",
    "fastfetch, neofetch and friends. When installed, displays the tool's parsed output in formatted rows.": "fastfetch, neofetch и аналогичные утилиты. При наличии вывод преобразуется в строки.",
    "Comma-separated; prefix user units with user:. Failed units always show.": "Через запятую; для пользовательских служб укажите user:. Службы с ошибками показываются всегда.",
    "Kubernetes pods (kubectl or k3s) from ~/.kube/config, $KUBECONFIG or a readable /etc/rancher/k3s/k3s.yaml. Empty shows every namespace.": "Поды Kubernetes (kubectl или k3s) из ~/.kube/config, $KUBECONFIG или доступного /etc/rancher/k3s/k3s.yaml. Пустое поле — все пространства имён.",
    "Show another machine: user@host or an alias from ~/.ssh/config. Needs key login (no password prompt); the probes run there over one shared SSH connection. Empty shows this machine.": "Мониторинг другого компьютера: user@host или псевдоним из ~/.ssh/config. Нужен вход по ключу без пароля. Пустое поле — текущий компьютер.",
    "Exact keeps the card where you drag it with Arrange on desktop, at the bottom of this window.": "Точное размещение сохраняет позицию карточки после перетаскивания на рабочем столе.",
    "Pixels from the screen's left edge.": "Пиксели от левого края экрана.",
    "Pixels from the screen's top edge.": "Пиксели от верхнего края экрана.",
    "Distance of the top edge from the top of the screen.": "Расстояние верхнего края карточки от верха экрана.",
    "Off keeps the card above application windows.": "При отключении карточка находится поверх окон приложений.",
    "Glass blurs and bends the desktop wallpaper behind the card. A panel popup has no wallpaper to sample, so only the tint shows there.": "Стекло размывает и преломляет обои позади карточки. Всплывающее окно панели не имеет обоев, поэтому показывает только оттенок.",
    "Placed in a panel, the widget shows a pill; hovering it shows the full card, and a click keeps the card open.": "На панели виджет компактен; наведение показывает всю карточку, нажатие закрепляет её.",
    "Reads lm-sensors (`sensors -j`). If nothing shows, install lm-sensors and run sensors-detect once.": "Читает lm-sensors (`sensors -j`). Если данных нет, установите lm-sensors и один раз запустите sensors-detect.",
    "Battery from /sys/class/power_supply, draw from RAPL energy counters and hwmon power sensors (amdgpu; nvidia-smi when the GPU section uses it), pressure from /proc/pressure. Some distributions make RAPL root-only; then only GPU sensors and the battery show.": "Батарея из /sys/class/power_supply, мощность из RAPL и hwmon (amdgpu, nvidia-smi), давление ресурсов из /proc/pressure. В некоторых дистрибутивах RAPL доступен только root; тогда отображаются ГП и батарея.",
    "The GPU shader draws each new sample once and slides it while scrolling; the canvas renderer is the original Context2D path, kept as a fallback. Software rendering always uses the canvas.": "Шейдер ГП рисует каждый новый отсчёт один раз и сдвигает при прокрутке. Canvas — резервный Context2D; программный рендеринг всегда использует Canvas.",
    "Live": "Реальные",
    "Demo": "Демо",
    "live": "реальные",
    "demo": "демо",
    "Desktop widget": "На рабочем столе",
    "Panel": "Панель",
    "Fit": "Вписать",
    " · card pinned, click the pill to close": " · карточка закреплена, нажмите для закрытия",
    " · hover the pill for the card": " · наведите для открытия карточки",
    "Pine lake": "Сосновое озеро",
    "Afterglow": "Послесвечение",
    "Midnight marina": "Полуночная гавань",
    "Aurora sound": "Северное сияние",
    "Moss & mist": "Мох и туман",
    "Silver tide": "Серебряный прилив",
    "Drag a section in the preview to move it; drag its right edge, bottom edge or corner to resize it. Positions are in pixels from the card's top-left corner and snap to 4 px. An empty H follows the content; a section never gets shorter than it needs.": "Перетащите раздел в предпросмотре для перемещения; потяните край или угол для изменения размера. Позиции в пикселях от верхнего левого угла карточки, шаг 4 px. Пустая H — высота по содержимому.",
    "A card style covers only the card: material, its colours, edges, shadow and corners. Sections, charts and layout stay as they are.": "Стиль меняет только материал, цвет, края, тень и углы карточки. Разделы, графики и компоновка не меняются.",
    "A look covers layout, charts, card and colours. Commands, ping hosts, devices, thresholds and placement stay as they are, so an imported look can never run anything.": "Тема включает компоновку, графики, карточку и цвета. Команды, хосты, устройства, пороги и размещение не импортируются.",
    " chosen": " выбрано",
    " · double-click a name or use the pencil to rename it everywhere it shows": " · дважды нажмите имя или карандаш для переименования",
    "No reading matches “": "Не найдено показаний «",
    "Waiting for sensors. Temperatures and fans need lm-sensors (sensors -j); CPU power needs readable RAPL counters or a CPU power sensor.": "Ожидание датчиков. Для температуры и вентиляторов нужен lm-sensors (sensors -j), для мощности ЦП — доступные RAPL или датчик мощности.",
    " cores ": " ядер ",
    " system fields": " системных полей",
    "On battery": "От батареи",
    " left": " осталось",
    "Charging · full in ": "Зарядка · до полной ",
    "Full · plugged in": "Заряжено · от сети",
    "Full": "Заряжено",
    "Plugged in, not charging": "От сети, без зарядки",
    "Plugged in": "От сети",
    " load": " нагрузка",
    "No sensors chosen.\nPick them in the settings under Sections › Sensors.": "Датчики не выбраны.\nВыберите их в настройках: Разделы → Датчики.",
    "No sensor data.\nRun: sudo sensors-detect\nor install lm-sensors.": "Нет данных датчиков.\nЗапустите sudo sensors-detect\nили установите lm-sensors.",
    "No data": "Нет данных",
    "failed": "ошибка",
    "running": "работает",
    "stopped": "остановлено",
    "idle": "простой",
    "1 min": "1 мин",
    "5 min": "5 мин",
    "15 min": "15 мин",
    "Network — Glassy System Monitor": "Сеть — Glassy System Monitor",
    "Overview": "Обзор",
    "Connections": "Соединения",
    "Listening": "Прослушивание",
    "Interfaces": "Интерфейсы",
    "Threats": "Угрозы",
    "Read-only · Glassy shows what talks to the network and never blocks anything": "Только чтение · Glassy показывает сетевую активность и ничего не блокирует",
    "Search everything…": "Поиск…",
    "🦈 Capture": "🦈 Захват",
    "Export ▾": "Экспорт ▾",
    "▶ Resume": "▶ Продолжить",
    "❚❚ Pause": "❚❚ Пауза",
    "✓ Ended ones": "✓ Завершённые",
    "Ended ones": "Завершённые",
    "Clear filters": "Сбросить фильтры",
    "Paused": "Пауза",
    "Demo data": "Демонстрационные данные",
    "Live · every ": "Обновление каждые ",
    " apps": " приложений",
    " ended this session": " завершено за сеанс",
    " browser tabs matched": " вкладок браузера",
    "🌍 Show countries…": "🌍 Показать страны…",
    "Copy IP  ": "Копировать IP  ",
    "Copy domain  ": "Копировать домен  ",
    "Copy address:port": "Копировать адрес:порт",
    "Whois / owner (bgp.he.net) ↗": "Whois / владелец (bgp.he.net) ↗",
    "Show on a map (ipinfo.io) ↗": "Показать на карте (ipinfo.io) ↗",
    "Latency and route…": "Задержка и маршрут…",
    "Wireshark: this connection ↗": "Wireshark: это соединение ↗",
    "Stop trusting ": "Отменить доверие: ",
    "Trust ": "Доверять: ",
    "this app": "это приложение",
    "Daily limit…": "Дневной лимит…",
    "End ": "Завершить ",
    "End process (unknown PID)": "Завершить процесс (неизвестный PID)",
    "Connections as CSV (": "Соединения в CSV (",
    ", as filtered)": ", с фильтрами)",
    "History as CSV (per day and app)": "История в CSV (по дням и приложениям)",
    "History as JSON (everything)": "История в JSON (вся)",
    "Sends SIGTERM to PID ": "Отправляет SIGTERM процессу PID ",
    ". The program closes and unsaved work in it may be lost. Only your own processes can be ended.": ". Программа закроется, несохранённые данные могут быть потеряны. Завершить можно только собственные процессы.",
    "Cancel": "Отмена",
    "End process": "Завершить процесс",
    "Apps online": "Приложения в сети",
    "Traffic": "Трафик",
    "last ": "за последние ",
    " min": " мин",
    "● Download ": "● Приём ",
    "● Upload ": "● Передача ",
    "Top apps": "Топ приложений",
    "by live traffic": "по текущему трафику",
    "Top domains": "Топ доменов",
    "reverse DNS": "обратный DNS",
    "Top countries": "Топ стран",
    "local GeoIP": "локальная GeoIP",
    "Countries": "Страны",
    "Where your connections go, and who owns the servers, from a database on this machine. Nothing is looked up online.": "Куда направлены соединения и кому принадлежат серверы. Данные из локальной базы, без онлайн-запросов.",
    "Set up countries…": "Настроить страны…",
    "No app matches the filters": "Нет приложений, подходящих под фильтры",
    "No app has a connection open": "Нет приложений с открытыми соединениями",
    "✓ TRUSTED": "✓ ДОВЕРЕННОЕ",
    "NEW": "НОВОЕ",
    "PARTLY VPN": "ЧАСТИЧНО VPN",
    "DIRECT": "НАПРЯМУЮ",
    " processes": " процессов",
    "process hidden (other user)": "процесс скрыт (другой пользователь)",
    " open": " открыто",
    " ended": " завершено",
    " today": " сегодня",
    "UDP / no counters": "UDP / нет счётчиков",
    "App": "Приложение",
    "Domain": "Домен",
    "Port": "Порт",
    "Proto": "Протокол",
    "Dir": "Напр.",
    "State": "Состояние",
    "Country": "Страна",
    "In / out": "Вход / выход",
    "Rate": "Скорость",
    "Via": "Через",
    "Since": "С какого времени",
    "No connection matches the filters": "Нет соединений, подходящих под фильтры",
    "No connections": "Нет соединений",
    "Nothing is listening": "Нет прослушиваемых портов",
    " that matches": " по фильтру",
    " OPEN TO NETWORK": " ОТКРЫТО ДЛЯ СЕТИ",
    "other user": "другой пользователь",
    "FIREWALL ALLOWS": "БРАНДМАУЭР РАЗРЕШАЕТ",
    "FIREWALL BLOCKS": "БРАНДМАУЭР БЛОКИРУЕТ",
    "OPEN · ALL ADDRESSES": "ОТКРЫТО · ВСЕ АДРЕСА",
    "OPEN · ": "ОТКРЫТО · ",
    "THIS MACHINE ONLY": "ТОЛЬКО ЭТОТ ПК",
    "Reading interfaces…": "Чтение интерфейсов…",
    "DEFAULT ROUTE": "МАРШРУТ ПО УМОЛЧАНИЮ",
    "UP": "АКТИВЕН",
    "DOWN": "НЕАКТИВЕН",
    "Other": "Другое",
    "On": "Вкл.",
    "Off": "Выкл.",
    "Always": "Всегда",
    "Never": "Никогда",
    "Neither docker nor podman is installed (or on the PATH of the desktop session).": "Docker и Podman не установлены или отсутствуют в PATH сеанса.",
    "No container matches": "Нет контейнеров, соответствующих поиску",
    "No container is running": "Нет запущенных контейнеров",
    "Host network: its traffic counts as this machine's": "Сеть хоста: трафик учитывается как трафик этого ПК",
    "Traffic appears after the next stats read": "Трафик появится после следующего опроса",
    "OPEN TO NETWORK": "ОТКРЫТО ДЛЯ СЕТИ",
    "Networks": "Сети",
    "bridge interface on this machine": "мостовой интерфейс этого ПК",
    "Earlier (←)": "Ранее (←)",
    "Later (→)": "Позже (→)",
    "Now": "Сейчас",
    "Clear…": "Очистить…",
    "Start a new history": "Начать новую историю",
    "By hour": "По часам",
    "By day": "По дням",
    "By month": "По месяцам",
    " connections · ": " соединений · ",
    " day recorded": " день записан",
    " days recorded": " дней записано",
    "Hours are kept for the last ": "Почасовые данные хранятся за последние ",
    " days; older days keep their totals.": " дней; ранее — только итоги за день.",
    "bytes in + out": "входящие и исходящие байты",
    "Domains": "Домены",
    "tab sites, else reverse DNS": "сайты вкладок или обратный DNS",
    "all traffic, per link": "весь трафик по интерфейсам",
    "Clear the traffic history?": "Очистить историю трафика?",
    "Every recorded day goes, and every history file with it.": "Все записанные дни и файлы истории будут удалены.",
    "Keep the history in memory only?": "Хранить историю только в памяти?",
    "Nothing is saved any more, and what was saved is deleted now. Recording goes on until the widget restarts.": "Сохранение на диск прекратится, существующие файлы будут удалены. Запись продолжится до перезапуска виджета.",
    "Findings": "Результаты проверки",
    " listening sockets · ": " прослушиваемых сокетов · ",
    " programs checked": " программ проверено",
    "Nothing matches the search": "По запросу ничего не найдено",
    "✓ Nothing suspicious right now": "✓ Сейчас ничего подозрительного",
    "ENDED": "ЗАВЕРШЕНО",
    "Blocklists": "Списки блокировки",
    "off": "выкл.",
    "downloading…": "загрузка…",
    " entries · updated ": " записей · обновлено ",
    " ago": " назад",
    "none downloaded yet": "ещё не загружено",
    "Addresses and sites are checked against these lists on this machine. They are downloaded once a day while this is on; nothing about your connections is sent anywhere.": "Адреса и сайты сверяются со списками локально. При включении списки скачиваются раз в день; информация о ваших соединениях никуда не передаётся.",
    "Off: only the checks on this machine run, and Glassy downloads nothing. On, it fetches public lists of botnet servers, malware sites and hijacked networks (under 1 MB, once a day) from abuse.ch, Spamhaus, Emerging Threats and IPsum, and checks against them locally. Turning it off deletes them.": "Выключено: только локальная проверка без загрузок. При включении Glassy скачивает публичные списки вредоносных адресов (до 1 МБ раз в день) с abuse.ch, Spamhaus, Emerging Threats и IPsum и проверяет их локально. При отключении списки удаляются.",
    "Stop using this list": "Не использовать этот список",
    "Use this list": "Использовать этот список",
    " entry": " запись",
    " entries": " записей",
    " · not downloaded yet": " · ещё не загружено",
    "Downloading…": "Загрузка…",
    "Update now": "Обновить сейчас",
    "Into ~/.local/share/glassy-system-monitor/threats": "В ~/.local/share/glassy-system-monitor/threats",
    "Hints, not verdicts: an address on a list can be shared hosting or passed on to someone new, and a program runs from a deleted file after every update until it restarts. Click a finding for whois, Wireshark, trust or ending the process. Trusted apps only show up when they are on a list.": "Это подсказки, а не окончательный диагноз: адрес может быть общим или сменить владельца, а программа после обновления может работать из удалённого файла до перезапуска. Нажмите на результат для whois, Wireshark, изменения доверия или завершения процесса.",
    "Network window settings": "Настройки сетевого окна",
    "A new app goes online": "Новое приложение выходит в сеть",
    "Off by default. The first connection of an app never seen before (trusted apps stay quiet).": "По умолчанию выключено. Первое соединение нового приложения (доверенные приложения не уведомляют).",
    "A port opens to the network": "Порт открывается для сети",
    "Something starts listening on an address other machines can reach.": "Приложение начинает слушать адрес, доступный другим ПК.",
    "A VPN drops": "VPN отключается",
    "An app reaches its daily limit": "Приложение достигает дневного лимита",
    "Set limits from an app's ⋯ menu on the Apps page.": "Лимиты задаются в меню ⋯ на странице приложений.",
    "Something looks dangerous": "Обнаружена потенциальная угроза",
    "A serious finding on the Threats page: a listed address, a mining pool, a program running from a temporary folder.": "Серьёзный результат проверки: адрес из списка, майнинг-пул или программа из временной папки.",
    "Desktop notifications": "Уведомления рабочего стола",
    "Off by default. Through notify-send; off keeps alerts in the window's bell only.": "По умолчанию выключено. Использует notify-send; иначе оповещения только в сетевом окне.",
    "Alerts come while the widget runs, also with this window closed.": "Оповещения приходят при работающем виджете, даже если окно закрыто.",
    "Browser sites": "Сайты браузера",
    "Match connections to open browser tabs": "Сопоставлять соединения с вкладками браузера",
    "Reads open tab addresses from Firefox- and Chromium-family session files: host names and titles only, kept in memory.": "Читает адреса вкладок из файлов сеанса Firefox и Chromium: только имена хостов и заголовки, хранит их в памяти.",
    "Password": "Пароль",
    "The window asks for a password when it opens.": "При открытии окна запрашивается пароль.",
    "No password: the window opens right away.": "Без пароля: окно открывается сразу.",
    " It locks the window only; the history files stay readable by your user account (they are private to it).": " Блокируется только окно; файлы истории остаются доступными вашей учётной записи.",
    "New password": "Новый пароль",
    "Again": "Повторите",
    "Change": "Изменить",
    "Set": "Установить",
    "At least 4 characters, typed twice": "Не менее 4 символов, введите дважды",
    "Remove": "Удалить",
    "Trusted apps": "Доверенные приложения",
    "None. Trust an app from its ⋯ menu: it gets a ✓ and raises no alerts.": "Нет. Добавьте приложение в доверенные через меню ⋯: появится ✓, оповещения отключатся.",
    "Stop trusting": "Отменить доверие",
    "Daily limits": "Дневные лимиты",
    "None. Set one from an app's ⋯ menu. Limits count the app's TCP traffic of the day and need the history (Record not off).": "Нет. Задайте лимит через меню ⋯. Лимиты учитывают дневной TCP-трафик и требуют записи истории.",
    "Remove the limit": "Удалить лимит",
    "Close": "Закрыть",
    "copy": "копировать",
    "Countries and owners": "Страны и владельцы",
    "Glassy looks addresses up in a database on this machine: nothing is sent anywhere. It needs mmdblookup and a country (and optionally an ASN) database in the .mmdb format.": "Glassy ищет адреса в локальной базе, ничего не передавая наружу. Нужны mmdblookup и база стран (опционально ASN) в формате .mmdb.",
    "Country database": "База стран",
    "Owner (ASN) database": "База владельцев (ASN)",
    "Update db-ip Lite": "Обновить db-ip Lite",
    "Download again": "Загрузить повторно",
    "Download db-ip Lite": "Загрузить db-ip Lite",
    "Needs curl or wget.": "Нужен curl или wget.",
    "Daily limit for ": "Дневной лимит: ",
    "Other, in GiB": "Другое, в ГиБ",
    "Round trip now ": "Текущая задержка ",
    " ms · congestion window ": " мс · окно перегрузки ",
    " segments": " сегментов",
    "No round-trip time: UDP, or another user's socket": "Нет данных задержки: UDP или сокет другого пользователя",
    " · via ": " · через ",
    "this session": "текущий сеанс",
    "Tracing…": "Трассировка…",
    "Trace route": "Трассировка маршрута",
    "tracepath (or traceroute / mtr) to the address, up to 20 hops": "tracepath (или traceroute / mtr) до адреса, до 20 переходов",
    "* no reply": "* нет ответа",
    "Learn names from traffic": "Определить имена из трафика",
    "tshark listens on all interfaces for a few seconds to DNS answers and to the server names apps ask for when a TLS or QUIC connection starts. The names go to the Domain column for this session; nothing is saved and no contents are read.": "tshark несколько секунд слушает ответы DNS и имена серверов при установке TLS или QUIC. Имена отображаются в столбце домена до конца сеанса; содержимое не читается, данные не сохраняются.",
    "Listening… ": "Прослушивание… ",
    "Listen": "Прослушать",
    "Open Wireshark ↗": "Открыть Wireshark ↗",
    "All interfaces, no filter": "Все интерфейсы, без фильтра",
    "tshark is not installed. ": "tshark не установлен. ",
    " addresses named · ": " адресов распознано · ",
    " DNS answers · ": " ответов DNS · ",
    " server names · ": " имён серверов · ",
    " new for live connections": " новых для активных соединений",
    "Nothing heard: no new connections started while listening. Open a page or an app and listen again.": "Ничего не найдено: новых соединений не было. Откройте страницу или приложение и повторите.",
    "Settings…": "Настройки…",
    "Nothing yet. New apps, ports opened to the network, a dropped VPN and reached limits show up here and as desktop notifications.": "Пока пусто. Новые приложения, открытые порты, отключения VPN и достигнутые лимиты появятся здесь и в уведомлениях.",
    "The network window is locked": "Сетевое окно заблокировано",
    "Unlock": "Разблокировать",
    "CPU heatmap": "Тепловая карта ЦП",
    "Show a compact colour-coded tile for every logical CPU.": "Компактные цветные ячейки загрузки каждого логического процессора.",
    "GPU power and limit": "Мощность и лимит ГП",
    "Show measured power and the current enforced power limit.": "Текущая мощность и действующий лимит мощности.",
    "Monitor all GPUs": "Мониторинг всех видеокарт",
    "Keep the selected GPU as the main chart and show independent readings for other cards.": "Основной график выбранной карты и независимые показания остальных.",
    "GPU memory clock": "Частота видеопамяти",
    "Show the reported memory clock in MHz, not the effective transfer rate.": "Частота памяти в МГц, сообщаемая драйвером, не эффективная скорость передачи.",
    "GPU Hot Spot and VRAM temperatures": "Температуры Hot Spot и VRAM",
    "Show additional temperature sensors only when explicitly reported.": "Дополнительные температуры только при наличии соответствующих датчиков.",
    "GPU temperature history": "История температуры ГП",
    "Show a bounded temperature chart for each displayed GPU.": "График истории температуры каждой отображаемой карты.",
    "GPU temperature warnings": "Предупреждения о перегреве ГП",
    "Highlight temperatures above the configured thresholds in the widget.": "Выделять температуры выше заданных порогов в виджете.",
    "GPU warning temperature": "Порог предупреждения ГП",
    "Warning threshold for the reported GPU core temperature.": "Порог предупреждения для температуры ядра ГП.",
    "GPU critical temperature": "Критическая температура ГП",
    "Critical threshold for the reported GPU core temperature.": "Критический порог температуры ядра ГП.",
    "GPU PCIe link": "Линии PCIe",
    "Show current PCIe generation and lane width, where available.": "Текущее поколение и ширина канала PCIe, если доступны.",
    "Power / limit": "Мощность / лимит",
    "Memory clock": "Частота VRAM",
    "Hot Spot": "Hot Spot",
    "VRAM temperature": "Температура VRAM",
    "Temperature history": "История температуры",
    "GPU temperature warning": "Высокая температура ГП",
    "GPU temperature critical": "Критическая температура ГП",
    "Other GPUs": "Другие видеокарты",
    "GPU core temperature": "Температура ГП",
    "Peak": "Пик",
    "GPU load": "Загрузка ГП",
    "Logical CPU heatmap": "Карта загрузки потоков",
    "No other GPUs detected": "Других видеокарт не обнаружено",
    "GPU desktop notifications": "Системные уведомления о перегреве ГП",
    "Notify on warning and critical temperature transitions using notify-send; no notifications from the preview.": "Уведомления при переходе через пороги через notify-send. Предпросмотр не отправляет уведомления.",
    "GPU temperature line": "Линия температуры ГП",
    "Overlay core temperature on the GPU load line or area chart.": "Накладывать температуру ядра на график загрузки ГП (линия или область).",
    "VRAM temperature line": "Линия температуры VRAM",
    "Overlay memory temperature when the driver reports a sensor; unavailable samples leave gaps.": "Накладывать температуру видеопамяти при наличии датчика; отсутствующие отсчёты оставляют разрывы.",
    "GPU temperature line colour": "Цвет линии температуры ГП",
    "VRAM temperature line colour": "Цвет линии температуры VRAM",
    "Temperature chart maximum": "Максимум температурной шкалы",
    "Upper bound in degrees Celsius, independent of the 0–100% load scale.": "Верхняя граница в градусах Цельсия, независимо от шкалы нагрузки 0–100%.",
    "GPU performance state": "Режим производительности GPU",
    "Show NVIDIA performance state (P-state).": "Показывать режим производительности NVIDIA (P-state).",
    "GPU clock limit reasons": "Причины ограничения частоты GPU",
    "Show reported NVIDIA clock limit reasons; idle is not a thermal fault.": "Показывать причины ограничения частоты NVIDIA; простой не является перегревом.",
    "GPU memory controller usage": "Загрузка контроллера памяти GPU",
    "Show NVIDIA memory controller utilization, not allocated VRAM.": "Показывать загрузку контроллера памяти NVIDIA, а не объём занятой VRAM.",
    "Free VRAM and usage": "Свободная VRAM и заполнение",
    "Show available reported VRAM and percentage of total used.": "Показывать доступную VRAM и процент заполнения.",
    "GPU compute processes": "Вычислительные процессы GPU",
    "Show NVIDIA compute processes and allocated VRAM per device, up to eight rows.": "Показывать вычислительные процессы NVIDIA и занятую VRAM по устройствам, до восьми строк.",
    "Performance state": "Режим производительности",
    "Clock limit reasons": "Ограничения частоты",
    "Memory controller": "Контроллер памяти",
    "Free VRAM": "Свободная VRAM",
    "Compute processes": "Вычислительные процессы",
    "No compute processes": "Нет вычислительных процессов",
    "No active clock limits": "Нет активных ограничений",
    "Idle": "Простой",
    "Applications clocks": "Заданные частоты приложений",
    "Software power cap": "Лимит мощности",
    "Hardware slowdown": "Аппаратное ограничение",
    "Sync boost": "Синхронизация частот",
    "Software thermal slowdown": "Температурное ограничение (ПО)",
    "Hardware thermal slowdown": "Температурное ограничение (аппаратное)",
    "Hardware power brake": "Аппаратное ограничение питания",
    "Display clocks": "Частоты дисплея",
    "More processes": "Другие процессы",
    "GPU session temperature statistics": "Статистика температуры GPU",
    "Show min, mean and max of available temperature samples in this monitoring session.": "Минимум, среднее и максимум доступных отсчётов температуры за текущий сеанс.",
    "GPU power history": "История мощности GPU",
    "Show a separate power chart in watts and power statistics.": "Отдельный график в ваттах и статистика мощности.",
    "GPU power history colour": "Цвет графика мощности GPU",
    "Session temperature min / avg / max": "Температура мин / сред / макс",
    "Session power min / avg / max": "Мощность мин / сред / макс",
    "Power history": "История мощности",
    "System journal": "Системный журнал",
    "System journal collection": "Сбор системного журнала",
    "Local systemd journal snapshots every ten minutes, retained for thirty minutes. Enable and disable apply immediately for this user, independently of Apply or Cancel.": "Локальные снимки журнала systemd каждые 10 минут, хранение 30 минут. Включение и выключение применяются сразу для текущего пользователя, независимо от кнопок «Применить» и «Отмена».",
    "Show journal folder button": "Показывать кнопку папки журналов",
    "Add a button below the widget sections to open the local journal folder. Does not enable collection.": "Добавить кнопку открытия локальной папки журналов под разделами виджета. Не включает сбор.",
    "Open journal folder": "Открыть папку журналов",
    "Enable journal collection": "Включить сбор",
    "Disable journal collection": "Выключить сбор",
    "Collection enabled": "Сбор включён",
    "Collection disabled": "Сбор выключен",
    "Collector inactive — enable again": "Служба не активна — включите снова",
    "Checking service status…": "Проверка состояния службы…",
    "Journal service unavailable": "Служба журнала недоступна",
    "Journal operation failed — retry": "Ошибка операции с журналом — повторите",
    "Working…": "Выполняется…",
    "Refresh status": "Обновить состояние",
    "Files expire after 30 minutes even when collection is disabled.": "Файлы удаляются через 30 минут даже после отключения сбора.",
    "Legacy collector active": "Сбор включён (старая версия)",
    "Local machine only": "Только локальный компьютер",
    "CPU and RAM use warning and critical colours. GPU blends smoothly from green to red between the warning and critical thresholds.": "ЦП и ОЗУ используют цвета предупреждения и критической нагрузки. График ГП плавно меняет цвет с зелёного на красный между этими порогами.",
    "Starts the GPU colour transition; CPU and RAM use this as their warning threshold.": "С этого значения начинается переход цвета графика ГП; для ЦП и ОЗУ это порог предупреждения.",
    "The GPU reaches red at this level; CPU and RAM use their critical colour.": "На этом уровне график ГП становится красным; для ЦП и ОЗУ это критический порог.",
    "Show version in widget": "Показывать версию в виджете",
    "Display the installed version in the bottom-right corner of the widget. Click it to copy the version.": "Показывать установленную версию в правом нижнем углу виджета. Нажмите на неё, чтобы скопировать."
};
function translated(cfg, text) {
    if (cfg && cfg.interfaceLanguage === "ru" && Object.prototype.hasOwnProperty.call(RU, text))
        return RU[text];
    return text;
}

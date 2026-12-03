#!/usr/bin/env python3
"""Generate Plasma cfg_* declarations and the matching Studio key list.

Keep the configuration host deterministic: draft/default values are available
as soon as configStudio.qml is constructed, without enumerating QObject keys
at runtime.
"""
import pathlib
import re
import sys

root = pathlib.Path(__file__).resolve().parent.parent
xml = (root / "package/contents/config/main.xml").read_text()
page = root / "package/contents/ui/configStudio.qml"
qml = page.read_text()

types = {"String": "string", "Bool": "bool", "Int": "int", "Double": "real", "StringList": "var"}
entries = re.findall(r'<entry\s+name="([^"]+)"\s+type="([^"]+)"', xml)
names = [name for name, _ in entries]
if len(names) != len(set(names)):
    sys.exit("main.xml contains duplicate entry names")

lines = []
for name, kind in entries:
    for suffix in ("", "Default"):
        lines.append(f"    property {types.get(kind, 'var')} cfg_{name}{suffix}")
lines.extend(["", "    readonly property var configKeys: ["])
lines.extend(f'        "{name}"{"," if i < len(names) - 1 else ""}' for i, name in enumerate(names))
lines.append("    ]")
block = "\n".join(lines) + "\n"

declaration = re.compile(r"^    property \w+ cfg_\w+\n", re.MULTILINE)
matches = list(declaration.finditer(qml))
if not matches:
    sys.exit("configStudio.qml: no cfg_ block found")
start = matches[0].start()
end = qml.find("    readonly property var draft:", start)
if end < 0:
    sys.exit("configStudio.qml: could not find the draft properties after cfg_ declarations")
updated = qml[:start] + block + "\n" + qml[end:]

if "--check" in sys.argv:
    if updated != qml:
        sys.exit("configStudio.qml is out of date: run make config")
else:
    page.write_text(updated)

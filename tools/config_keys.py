#!/usr/bin/env python3
"""Regenerate the cfg_* property list in configStudio.qml from main.xml.

Plasma only hands a settings page the keys it declares as cfg_ properties.
Replace all old declarations, including separated/stale blocks, so the page
cannot acquire duplicate QML property names.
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
block = "\n".join(lines) + "\n"

declaration = re.compile(r"^    property \w+ cfg_\w+\n", re.MULTILINE)
matches = list(declaration.finditer(qml))
if not matches:
    sys.exit("configStudio.qml: no cfg_ block found")

# Keep imports and root properties before the first cfg_ declaration.
start = matches[0].start()
updated = qml[:start] + block + declaration.sub("", qml[start:])

if "--check" in sys.argv:
    if updated != qml:
        sys.exit("configStudio.qml is out of date or contains duplicate cfg_ declarations: run make config")
else:
    page.write_text(updated)

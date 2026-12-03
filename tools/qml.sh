#!/usr/bin/env bash
# Run a QML file or test with one consistent Qt 6 toolchain. Prefer Qt 6's
# own bin directory over generic PATH entries, which can point to Qt 5.
set -eu

tool="${QT_TOOL:-qml}"
qt_bin=""
qt_qml=""
qt_plugins=""
qt_version=""
if command -v qtpaths6 >/dev/null 2>&1; then
    qt_bin="$(qtpaths6 --query QT_INSTALL_BINS 2>/dev/null || true)"
    qt_qml="$(qtpaths6 --query QT_INSTALL_QML 2>/dev/null || true)"
    qt_plugins="$(qtpaths6 --query QT_INSTALL_PLUGINS 2>/dev/null || true)"
    qt_version="$(qtpaths6 --query QT_VERSION 2>/dev/null || true)"
fi

qml_bin=""
for candidate in "${qt_bin:+$qt_bin/$tool}" "/usr/lib/qt6/bin/$tool"; do
    if [ -n "$candidate" ] && [ -x "$candidate" ]; then
        qml_bin="$candidate"
        break
    fi
done
if [ -z "$qml_bin" ]; then
    qml_bin="$(command -v "$tool" || true)"
fi
if [ -z "$qml_bin" ]; then
    echo "Qt 6 tool '$tool' not found. Install qt6-declarative or enter the Nix dev shell." >&2
    exit 127
fi

resolved_bin="$(readlink -f "$qml_bin")"
if [ -z "$qt_qml" ] || [ -z "$qt_plugins" ]; then
    case "$resolved_bin" in
        /usr/lib/qt6/bin/*)
            qt_qml="/usr/lib/qt6/qml"
            qt_plugins="/usr/lib/qt6/plugins"
            qt_version="${qt_version:-6}"
            ;;
        *)
            qt_prefix="$(dirname "$(dirname "$resolved_bin")")"
            qt_version="${qt_version:-${qt_prefix##*-}}"
            qt_qml="$qt_prefix/lib/qt-6/qml"
            qt_plugins="$qt_prefix/lib/qt-6/plugins"
            ;;
    esac
fi

plugins=""
IFS=: read -r -a entries <<< "${QT_PLUGIN_PATH:-}:${QT_ADDITIONAL_PACKAGES_PREFIX_PATH:-}"
for entry in "${entries[@]}"; do
    [ -n "$entry" ] || continue
    dir="${entry%/lib/qt-6/plugins}/lib/qt-6/plugins"
    dir="${dir/-dev\/lib\/\/lib}"
    case "${entry%%/lib/*}" in
        *-"$qt_version" | *-"$qt_version"-dev) [ -d "$dir" ] && plugins="$plugins:$dir" ;;
    esac
done
for pkg in /nix/store/*-qtsvg-"$qt_version"; do
    [ -d "$pkg/lib/qt-6/plugins" ] && plugins="$plugins:$pkg/lib/qt-6/plugins" && break
done

if [ -n "$plugins" ]; then
    plugins="${plugins#:}:$qt_plugins"
else
    plugins="$qt_plugins"
fi

exec env -u QML2_IMPORT_PATH -u NIXPKGS_QT6_QML_IMPORT_PATH \
    QT_PLUGIN_PATH="$plugins" \
    QML_IMPORT_PATH="$qt_qml${NIXPKGS_QML_SEARCH_PATHS:+:$NIXPKGS_QML_SEARCH_PATHS}" \
    QT_FORCE_STDERR_LOGGING=1 QT_QPA_PLATFORMTHEME=generic \
    "$qml_bin" "$@"

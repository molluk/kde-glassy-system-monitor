#!/bin/sh
# Compatibility entrypoint for repository users.
set -eu
src=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec sh "$src/../package/contents/scripts/journal_service.sh" "$@"

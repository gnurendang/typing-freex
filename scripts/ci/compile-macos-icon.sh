#!/usr/bin/env bash
# Typing FreeX — Offline Typing Test Engine
# Copyright (C) 2026 Typing FreeX Contributors
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published by
# the Free Software Foundation, either version 3 of the License, or
# (at your option) any later version.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.
#
# UNIX single-responsibility compiler for Apple Icon Composer `.icon` -> `Assets.car`.
# Emits a Tauri config overlay path on stdout if Xcode 26+ actool compiles Assets.car;
# emits nothing (exit 0) when running on older Xcode so Tauri falls back cleanly to icon.icns.
#
# Usage:
#   scripts/ci/compile-macos-icon.sh <output_overlay_json>

set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <output_overlay_json>" >&2
  exit 1
fi

OVERLAY_JSON="$1"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
ICON_BUNDLE="${ROOT_DIR}/src-tauri/resources/TypingFreeX.icon"
RES_DIR="${ROOT_DIR}/src-tauri/resources"
ASSETS_CAR="${RES_DIR}/Assets.car"

if [[ "$(uname -s)" != "Darwin" ]] || ! command -v actool >/dev/null 2>&1; then
  exit 0
fi

if [[ ! -d "$ICON_BUNDLE" ]]; then
  echo "WARNING: Liquid Glass bundle not found at ${ICON_BUNDLE}; using icon.icns fallback." >&2
  exit 0
fi

rm -f "$ASSETS_CAR" "$OVERLAY_JSON"

if actool "$ICON_BUNDLE" \
  --compile "$RES_DIR" \
  --output-format human-readable-text \
  --output-partial-info-plist "${RES_DIR}/assetcatalog_generated_info.plist" \
  --app-icon TypingFreeX \
  --include-all-app-icons \
  --enable-on-demand-resources NO \
  --target-device mac \
  --minimum-deployment-target 11.0 \
  --platform macosx >/dev/null 2>&1 && [[ -f "$ASSETS_CAR" ]]; then
  cat > "$OVERLAY_JSON" <<'EOF'
{
  "bundle": {
    "macOS": {
      "infoPlist": "Info.plist",
      "files": {
        "Resources/Assets.car": "resources/Assets.car"
      }
    }
  }
}
EOF
  printf '%s\n' "$OVERLAY_JSON"
else
  rm -f "$ASSETS_CAR" "${RES_DIR}/assetcatalog_generated_info.plist"
  echo "INFO: Current Xcode actool does not support .icon Liquid Glass compilation; using icon.icns fallback." >&2
fi

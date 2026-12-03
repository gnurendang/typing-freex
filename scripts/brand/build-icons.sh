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
# Deterministic UNIX pipeline for generating all cross-OS app icons & web favicons
# from canonical SVG sources (`assets/brand/icon-master.svg` + `icon-small.svg`).
#
# Usage:
#   scripts/brand/build-icons.sh

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

MASTER_SVG="assets/brand/icon-master.svg"
SMALL_SVG="assets/brand/icon-small.svg"
ICONS_DIR="src-tauri/icons"
STATIC_DIR="static"

if [[ ! -f "$MASTER_SVG" || ! -f "$SMALL_SVG" ]]; then
  echo "ERROR: Missing canonical SVG sources in assets/brand/." >&2
  exit 1
fi

TMP_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT

mkdir -p "$ICONS_DIR" "$STATIC_DIR" "${TMP_DIR}/tauri" "${TMP_DIR}/master" "${TMP_DIR}/small"

# Stage 1: Generate base Tauri icon set (icon.icns + StoreLogo/Appx) from 1024px master SVG
pnpm tauri icon "$MASTER_SVG" -o "${TMP_DIR}/tauri" >/dev/null
cp "${TMP_DIR}/tauri/icon.icns" "${ICONS_DIR}/icon.icns"
cp "${TMP_DIR}/tauri/StoreLogo.png" "${ICONS_DIR}/StoreLogo.png"
cp "${TMP_DIR}/tauri"/Square*.png "${ICONS_DIR}/"
rm -rf "${ICONS_DIR}/android" "${ICONS_DIR}/ios"

# Stage 2: Render crisp optical-size small PNGs (16, 24, 32) from icon-small.svg
# and high-resolution freedesktop/AppImage/Flatpak/Web PNGs from icon-master.svg
if command -v rsvg-convert >/dev/null 2>&1; then
  rsvg-convert -w 16 -h 16 "$SMALL_SVG" -o "${ICONS_DIR}/16x16.png"
  rsvg-convert -w 24 -h 24 "$SMALL_SVG" -o "${TMP_DIR}/small/24x24.png"
  rsvg-convert -w 32 -h 32 "$SMALL_SVG" -o "${ICONS_DIR}/32x32.png"

  rsvg-convert -w 48 -h 48 "$MASTER_SVG" -o "${ICONS_DIR}/48x48.png"
  rsvg-convert -w 64 -h 64 "$MASTER_SVG" -o "${ICONS_DIR}/64x64.png"
  rsvg-convert -w 128 -h 128 "$MASTER_SVG" -o "${ICONS_DIR}/128x128.png"
  rsvg-convert -w 256 -h 256 "$MASTER_SVG" -o "${ICONS_DIR}/128x128@2x.png"
  rsvg-convert -w 512 -h 512 "$MASTER_SVG" -o "${ICONS_DIR}/icon.png"
  rsvg-convert -w 180 -h 180 "$MASTER_SVG" -o "${STATIC_DIR}/apple-touch-icon.png"
else
  pnpm tauri icon "$SMALL_SVG" -p 16 -p 24 -p 32 -o "${TMP_DIR}/small" >/dev/null
  pnpm tauri icon "$MASTER_SVG" -p 48 -p 64 -p 128 -p 180 -p 256 -p 512 -o "${TMP_DIR}/master" >/dev/null

  cp "${TMP_DIR}/small/16x16.png" "${ICONS_DIR}/16x16.png"
  cp "${TMP_DIR}/small/32x32.png" "${ICONS_DIR}/32x32.png"
  cp "${TMP_DIR}/master/48x48.png" "${ICONS_DIR}/48x48.png"
  cp "${TMP_DIR}/master/64x64.png" "${ICONS_DIR}/64x64.png"
  cp "${TMP_DIR}/master/128x128.png" "${ICONS_DIR}/128x128.png"
  cp "${TMP_DIR}/master/256x256.png" "${ICONS_DIR}/128x128@2x.png"
  cp "${TMP_DIR}/master/512x512.png" "${ICONS_DIR}/icon.png"
  cp "${TMP_DIR}/master/180x180.png" "${STATIC_DIR}/apple-touch-icon.png"
fi

# Stage 3: Pack multi-layer Windows ICO (32px first + 16, 24, 48, 64, 256) with optical-size small layers
node scripts/brand/pack-ico.mjs \
  "${ICONS_DIR}/icon.ico" \
  "${ICONS_DIR}/32x32.png" \
  "${ICONS_DIR}/16x16.png" \
  "${TMP_DIR}/small/24x24.png" \
  "${ICONS_DIR}/48x48.png" \
  "${ICONS_DIR}/64x64.png" \
  "${ICONS_DIR}/128x128@2x.png"

# Stage 4: Sync scalable vector icons & web favicons
cp "$MASTER_SVG" "${ICONS_DIR}/icon.svg"
cp "$SMALL_SVG" "${STATIC_DIR}/favicon.svg"
cp "${ICONS_DIR}/32x32.png" "${STATIC_DIR}/favicon-32x32.png"
rm -f "${STATIC_DIR}/vite.svg"

echo "OK: Generated cross-OS icons and favicons from ${MASTER_SVG} & ${SMALL_SVG}."

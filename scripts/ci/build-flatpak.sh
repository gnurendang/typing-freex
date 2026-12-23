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
# Isolated Flatpak packager (UNIX single-responsibility module).
# Stages pre-built release binary + icons into flatpak/, invokes flatpak-builder,
# exports a single-file bundle, and cleans up temporary staging artifacts.
#
# Usage:
#   scripts/ci/build-flatpak.sh <version> <binary_path> <output_dir> [arch]

set -euo pipefail

if [[ $# -lt 3 || $# -gt 4 ]]; then
  echo "Usage: $0 <version> <binary_path> <output_dir> [arch]" >&2
  exit 1
fi

VERSION="${1#v}"
BINARY_PATH="$2"
OUTPUT_DIR="$3"
ARCH="${4:-x86_64}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
FLATPAK_DIR="${ROOT_DIR}/flatpak"

if [[ ! -f "$BINARY_PATH" ]]; then
  echo "ERROR: Release binary not found: ${BINARY_PATH}" >&2
  exit 1
fi

bash "${SCRIPT_DIR}/verify-flatpak-preflight.sh" --all \
  --flatpak-dir "$FLATPAK_DIR" \
  --icons-dir "${ROOT_DIR}/src-tauri/icons" \
  --package-json "${ROOT_DIR}/package.json"

mkdir -p "$OUTPUT_DIR"
ABS_OUTPUT_DIR="$(cd "$OUTPUT_DIR" && pwd)"
OUT_BUNDLE="${ABS_OUTPUT_DIR}/TypingFreeX-${VERSION}-gnu-linux-${ARCH}.flatpak"

ICON_PAIRS=(
  "32x32.png:icon-32.png"
  "48x48.png:icon-48.png"
  "64x64.png:icon-64.png"
  "128x128.png:icon-128.png"
  "128x128@2x.png:icon-256.png"
  "icon.png:icon-512.png"
  "icon.svg:icon.svg"
)

cleanup() {
  rm -rf \
    "${FLATPAK_DIR}/typing_freex" \
    "${FLATPAK_DIR}/repo" \
    "${FLATPAK_DIR}/build-dir" \
    "${FLATPAK_DIR}/.flatpak-builder"
  local pair staged
  for pair in "${ICON_PAIRS[@]}"; do
    staged="${pair#*:}"
    rm -f "${FLATPAK_DIR}/${staged}"
  done
}
trap cleanup EXIT

cp "$BINARY_PATH" "${FLATPAK_DIR}/typing_freex"
chmod +x "${FLATPAK_DIR}/typing_freex"
for pair in "${ICON_PAIRS[@]}"; do
  src="${pair%%:*}"
  staged="${pair#*:}"
  cp "${ROOT_DIR}/src-tauri/icons/${src}" "${FLATPAK_DIR}/${staged}"
done

(
  cd "$FLATPAK_DIR"
  flatpak-builder --user --force-clean --disable-rofiles-fuse --repo=repo build-dir com.typing_freex.app.yml
  flatpak build-bundle \
    --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo \
    repo "$OUT_BUNDLE" com.typing_freex.app
)

bash "${SCRIPT_DIR}/verify-package.sh" gnu-linux-flatpak "$OUT_BUNDLE"
echo "Built Flatpak bundle: ${OUT_BUNDLE}"

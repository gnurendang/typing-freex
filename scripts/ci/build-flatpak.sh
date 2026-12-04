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

if ! command -v flatpak-builder >/dev/null 2>&1 || ! command -v flatpak >/dev/null 2>&1; then
  echo "ERROR: flatpak and flatpak-builder must be installed." >&2
  exit 1
fi

mkdir -p "$OUTPUT_DIR"
ABS_OUTPUT_DIR="$(cd "$OUTPUT_DIR" && pwd)"
OUT_BUNDLE="${ABS_OUTPUT_DIR}/TypingFreeX-${VERSION}-gnu-linux-${ARCH}.flatpak"

cleanup() {
  rm -rf \
    "${FLATPAK_DIR}/typing_freex" \
    "${FLATPAK_DIR}/icon-32.png" \
    "${FLATPAK_DIR}/icon-48.png" \
    "${FLATPAK_DIR}/icon-64.png" \
    "${FLATPAK_DIR}/icon-128.png" \
    "${FLATPAK_DIR}/icon-256.png" \
    "${FLATPAK_DIR}/icon-512.png" \
    "${FLATPAK_DIR}/icon.svg" \
    "${FLATPAK_DIR}/repo" \
    "${FLATPAK_DIR}/build-dir" \
    "${FLATPAK_DIR}/.flatpak-builder"
}
trap cleanup EXIT

cp "$BINARY_PATH" "${FLATPAK_DIR}/typing_freex"
chmod +x "${FLATPAK_DIR}/typing_freex"
cp "${ROOT_DIR}/src-tauri/icons/32x32.png" "${FLATPAK_DIR}/icon-32.png"
cp "${ROOT_DIR}/src-tauri/icons/48x48.png" "${FLATPAK_DIR}/icon-48.png"
cp "${ROOT_DIR}/src-tauri/icons/64x64.png" "${FLATPAK_DIR}/icon-64.png"
cp "${ROOT_DIR}/src-tauri/icons/128x128.png" "${FLATPAK_DIR}/icon-128.png"
cp "${ROOT_DIR}/src-tauri/icons/128x128@2x.png" "${FLATPAK_DIR}/icon-256.png"
cp "${ROOT_DIR}/src-tauri/icons/icon.png" "${FLATPAK_DIR}/icon-512.png"
cp "${ROOT_DIR}/src-tauri/icons/icon.svg" "${FLATPAK_DIR}/icon.svg"

(
  cd "$FLATPAK_DIR"
  if command -v appstreamcli >/dev/null 2>&1; then
    appstreamcli validate --no-net com.typing_freex.app.metainfo.xml || true
  fi
  flatpak-builder --user --force-clean --disable-rofiles-fuse --repo=repo build-dir com.typing_freex.app.yml
  flatpak build-bundle \
    --runtime-repo=https://dl.flathub.org/repo/flathub.flatpakrepo \
    repo "$OUT_BUNDLE" com.typing_freex.app
)

bash "${SCRIPT_DIR}/verify-package.sh" gnu-linux-flatpak "$OUT_BUNDLE"
echo "Built Flatpak bundle: ${OUT_BUNDLE}"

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
# Shared macOS per-architecture Tauri v2 DMG builder (arm64 & x86_64).
# Collects native .dmg bundle, generates SBOM-rust.txt, and writes BUILD_META.
#
# Usage:
#   scripts/ci/build-macos.sh <target_triple> <arch> <output_dir>

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <target_triple> <arch> <output_dir>"
  exit 0
fi

if [[ $# -ne 3 ]]; then
  echo "Usage: $0 <target_triple> <arch> <output_dir>" >&2
  exit 1
fi

TARGET_TRIPLE="$1"
ARCH="$2"
OUTPUT_DIR="$3"

case "$TARGET_TRIPLE" in
  aarch64-apple-darwin|x86_64-apple-darwin)
    ;;
  *)
    echo "ERROR: Unsupported macOS target triple '${TARGET_TRIPLE}'." >&2
    exit 1
    ;;
esac

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

LIQUID_GLASS_OVERLAY="${ROOT_DIR}/src-tauri/tauri.conf.macos-liquid-glass.json"
cleanup_macos_icon() {
  rm -f \
    "$LIQUID_GLASS_OVERLAY" \
    "${ROOT_DIR}/src-tauri/resources/Assets.car" \
    "${ROOT_DIR}/src-tauri/resources/assetcatalog_generated_info.plist"
}
trap cleanup_macos_icon EXIT

if [[ "$(uname -s)" == "Darwin" ]]; then
  export MACOSX_DEPLOYMENT_TARGET="${MACOSX_DEPLOYMENT_TARGET:-11.0}"
  if command -v xcrun >/dev/null 2>&1; then
    SDKROOT_VAL="$(xcrun --sdk macosx --show-sdk-path 2>/dev/null || true)"
    if [[ -n "$SDKROOT_VAL" ]]; then
      export SDKROOT="$SDKROOT_VAL"
    fi
  fi
fi

cleanup_dangling_dmgs() {
  if [[ "${CI:-}" == "true" && "$(uname -s)" == "Darwin" ]]; then
    sudo -n mdutil -a -i off >/dev/null 2>&1 || true
    while IFS= read -r vol_dev; do
      [[ -n "$vol_dev" ]] && hdiutil detach "$vol_dev" -force >/dev/null 2>&1 || true
    done < <(hdiutil info 2>/dev/null | awk '/\/Volumes\// {print $1}' || true)
  fi
}

cleanup_dangling_dmgs

rm -rf "$OUTPUT_DIR"
mkdir -p "$OUTPUT_DIR"

COMPILED_OVERLAY="$(bash scripts/ci/compile-macos-icon.sh "$LIQUID_GLASS_OVERLAY" || true)"
TAURI_CONFIG_ARGS=()
if [[ -n "$COMPILED_OVERLAY" && -f "$COMPILED_OVERLAY" ]]; then
  TAURI_CONFIG_ARGS+=(--config "$COMPILED_OVERLAY")
fi
if [[ "${CI_PREBUILT_DIST:-}" == "1" && -f "${ROOT_DIR}/dist/index.html" ]]; then
  TAURI_CONFIG_ARGS+=(--config '{"build":{"beforeBuildCommand":""}}')
fi

run_macos_tauri_build() {
  cleanup_dangling_dmgs
  pnpm tauri build --target "$TARGET_TRIPLE" --bundles dmg "${TAURI_CONFIG_ARGS[@]}" -- --locked
}

DMG_ATTEMPT=1
while true; do
  if run_macos_tauri_build; then
    break
  else
    STATUS=$?
  fi
  if [[ "$DMG_ATTEMPT" -ge 2 ]]; then
    exit "$STATUS"
  fi
  echo "WARN: macOS DMG build failed on attempt ${DMG_ATTEMPT}; detaching stale volumes and retrying in 5s..." >&2
  cleanup_dangling_dmgs
  sleep 5
  DMG_ATTEMPT=$((DMG_ATTEMPT + 1))
done

mkdir -p "$OUTPUT_DIR"

DMG_DIR="src-tauri/target/${TARGET_TRIPLE}/release/bundle/dmg"
if [[ -d "$DMG_DIR" ]]; then
  find "$DMG_DIR" -type f -name "*.dmg" -exec cp -p {} "${OUTPUT_DIR}/" \;
fi

DMG_OUT="$(find "$OUTPUT_DIR" -maxdepth 1 -type f -name "*.dmg" | head -n 1 || true)"
if [[ -z "$DMG_OUT" ]]; then
  echo "ERROR: Expected macOS .dmg artifact was not produced in ${OUTPUT_DIR}." >&2
  exit 1
fi

bash "${SCRIPT_DIR}/verify-package.sh" macos "$DMG_OUT" "$ARCH"
bash "${SCRIPT_DIR}/collect-build-meta.sh" "macos-${ARCH}" "$OUTPUT_DIR"

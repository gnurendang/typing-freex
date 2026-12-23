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
# Shared GNU/Linux Tauri v2 release packager (UNIX single-responsibility module).
# Builds specified bundles (e.g. appimage,deb), collects artifacts, generates
# SBOM-rust.txt, and writes BUILD_META-gnu-linux.env.
#
# Usage:
#   scripts/ci/build-gnu-linux.sh <bundles> <output_dir>

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <bundles> <output_dir>"
  exit 0
fi

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <bundles> <output_dir>" >&2
  exit 1
fi

BUNDLES="$1"
OUTPUT_DIR="$2"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

export NO_STRIP="${NO_STRIP:-1}"
export APPIMAGE_EXTRACT_AND_RUN="${APPIMAGE_EXTRACT_AND_RUN:-1}"

if [[ "${CI_PREBUILT_DIST:-}" != "1" || ! -f "${ROOT_DIR}/dist/index.html" ]]; then
  pnpm build
fi

SIGN_ENABLED=false
TAURI_BUILD_CONFIG='{"build":{"beforeBuildCommand":""}}'
if [[ -n "${TAURI_SIGNING_PRIVATE_KEY:-}" ]]; then
  SIGN_ENABLED=true
else
  echo "Notice: TAURI_SIGNING_PRIVATE_KEY is unset; building unsigned GNU/Linux bundles without .sig artifacts."
  TAURI_BUILD_CONFIG='{"build":{"beforeBuildCommand":""},"bundle":{"createUpdaterArtifacts":false}}'
fi

bash "${SCRIPT_DIR}/retry.sh" --attempts 3 --delay 5 -- \
  pnpm tauri build --bundles "$BUNDLES" --config "$TAURI_BUILD_CONFIG" -- --locked

mkdir -p "$OUTPUT_DIR"

if [[ -d src-tauri/target/release/bundle/appimage ]]; then
  while IFS= read -r -d '' appimage_file; do
    cp -p "$appimage_file" "${OUTPUT_DIR}/"
  done < <(find src-tauri/target/release/bundle/appimage -type f -name "*.AppImage" -print0)
fi

if [[ -d src-tauri/target/release/bundle/deb ]]; then
  find src-tauri/target/release/bundle/deb -type f \( -name "*.deb" -o -name "*.deb.sig" \) -exec cp -p {} "${OUTPUT_DIR}/" \;
fi

if [[ "$BUNDLES" == *"appimage"* ]]; then
  APPIMAGE_OUT="$(find "$OUTPUT_DIR" -maxdepth 1 -type f -name "*.AppImage" | head -n 1 || true)"
  if [[ -z "$APPIMAGE_OUT" ]]; then
    echo "ERROR: Expected .AppImage artifact was not produced in ${OUTPUT_DIR}." >&2
    exit 1
  fi
  # Always sanitize & repack BEFORE signing so the final Minisign signature matches exact bytes.
  rm -f "${OUTPUT_DIR}/"*.AppImage.sig
  bash "${SCRIPT_DIR}/sanitize-appimage.sh" "$APPIMAGE_OUT"
  bash "${SCRIPT_DIR}/verify-package.sh" gnu-linux-appimage "$APPIMAGE_OUT"
  if [[ "$SIGN_ENABLED" == "true" ]]; then
    SIGN_VERSION="${RELEASE_VERSION:-$(node -p "require('./package.json').version")}"
    pnpm tauri signer sign --app-version "$SIGN_VERSION" "$APPIMAGE_OUT"
  fi
fi

if [[ "$BUNDLES" == *"deb"* ]]; then
  DEB_OUT="$(find "$OUTPUT_DIR" -maxdepth 1 -type f -name "*.deb" | head -n 1 || true)"
  if [[ -z "$DEB_OUT" ]]; then
    echo "ERROR: Expected .deb artifact was not produced in ${OUTPUT_DIR}." >&2
    exit 1
  fi
  bash "${SCRIPT_DIR}/verify-package.sh" gnu-linux-deb "$DEB_OUT"
fi

# Fail fast in Stage 2: validate Base64 Minisign signatures produced for GNU/Linux bundles.
if [[ "$SIGN_ENABLED" == "true" ]]; then
  SIGN_VERSION="${RELEASE_VERSION:-$(node -p "require('./package.json').version")}"
  mapfile -t LINUX_SIGS < <(find "$OUTPUT_DIR" -maxdepth 1 -type f \( -name '*.AppImage.sig' -o -name '*.deb.sig' \) | sort)
  if [[ "${#LINUX_SIGS[@]}" -eq 0 ]]; then
    echo "ERROR: TAURI_SIGNING_PRIVATE_KEY is set, but no GNU/Linux .sig files were produced." >&2
    exit 1
  fi
  node "${SCRIPT_DIR}/verify-updater-sig.mjs" "$SIGN_VERSION" "${LINUX_SIGS[@]}"
fi

bash "${SCRIPT_DIR}/collect-build-meta.sh" gnu-linux "$OUTPUT_DIR"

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
# Shared Windows x86_64 Tauri v2 installer builder:
# 1) Lightweight NSIS LZMA + MSI (embedBootstrapper, reuses Windows 10/11 WebView2 offline)
# 2) Optional full standalone NSIS offline installer (WINDOWS_INCLUDE_OFFLINE=1, default 1)
# Collects installers, generates SBOM-rust.txt, and writes BUILD_META-windows.env.
#
# Usage:
#   scripts/ci/build-windows.sh <output_dir>

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <output_dir>"
  exit 0
fi

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <output_dir>" >&2
  exit 1
fi

OUTPUT_DIR="$1"
WINDOWS_INCLUDE_OFFLINE="${WINDOWS_INCLUDE_OFFLINE:-1}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

if [[ "${CI_PREBUILT_DIST:-}" != "1" || ! -f "${ROOT_DIR}/dist/index.html" ]]; then
  pnpm build
fi

mkdir -p "$OUTPUT_DIR"

# Pass 1: Standard lightweight Windows installers (embedBootstrapper, signed for updater when key is set)
WIN_PASS1_CONFIG='{"build":{"beforeBuildCommand":""}}'
if [[ -z "${TAURI_SIGNING_PRIVATE_KEY:-}" ]]; then
  echo "Notice: TAURI_SIGNING_PRIVATE_KEY is unset; building unsigned Windows lightweight installers."
  WIN_PASS1_CONFIG='{"build":{"beforeBuildCommand":""},"bundle":{"createUpdaterArtifacts":false}}'
fi

bash "${SCRIPT_DIR}/retry.sh" --attempts 3 --delay 5 -- \
  pnpm tauri build --bundles nsis,msi --config "$WIN_PASS1_CONFIG" -- --locked

if [[ -d src-tauri/target/release/bundle/nsis ]]; then
  find src-tauri/target/release/bundle/nsis -type f \( -name "*-setup.exe" -o -name "*-setup.exe.sig" \) -exec cp -p {} "${OUTPUT_DIR}/" \;
fi

if [[ -d src-tauri/target/release/bundle/msi ]]; then
  find src-tauri/target/release/bundle/msi -type f \( -name "*.msi" -o -name "*.msi.sig" \) -exec cp -p {} "${OUTPUT_DIR}/" \;
fi

# Fail fast in Stage 2: validate Pass 1 Base64 Minisign signatures before spending time on Pass 2.
if [[ -n "${TAURI_SIGNING_PRIVATE_KEY:-}" ]]; then
  SIGN_VERSION="${RELEASE_VERSION:-$(node -p "require('./package.json').version")}"
  mapfile -t WIN_SIGS < <(find "$OUTPUT_DIR" -maxdepth 1 -type f \( -name '*-setup.exe.sig' -o -name '*.msi.sig' \) ! -name '*-offline-setup.exe.sig' | sort)
  if [[ "${#WIN_SIGS[@]}" -eq 0 ]]; then
    echo "ERROR: TAURI_SIGNING_PRIVATE_KEY is set, but Pass 1 produced no Windows .sig files." >&2
    exit 1
  fi
  node "${SCRIPT_DIR}/verify-updater-sig.mjs" "$SIGN_VERSION" "${WIN_SIGS[@]}"
fi

# Pass 2: Standalone zero-internet offline NSIS installer (bundles full WebView2 offlineInstaller).
# MUST set createUpdaterArtifacts=false so the ~295 MB offline bundle is never signed or used for updates.
if [[ "$WINDOWS_INCLUDE_OFFLINE" == "1" ]]; then
  rm -f src-tauri/target/release/bundle/nsis/*-setup.exe src-tauri/target/release/bundle/nsis/*-setup.exe.sig 2>/dev/null || true
  bash "${SCRIPT_DIR}/retry.sh" --attempts 3 --delay 5 -- \
    pnpm tauri build --bundles nsis --config '{"build":{"beforeBuildCommand":""},"bundle":{"createUpdaterArtifacts":false,"windows":{"webviewInstallMode":{"type":"offlineInstaller"}}}}' -- --locked
  OFFLINE_EXE="$(find src-tauri/target/release/bundle/nsis -type f -name '*-setup.exe' | head -n 1 || true)"
  if [[ -z "$OFFLINE_EXE" ]]; then
    echo "ERROR: Expected standalone offline NSIS installer was not produced." >&2
    exit 1
  fi
  cp -p "$OFFLINE_EXE" "${OUTPUT_DIR}/TypingFreeX-offline-setup.exe"
  rm -f "${OUTPUT_DIR}/"*-offline-setup.exe.sig
fi

bash "${SCRIPT_DIR}/verify-package.sh" windows "$OUTPUT_DIR"
bash "${SCRIPT_DIR}/collect-build-meta.sh" windows "$OUTPUT_DIR"

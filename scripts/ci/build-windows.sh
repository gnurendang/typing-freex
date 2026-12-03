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
# Shared Windows x86_64 Tauri v2 offline installer builder (NSIS LZMA + MSI).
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

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

pnpm tauri build --bundles nsis,msi -- --locked

mkdir -p "$OUTPUT_DIR"

if [[ -d src-tauri/target/release/bundle/nsis ]]; then
  find src-tauri/target/release/bundle/nsis -type f -name "*-setup.exe" -exec cp -p {} "${OUTPUT_DIR}/" \;
fi

if [[ -d src-tauri/target/release/bundle/msi ]]; then
  find src-tauri/target/release/bundle/msi -type f -name "*.msi" -exec cp -p {} "${OUTPUT_DIR}/" \;
fi

if ! find "$OUTPUT_DIR" -maxdepth 1 -type f -name "*-setup.exe" | grep -q .; then
  echo "ERROR: Expected NSIS *-setup.exe artifact was not produced in ${OUTPUT_DIR}." >&2
  exit 1
fi

if ! find "$OUTPUT_DIR" -maxdepth 1 -type f -name "*.msi" | grep -q .; then
  echo "ERROR: Expected Windows .msi artifact was not produced in ${OUTPUT_DIR}." >&2
  exit 1
fi

bash "${SCRIPT_DIR}/collect-build-meta.sh" windows "$OUTPUT_DIR"

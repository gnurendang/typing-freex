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
# Shared Rust SBOM and reproducible build metadata collector (UNIX pipe module).
# Writes SBOM-rust.txt and BUILD_META-<target_label>.env into <output_dir>.
#
# Usage:
#   scripts/ci/collect-build-meta.sh <target_label> <output_dir>

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <target_label> <output_dir>"
  exit 0
fi

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <target_label> <output_dir>" >&2
  exit 1
fi

TARGET_LABEL="$1"
OUTPUT_DIR="$2"

if [[ ! "$TARGET_LABEL" =~ ^[A-Za-z0-9._-]+$ ]]; then
  echo "ERROR: Invalid target label '${TARGET_LABEL}'." >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

mkdir -p "$OUTPUT_DIR"

cargo tree --manifest-path src-tauri/Cargo.toml --locked --prefix none > "${OUTPUT_DIR}/SBOM-rust.txt"

{
  echo "SOURCE_DATE_EPOCH=${SOURCE_DATE_EPOCH:-unknown}"
  echo "RUSTC_VERSION=$(rustc --version)"
  echo "NODE_VERSION=$(node --version)"
  echo "PNPM_VERSION=$(pnpm --version)"
} > "${OUTPUT_DIR}/BUILD_META-${TARGET_LABEL}.env"

if [[ -n "${GITHUB_STEP_SUMMARY:-}" ]]; then
  {
    echo "### Build Artifact Sizes (${TARGET_LABEL})"
    echo "| Artifact | Bytes |"
    echo "| :--- | ---: |"
    while IFS= read -r -d '' f; do
      sz="$(wc -c < "$f" | tr -d '[:space:]')"
      echo "| \`$(basename "$f")\` | ${sz} |"
    done < <(find "$OUTPUT_DIR" -maxdepth 1 -type f \( -name '*.exe' -o -name '*.msi' -o -name '*.AppImage' -o -name '*.deb' -o -name '*.flatpak' -o -name '*.dmg' \) -print0 | sort -z)
  } >> "$GITHUB_STEP_SUMMARY"
fi

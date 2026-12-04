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
# Idempotent Windows Tauri v2 installer dependency verifier & provisioner.
# Ensures NSIS (makensis) is present on GitHub Actions `windows-2025` runners
# (where NSIS is no longer preinstalled) and verifies WiX/MSVC toolchain paths.
#
# Usage:
#   scripts/ci/install-windows-deps.sh

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0"
  exit 0
fi

if [[ $# -ne 0 ]]; then
  echo "Usage: $0" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

find_makensis_dir() {
  if command -v makensis >/dev/null 2>&1; then
    dirname "$(command -v makensis)"
    return 0
  fi

  local candidate
  for candidate in \
    "/c/Program Files (x86)/NSIS" \
    "/c/Program Files/NSIS" \
    "${PROGRAMFILES:-}/NSIS" \
    "${PROGRAMFILES_X86:-}/NSIS"; do
    if [[ -n "$candidate" && -x "${candidate}/makensis.exe" ]]; then
      echo "$candidate"
      return 0
    fi
  done

  return 1
}

export_github_path_win() {
  local unix_dir="$1"
  local win_dir="$unix_dir"
  if command -v cygpath >/dev/null 2>&1; then
    win_dir="$(cygpath -w "$unix_dir")"
  fi
  if [[ -n "${GITHUB_PATH:-}" ]]; then
    echo "$win_dir" >> "$GITHUB_PATH"
  fi
  export PATH="${unix_dir}:${PATH}"
}

if NSIS_DIR="$(find_makensis_dir)"; then
  export_github_path_win "$NSIS_DIR"
  echo "OK: NSIS (makensis) already available at ${NSIS_DIR}."
else
  if ! command -v choco >/dev/null 2>&1; then
    echo "ERROR: NSIS (makensis) is missing and Chocolatey (choco) is unavailable." >&2
    exit 1
  fi
  echo "Installing NSIS via Chocolatey for Windows installer bundling..."
  bash "${SCRIPT_DIR}/retry.sh" --attempts 4 --delay 5 -- \
    choco install nsis -y --no-progress
  if ! NSIS_DIR="$(find_makensis_dir)"; then
    echo "ERROR: NSIS installation completed but makensis.exe was not found." >&2
    exit 1
  fi
  export_github_path_win "$NSIS_DIR"
  echo "OK: Installed NSIS (makensis) at ${NSIS_DIR}."
fi

if command -v candle.exe >/dev/null 2>&1 && command -v light.exe >/dev/null 2>&1; then
  echo "OK: WiX Toolset (candle.exe, light.exe) available on PATH."
elif [[ -n "${WIX:-}" && -d "${WIX}/bin" ]]; then
  export_github_path_win "${WIX}/bin"
  echo "OK: WiX Toolset exported from WIX=${WIX}."
else
  echo "INFO: WiX not pre-exported on PATH; Tauri bundler will use cached/bundled WixTools if required."
fi

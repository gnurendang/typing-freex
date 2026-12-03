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
# Single Source of Truth AGPL-3.0-only license header auditor/injector.
# Wraps google/addlicense (with canonical ignore list) + scripts/license-svelte.mjs.
#
# Usage:
#   scripts/ci/check-license.sh --check
#   scripts/ci/check-license.sh --add

set -euo pipefail

MODE="${1:---check}"
if [[ "$MODE" != "--check" && "$MODE" != "--add" ]]; then
  echo "Usage: $0 <--check | --add>" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

resolve_addlicense() {
  if command -v addlicense >/dev/null 2>&1; then
    command -v addlicense
    return 0
  fi
  if command -v go >/dev/null 2>&1; then
    local gopath_bin
    gopath_bin="$(go env GOPATH)/bin/addlicense"
    if [[ -x "$gopath_bin" ]]; then
      printf '%s\n' "$gopath_bin"
      return 0
    fi
  fi
  return 1
}

ADDLICENSE_BIN="$(resolve_addlicense || true)"
if [[ -z "$ADDLICENSE_BIN" ]]; then
  echo "ERROR: 'addlicense' not found in PATH or GOPATH/bin. Install via: go install github.com/google/addlicense@v1.2.0" >&2
  exit 1
fi

ADDLICENSE_ARGS=(
  -f license-header.txt
  -ignore "**/node_modules/**"
  -ignore "**/dist/**"
  -ignore "**/target/**"
  -ignore "**/.svelte-kit/**"
  -ignore "**/build/**"
  -ignore "**/coverage/**"
  -ignore "**/raw-artifacts/**"
  -ignore "**/release-assets/**"
  -ignore "**/incoming-artifacts/**"
  -ignore "**/*.json"
  -ignore "**/*.jsonc"
  -ignore "**/*.json5"
  -ignore "**/*.md"
  -ignore "**/*.txt"
  -ignore "**/*.lock"
  -ignore "**/*.lockb"
  -ignore "**/pnpm-lock.yaml"
  -ignore "**/*.png"
  -ignore "**/*.ico"
  -ignore "**/*.icns"
  -ignore "**/*.svg"
  -ignore "**/*.car"
  -ignore "**/*.webp"
  -ignore "**/*.woff"
  -ignore "**/*.woff2"
  -ignore "**/*.ttf"
  -ignore "**/*.otf"
  -ignore "**/*.wav"
  -ignore ".git/**"
  -ignore ".codegraph/**"
  -ignore ".agents/**"
  -ignore ".agent/**"
  -ignore "content-packs/**"
  -ignore "docs/**"
  -ignore "flatpak/*.xml"
  -ignore "flatpak/*.desktop"
  -ignore "src-tauri/linux/*.desktop"
  -ignore "src-tauri/Info.plist"
  -ignore "src-tauri/resources/**"
  -ignore ".node-version"
  -ignore ".gitignore"
  -ignore ".gitattributes"
  -ignore ".editorconfig"
  -ignore ".prettierrc"
  -ignore ".prettierignore"
  -ignore ".eslintrc*"
  -ignore "rust-toolchain.toml"
  -ignore ".containerignore"
  -ignore ".devcontainer/**"
  -ignore "Containerfile"
)

if [[ "$MODE" == "--check" ]]; then
  "$ADDLICENSE_BIN" -check "${ADDLICENSE_ARGS[@]}" .
  node scripts/license-svelte.mjs --check
else
  "$ADDLICENSE_BIN" "${ADDLICENSE_ARGS[@]}" .
  node scripts/license-svelte.mjs --add
fi

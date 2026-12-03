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
# Validates single-source-of-truth manifest version parity across package.json,
# tauri.conf.json, and Cargo.toml, optionally checks an expected release version,
# and exports RELEASE_VERSION to GITHUB_ENV when requested.
#
# Usage:
#   scripts/ci/verify-release-version.sh [--expected <version>] [--github-env]

set -euo pipefail

EXPECTED_VER=""
WRITE_GH_ENV=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --expected)
      EXPECTED_VER="${2:-}"
      shift 2
      ;;
    --github-env)
      WRITE_GH_ENV=true
      shift
      ;;
    -h|--help)
      echo "Usage: $0 [--expected <version>] [--github-env]"
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument '$1'." >&2
      exit 1
      ;;
  esac
done

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/../.." && pwd)"
cd "$ROOT_DIR"

bash scripts/sync-version.sh --check
PKG_VER="$(bash scripts/sync-version.sh --print)"

if [[ -n "$EXPECTED_VER" && "$PKG_VER" != "${EXPECTED_VER#v}" ]]; then
  echo "ERROR: Version mismatch: expected '${EXPECTED_VER#v}', found '${PKG_VER}'." >&2
  exit 1
fi

if [[ "$WRITE_GH_ENV" == "true" && -n "${GITHUB_ENV:-}" ]]; then
  echo "RELEASE_VERSION=${PKG_VER}" >> "$GITHUB_ENV"
fi

echo "Verified release version: ${PKG_VER}"

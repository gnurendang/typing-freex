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
# Resolves deterministic release version, canonical tag (vX.Y.Z), checkout ref,
# and commit SHA from package.json (Single Source of Truth) + optional override.
#
# Usage:
#   scripts/ci/resolve-release.sh [--tag <vX.Y.Z>] [--github-output] [--github-env]

set -euo pipefail

INPUT_TAG=""
WRITE_GH_OUTPUT=false
WRITE_GH_ENV=false

while [[ $# -gt 0 ]]; do
  case "$1" in
    --tag)
      INPUT_TAG="${2:-}"
      shift 2
      ;;
    --github-output)
      WRITE_GH_OUTPUT=true
      shift
      ;;
    --github-env)
      WRITE_GH_ENV=true
      shift
      ;;
    -h|--help)
      echo "Usage: $0 [--tag <vX.Y.Z>] [--github-output] [--github-env]"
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
EXPECTED_TAG="v${PKG_VER}"

if [[ -n "$INPUT_TAG" ]]; then
  if [[ ! "$INPUT_TAG" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "ERROR: Invalid tag '${INPUT_TAG}'. Expected SemVer tag like v0.1.0." >&2
    exit 1
  fi
  if [[ "$INPUT_TAG" != "$EXPECTED_TAG" ]]; then
    echo "ERROR: Tag '${INPUT_TAG}' does not match package.json version '${PKG_VER}' (expected '${EXPECTED_TAG}')." >&2
    exit 1
  fi
  RESOLVED_TAG="$INPUT_TAG"
  CHECKOUT_REF="$INPUT_TAG"
  if git rev-parse -q --verify "refs/tags/${RESOLVED_TAG}" >/dev/null; then
    COMMIT_SHA="$(git rev-parse "refs/tags/${RESOLVED_TAG}^{commit}")"
  else
    COMMIT_SHA="$(git rev-parse HEAD)"
  fi
else
  RESOLVED_TAG="$EXPECTED_TAG"
  if git rev-parse -q --verify "refs/tags/${RESOLVED_TAG}" >/dev/null; then
    CHECKOUT_REF="refs/tags/${RESOLVED_TAG}"
    COMMIT_SHA="$(git rev-parse "${CHECKOUT_REF}^{commit}")"
    echo "Auto-detected existing Git tag '${RESOLVED_TAG}' from package.json (commit ${COMMIT_SHA})." >&2
  else
    CHECKOUT_REF="${GITHUB_SHA:-$(git rev-parse HEAD)}"
    COMMIT_SHA="${GITHUB_SHA:-$(git rev-parse HEAD)}"
    echo "Auto-detected version '${PKG_VER}' -> tag '${RESOLVED_TAG}' from package.json (commit ${COMMIT_SHA})." >&2
  fi
fi

if [[ "$WRITE_GH_OUTPUT" == "true" && -n "${GITHUB_OUTPUT:-}" ]]; then
  {
    echo "tag=${RESOLVED_TAG}"
    echo "version=${PKG_VER}"
    echo "checkout_ref=${CHECKOUT_REF}"
    echo "commit_sha=${COMMIT_SHA}"
  } >> "$GITHUB_OUTPUT"
fi

if [[ "$WRITE_GH_ENV" == "true" && -n "${GITHUB_ENV:-}" ]]; then
  {
    echo "RELEASE_TAG=${RESOLVED_TAG}"
    echo "RELEASE_VERSION=${PKG_VER}"
    echo "RELEASE_CHECKOUT_REF=${CHECKOUT_REF}"
    echo "RELEASE_COMMIT_SHA=${COMMIT_SHA}"
  } >> "$GITHUB_ENV"
fi

printf 'tag=%s\nversion=%s\ncheckout_ref=%s\ncommit_sha=%s\n' \
  "$RESOLVED_TAG" "$PKG_VER" "$CHECKOUT_REF" "$COMMIT_SHA"

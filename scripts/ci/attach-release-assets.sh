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
# Atomic Release Asset Attacher (UNIX Pipeline Stage).
# Attaches late-arriving artifacts (e.g., macOS DMGs built after a hosted-runner outage)
# to an existing Draft or published GitHub Release WITHOUT rebuilding Linux or Windows.
# Reuses rename-artifacts.sh, generate-checksums.sh, sign-checksums.sh, and
# generate-release-notes.sh so checksums and release notes stay 100% consistent.
#
# Usage:
#   scripts/ci/attach-release-assets.sh \
#     --repo <owner/repo> \
#     --tag <vX.Y.Z> \
#     --version <X.Y.Z> \
#     --incoming-dir <dir> \
#     [--dry-run]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GH_BIN="${GH_BIN:-gh}"

REPO=""
TAG=""
VERSION=""
INCOMING_DIR=""
DRY_RUN="false"

usage() {
  cat <<'EOF'
Usage: scripts/ci/attach-release-assets.sh [OPTIONS]

Required:
  --repo <owner/repo>       GitHub repository slug
  --tag <vX.Y.Z>            Existing Draft or published GitHub Release tag
  --version <X.Y.Z>         Release SemVer version (with or without leading v)
  --incoming-dir <dir>      Directory containing newly built release artifacts

Optional:
  --dry-run                 Prepare, checksum, and render notes without uploading
  -h, --help                Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo)
      REPO="${2:-}"
      shift 2
      ;;
    --tag)
      TAG="${2:-}"
      shift 2
      ;;
    --version)
      VERSION="${2:-}"
      shift 2
      ;;
    --incoming-dir)
      INCOMING_DIR="${2:-}"
      shift 2
      ;;
    --dry-run)
      DRY_RUN="true"
      shift
      ;;
    -h|--help)
      usage
      exit 0
      ;;
    *)
      echo "ERROR: Unknown argument '$1'." >&2
      usage >&2
      exit 1
      ;;
  esac
done

VERSION="${VERSION#v}"
if [[ -z "$REPO" || -z "$TAG" || -z "$VERSION" || -z "$INCOMING_DIR" ]]; then
  echo "ERROR: --repo, --tag, --version, and --incoming-dir are required." >&2
  usage >&2
  exit 1
fi

if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+([+-][0-9A-Za-z.-]+)?$ ]]; then
  echo "ERROR: Invalid version '${VERSION}'." >&2
  exit 1
fi

if [[ ! -d "$INCOMING_DIR" ]]; then
  echo "ERROR: Incoming artifact directory does not exist: ${INCOMING_DIR}" >&2
  exit 1
fi

WORK_DIR="$(mktemp -d)"
cleanup() {
  rm -rf "$WORK_DIR"
}
trap cleanup EXIT

MERGED_DIR="${WORK_DIR}/merged-assets"
NEW_DIR="${WORK_DIR}/new-assets"
BODY_FILE="${WORK_DIR}/RELEASE_BODY.md"
mkdir -p "$MERGED_DIR" "$NEW_DIR"

# 1. Verify target release exists and download existing assets into scratch dir
"$GH_BIN" release view "$TAG" --repo "$REPO" >/dev/null
"$GH_BIN" release download "$TAG" --repo "$REPO" --dir "$MERGED_DIR"

# Drop stale checksums/signatures/notes before recomputing cleanly
rm -f \
  "${MERGED_DIR}/SHA256SUMS.txt" \
  "${MERGED_DIR}/SHA512SUMS.txt" \
  "${MERGED_DIR}/SHA256SUMS.txt.asc" \
  "${MERGED_DIR}/SHA512SUMS.txt.asc" \
  "${MERGED_DIR}/RELEASE_BODY.md"

# 2. Normalize incoming artifacts using the canonical shared renamer
bash "${SCRIPT_DIR}/rename-artifacts.sh" "$VERSION" "$INCOMING_DIR" "$NEW_DIR"

# 3. Copy normalized new artifacts into merged directory (overwrite same filename cleanly)
UPLOAD_FILES=()
while IFS= read -r -d '' new_file; do
  base="$(basename "$new_file")"
  cp -pf "$new_file" "${MERGED_DIR}/${base}"
  UPLOAD_FILES+=("${MERGED_DIR}/${base}")
done < <(find "$NEW_DIR" -maxdepth 1 -type f -print0 | sort -z)

if [[ "${#UPLOAD_FILES[@]}" -eq 0 ]]; then
  echo "ERROR: No normalized artifacts found to attach from ${INCOMING_DIR}." >&2
  exit 1
fi

# 4. Recompute & verify SHA256/SHA512 across ALL release assets (existing + newly attached)
bash "${SCRIPT_DIR}/generate-checksums.sh" "$MERGED_DIR"
(
  cd "$MERGED_DIR"
  sha256sum --check SHA256SUMS.txt
  sha512sum --check SHA512SUMS.txt
)

# 5. Re-sign checksums when GPG secrets are present
bash "${SCRIPT_DIR}/sign-checksums.sh" "$MERGED_DIR"

# 6. Regenerate release notes reflecting the complete set of assets (clears partial warning)
bash "${SCRIPT_DIR}/generate-release-notes.sh" "$VERSION" "$MERGED_DIR" "$INCOMING_DIR" "$BODY_FILE"

UPLOAD_FILES+=("${MERGED_DIR}/SHA256SUMS.txt" "${MERGED_DIR}/SHA512SUMS.txt")
if [[ -f "${MERGED_DIR}/SHA256SUMS.txt.asc" ]]; then
  UPLOAD_FILES+=("${MERGED_DIR}/SHA256SUMS.txt.asc")
fi
if [[ -f "${MERGED_DIR}/SHA512SUMS.txt.asc" ]]; then
  UPLOAD_FILES+=("${MERGED_DIR}/SHA512SUMS.txt.asc")
fi

if [[ "$DRY_RUN" == "true" ]]; then
  echo "DRY_RUN=true"
  echo "TAG=${TAG}"
  echo "ATTACH_COUNT=${#UPLOAD_FILES[@]}"
  exit 0
fi

# 7. Upload new/updated assets atomically with --clobber and refresh release body
"$GH_BIN" release upload "$TAG" "${UPLOAD_FILES[@]}" --repo "$REPO" --clobber
"$GH_BIN" release edit "$TAG" --repo "$REPO" --notes-file "$BODY_FILE"

echo "OK: Attached ${#UPLOAD_FILES[@]} asset(s) (including refreshed checksums) and updated notes on release ${TAG}."

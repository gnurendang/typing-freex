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
# Deterministic cryptographic checksum generator (SHA256 + SHA512).
# Outputs sorted SHA256SUMS.txt and SHA512SUMS.txt inside <artifact_dir>.
#
# Usage:
#   scripts/ci/generate-checksums.sh <artifact_dir>

set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <artifact_dir>" >&2
  exit 1
fi

ARTIFACT_DIR="$1"

if [[ ! -d "$ARTIFACT_DIR" ]]; then
  echo "ERROR: Artifact directory does not exist: ${ARTIFACT_DIR}" >&2
  exit 1
fi

cd "$ARTIFACT_DIR"

rm -f SHA256SUMS.txt SHA512SUMS.txt SHA256SUMS.txt.asc SHA512SUMS.txt.asc

mapfile -t FILES < <(
  find . -maxdepth 1 -type f \
    ! -name 'SHA256SUMS.txt*' \
    ! -name 'SHA512SUMS.txt*' \
    ! -name 'SBOM-*.txt' \
    ! -name 'RELEASE_BODY.md' \
    -printf '%f\n' | LC_ALL=C sort
)

if [[ "${#FILES[@]}" -eq 0 ]]; then
  echo "ERROR: No artifact files found in ${ARTIFACT_DIR} to checksum." >&2
  exit 1
fi

sha256sum "${FILES[@]}" > SHA256SUMS.txt
sha512sum "${FILES[@]}" > SHA512SUMS.txt

echo "Generated SHA256SUMS.txt:"
cat SHA256SUMS.txt
echo ""
echo "Generated SHA512SUMS.txt:"
cat SHA512SUMS.txt

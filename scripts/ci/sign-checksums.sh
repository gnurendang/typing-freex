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
# Isolated optional GPG detached signer for SHA256SUMS.txt & SHA512SUMS.txt.
# Uses an ephemeral GNUPGHOME so self-hosted runner state is never mutated.
#
# Usage:
#   GPG_PRIVATE_KEY=... [GPG_PASSPHRASE=...] scripts/ci/sign-checksums.sh <assets_dir>

set -euo pipefail

if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then
  echo "Usage: $0 <assets_dir>"
  exit 0
fi

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 <assets_dir>" >&2
  exit 1
fi

ASSETS_DIR="$1"

if [[ -z "${GPG_PRIVATE_KEY:-}" ]]; then
  echo "GPG_PRIVATE_KEY not configured; skipping detached GPG signatures."
  exit 0
fi

if [[ ! -f "${ASSETS_DIR}/SHA256SUMS.txt" || ! -f "${ASSETS_DIR}/SHA512SUMS.txt" ]]; then
  echo "ERROR: SHA256SUMS.txt and SHA512SUMS.txt must exist in ${ASSETS_DIR}." >&2
  exit 1
fi

TMP_GPG_HOME="$(mktemp -d)"
chmod 700 "$TMP_GPG_HOME"
cleanup() {
  rm -rf "$TMP_GPG_HOME"
}
trap cleanup EXIT

export GNUPGHOME="$TMP_GPG_HOME"

printf '%s\n' "$GPG_PRIVATE_KEY" | gpg --batch --import

sign_file() {
  local target="$1"
  if [[ -n "${GPG_PASSPHRASE:-}" ]]; then
    printf '%s' "$GPG_PASSPHRASE" | gpg --batch --yes --pinentry-mode loopback \
      --passphrase-fd 0 --armor --detach-sign "$target"
  else
    gpg --batch --yes --armor --detach-sign "$target"
  fi
}

sign_file "${ASSETS_DIR}/SHA256SUMS.txt"
sign_file "${ASSETS_DIR}/SHA512SUMS.txt"

echo "Signed SHA256SUMS.txt.asc and SHA512SUMS.txt.asc successfully."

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
# Extracts the changelog section for a specific SemVer version from CHANGELOG.md
# (Keep a Changelog format). Falls back to [Unreleased] if the version heading
# is not yet finalized, or emits a clean fallback message.
#
# Usage:
#   scripts/ci/extract-changelog.sh <version> [changelog_path]

set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 ]]; then
  echo "Usage: $0 <version> [changelog_path]" >&2
  exit 1
fi

VERSION="${1#v}"
CHANGELOG_FILE="${2:-CHANGELOG.md}"

if [[ ! -f "$CHANGELOG_FILE" ]]; then
  echo "See \`CHANGELOG.md\` in the repository for release details."
  exit 0
fi

extract_section() {
  local heading="$1"
  awk -v target="$heading" '
    BEGIN { in_section = 0 }
    /^## \[/ {
      if (in_section) {
        exit
      }
      if (index($0, "## [" target "]") == 1) {
        in_section = 1
        next
      }
    }
    in_section { print }
  ' "$CHANGELOG_FILE"
}

CONTENT="$(extract_section "$VERSION")"

if [[ -z "${CONTENT//[$' \t\r\n']/}" ]]; then
  CONTENT="$(extract_section "Unreleased")"
fi

if [[ -z "${CONTENT//[$' \t\r\n']/}" ]]; then
  echo "See \`CHANGELOG.md\` for full details of release v${VERSION}."
  exit 0
fi

# Trim leading and trailing blank lines cleanly
printf '%s\n' "$CONTENT" | awk '
  { lines[NR] = $0 }
  NF { if (!first) first = NR; last = NR }
  END {
    if (first) {
      for (i = first; i <= last; i++) print lines[i]
    }
  }
'

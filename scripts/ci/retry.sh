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
# Bounded UNIX retry utility for transient network or packager flakes in CI.
#
# Usage:
#   scripts/ci/retry.sh [--attempts N] [--delay S] -- <command...>

set -euo pipefail

ATTEMPTS=3
DELAY=5

while [[ $# -gt 0 ]]; do
  case "$1" in
    --attempts)
      ATTEMPTS="${2:-}"
      shift 2
      ;;
    --delay)
      DELAY="${2:-}"
      shift 2
      ;;
    --)
      shift
      break
      ;;
    -h|--help)
      echo "Usage: $0 [--attempts N] [--delay S] -- <command...>"
      exit 0
      ;;
    *)
      break
      ;;
  esac
done

if [[ $# -eq 0 ]]; then
  echo "Usage: $0 [--attempts N] [--delay S] -- <command...>" >&2
  exit 1
fi

if ! [[ "$ATTEMPTS" =~ ^[1-9][0-9]*$ ]] || ! [[ "$DELAY" =~ ^[0-9]+$ ]]; then
  echo "ERROR: Invalid retry options (attempts=${ATTEMPTS}, delay=${DELAY})." >&2
  exit 1
fi

ATTEMPT=1
while true; do
  if "$@"; then
    exit 0
  else
    STATUS=$?
  fi

  if [[ "$ATTEMPT" -ge "$ATTEMPTS" ]]; then
    echo "ERROR: Command failed after ${ATTEMPTS} attempt(s) with exit code ${STATUS}: $*" >&2
    exit "$STATUS"
  fi

  SLEEP_SEC=$((DELAY * ATTEMPT))
  echo "WARN: Attempt ${ATTEMPT}/${ATTEMPTS} failed (exit ${STATUS}); retrying in ${SLEEP_SEC}s..." >&2
  sleep "$SLEEP_SEC"
  ATTEMPT=$((ATTEMPT + 1))
done

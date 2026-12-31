#!/usr/bin/env bash
# Typing FreeX — Offline Typing Test Engine
# Copyright (C) 2026 Typing FreeX Contributors
#
# This program is free software: you can redistribute it and/or modify
# it under the terms of the GNU Affero General Public License as published by
# the Free Software Foundation, version 3 of the License.
#
# This program is distributed in the hope that it will be useful,
# but WITHOUT ANY WARRANTY; without even the implied warranty of
# MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
# GNU Affero General Public License for more details.
#
# You should have received a copy of the GNU Affero General Public License
# along with this program.  If not, see <https://www.gnu.org/licenses/>.
#
# Pure UNIX classifier adapter for an isolated macOS build worker workflow run.
# Zero network calls. Delegates JSON parsing & classification to the shared
# Single Source of Truth module `scripts/ci/lib/macos-worker-json.mjs`.
#
# Statuses:
#   success            - Worker succeeded and produced release artifacts
#   runner_unavailable - GitHub-hosted runner broker failed to acquire/allocate runner (retry next pool)
#   build_failure      - Runner acquired and step(s) failed (fail fast, do not waste pools)
#   cancelled_user     - Worker was cancelled after acquiring runner/starting steps
#   timeout            - Polling timeout elapsed after worker started executing steps
#
# Usage:
#   scripts/ci/classify-macos-worker.sh --run-json <file|-> [--annotations-json <file|->] [--timed-out true|false]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
JSON_HELPER="${SCRIPT_DIR}/lib/macos-worker-json.mjs"

RUN_JSON=""
ANNOTATIONS_JSON=""
TIMED_OUT="false"

usage() {
  cat <<'EOF'
Usage: scripts/ci/classify-macos-worker.sh --run-json <file|-> [OPTIONS]

Options:
  --run-json <file|->           Path to `gh run view --json status,conclusion,url,jobs` output (or `-` for stdin)
  --annotations-json <file|->   Optional path to check-run annotations JSON array
  --timed-out <true|false>      Whether the orchestrator poll timeout expired (default: false)
  -h, --help                    Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --run-json)
      RUN_JSON="${2:-}"
      shift 2
      ;;
    --annotations-json)
      ANNOTATIONS_JSON="${2:-}"
      shift 2
      ;;
    --timed-out)
      TIMED_OUT="${2:-false}"
      shift 2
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

if [[ -z "$RUN_JSON" ]]; then
  echo "ERROR: --run-json is required." >&2
  usage >&2
  exit 1
fi

if [[ ! -f "$JSON_HELPER" ]]; then
  echo "ERROR: Missing JSON helper module at ${JSON_HELPER}." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: node is required to classify worker JSON deterministically." >&2
  exit 1
fi

exec node "$JSON_HELPER" classify "$RUN_JSON" "$ANNOTATIONS_JSON" "$TIMED_OUT"
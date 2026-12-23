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
# Isolated macOS Runner Pool Fallback Orchestrator (UNIX Pipeline Stage).
# Dispatches each runner pool as its own isolated `macos-build-worker.yml` run
# so GitHub-hosted runner broker cancellations NEVER poison the parent `release.yml`
# workflow run conclusion. Fails over on `runner_unavailable`; fails fast on `build_failure`.
#
# Usage:
#   scripts/ci/run-macos-pool-fallback.sh \
#     --repo <owner/repo> \
#     --dispatch-ref <branch> \
#     --target-ref <sha_or_ref> \
#     --pools <csv_labels> \
#     [OPTIONS]

set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CLASSIFIER="${SCRIPT_DIR}/classify-macos-worker.sh"
GH_BIN="${GH_BIN:-gh}"

REPO=""
DISPATCH_REF=""
TARGET_REF=""
VERSION=""
BUILD_ARM64="true"
BUILD_X86_64="true"
POOLS_CSV=""
WORKER_WORKFLOW="macos-build-worker.yml"
POLL_INTERVAL_SECONDS=20
DISCOVERY_TIMEOUT_SECONDS=120
POOL_TIMEOUT_SECONDS=5400
USE_GITHUB_OUTPUT="false"
SUMMARY_FILE="${GITHUB_STEP_SUMMARY:-}"
ACTIVE_RUN_FILE=""
DRY_RUN="false"

usage() {
  cat <<'EOF'
Usage: scripts/ci/run-macos-pool-fallback.sh [OPTIONS]

Required:
  --repo <owner/repo>                  GitHub repository slug
  --dispatch-ref <branch>              Branch containing macos-build-worker.yml (default branch)
  --target-ref <sha_or_ref>            Exact Git commit SHA or ref to build inside worker
  --pools <csv>                        Ordered comma-separated macOS runner labels

Optional:
  --version <semver>                   Expected SemVer version
  --build-arm64 <true|false>           Build Apple Silicon DMG (default: true)
  --build-x86_64 <true|false>          Build Intel x86_64 DMG (default: true)
  --worker-workflow <file>             Worker workflow filename (default: macos-build-worker.yml)
  --poll-interval-seconds <int>        Poll interval in seconds (default: 20)
  --discovery-timeout-seconds <int>    Max seconds to locate dispatched worker run (default: 120)
  --pool-timeout-seconds <int>         Max seconds to wait per pool (default: 5400)
  --github-output                      Append outputs to $GITHUB_OUTPUT
  --summary-file <path>                Markdown summary file (defaults to $GITHUB_STEP_SUMMARY)
  --active-run-file <path>             Track active worker run ID for external cancellation cleanup
  --dry-run                            Validate inputs and print pool plan without calling gh
  -h, --help                           Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo)
      REPO="${2:-}"
      shift 2
      ;;
    --dispatch-ref)
      DISPATCH_REF="${2:-}"
      shift 2
      ;;
    --target-ref)
      TARGET_REF="${2:-}"
      shift 2
      ;;
    --version)
      VERSION="${2:-}"
      shift 2
      ;;
    --build-arm64)
      BUILD_ARM64="${2:-true}"
      shift 2
      ;;
    --build-x86_64)
      BUILD_X86_64="${2:-true}"
      shift 2
      ;;
    --pools)
      POOLS_CSV="${2:-}"
      shift 2
      ;;
    --worker-workflow)
      WORKER_WORKFLOW="${2:-macos-build-worker.yml}"
      shift 2
      ;;
    --poll-interval-seconds)
      POLL_INTERVAL_SECONDS="${2:-20}"
      shift 2
      ;;
    --discovery-timeout-seconds)
      DISCOVERY_TIMEOUT_SECONDS="${2:-120}"
      shift 2
      ;;
    --pool-timeout-seconds)
      POOL_TIMEOUT_SECONDS="${2:-5400}"
      shift 2
      ;;
    --github-output)
      USE_GITHUB_OUTPUT="true"
      shift
      ;;
    --summary-file)
      SUMMARY_FILE="${2:-}"
      shift 2
      ;;
    --active-run-file)
      ACTIVE_RUN_FILE="${2:-}"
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

if [[ -z "$REPO" || -z "$DISPATCH_REF" || -z "$TARGET_REF" || -z "$POOLS_CSV" ]]; then
  echo "ERROR: --repo, --dispatch-ref, --target-ref, and --pools are required." >&2
  usage >&2
  exit 1
fi

if [[ ! -f "$CLASSIFIER" ]]; then
  echo "ERROR: Missing classifier script at ${CLASSIFIER}." >&2
  exit 1
fi

# Parse ordered non-empty runner labels
IFS=',' read -r -a RAW_POOLS <<< "$POOLS_CSV"
POOLS=()
for raw_pool in "${RAW_POOLS[@]}"; do
  trimmed="$(printf '%s' "$raw_pool" | sed -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//')"
  if [[ -n "$trimmed" ]]; then
    POOLS+=("$trimmed")
  fi
done

if [[ "${#POOLS[@]}" -eq 0 ]]; then
  echo "ERROR: No valid macOS runner labels found in --pools '${POOLS_CSV}'." >&2
  exit 1
fi

if [[ "$DRY_RUN" == "true" ]]; then
  echo "DRY_RUN=true"
  echo "REPO=${REPO}"
  echo "DISPATCH_REF=${DISPATCH_REF}"
  echo "TARGET_REF=${TARGET_REF}"
  echo "WORKER_WORKFLOW=${WORKER_WORKFLOW}"
  echo "POOL_COUNT=${#POOLS[@]}"
  idx=1
  for pool in "${POOLS[@]}"; do
    echo "POOL_${idx}=${pool}"
    idx=$((idx + 1))
  done
  exit 0
fi

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: node is required for JSON parsing." >&2
  exit 1
fi

TMP_DIR="$(mktemp -d)"
ACTIVE_WORKER_RUN_ID=""

set_active_run_id() {
  ACTIVE_WORKER_RUN_ID="$1"
  if [[ -n "$ACTIVE_RUN_FILE" ]]; then
    if [[ -n "$ACTIVE_WORKER_RUN_ID" ]]; then
      printf '%s\n' "$ACTIVE_WORKER_RUN_ID" > "$ACTIVE_RUN_FILE"
    else
      rm -f "$ACTIVE_RUN_FILE"
    fi
  fi
}

cleanup() {
  rm -rf "$TMP_DIR"
}

handle_signal() {
  if [[ -n "$ACTIVE_WORKER_RUN_ID" ]]; then
    echo "WARN: Signal received; cancelling active macOS worker run ${ACTIVE_WORKER_RUN_ID}..." >&2
    "$GH_BIN" run cancel "$ACTIVE_WORKER_RUN_ID" --repo "$REPO" >/dev/null 2>&1 || true
    set_active_run_id ""
  fi
  cleanup
  exit 130
}

trap cleanup EXIT
trap handle_signal INT TERM

emit_output() {
  local key="$1"
  local value="$2"
  printf '%s=%s\n' "$key" "$value"
  if [[ "$USE_GITHUB_OUTPUT" == "true" && -n "${GITHUB_OUTPUT:-}" ]]; then
    printf '%s=%s\n' "$key" "$value" >> "$GITHUB_OUTPUT"
  fi
}

init_summary() {
  if [[ -n "$SUMMARY_FILE" ]]; then
    {
      echo "### macOS Isolated Worker Pool Acquisition Summary"
      echo "| Pool | Runner Label | Worker Run | Classification | Details |"
      echo "| :--- | :--- | :--- | :--- | :--- |"
    } >> "$SUMMARY_FILE"
  fi
}

append_summary_row() {
  local pool_label="$1"
  local runner_label="$2"
  local run_id="$3"
  local run_url="$4"
  local classification="$5"
  local reason="$6"
  if [[ -n "$SUMMARY_FILE" ]]; then
    local run_cell="—"
    if [[ -n "$run_id" && -n "$run_url" ]]; then
      run_cell="[#${run_id}](${run_url})"
    elif [[ -n "$run_id" ]]; then
      run_cell="\`${run_id}\`"
    fi
    local safe_reason="${reason//|/\\|}"
    echo "| ${pool_label} | \`${runner_label}\` | ${run_cell} | \`${classification}\` | ${safe_reason} |" >> "$SUMMARY_FILE"
  fi
}

find_worker_run_id() {
  local list_json="$1"
  local attempt_id="$2"
  node - "$list_json" "$attempt_id" <<'NODE'
const fs = require('node:fs');
const [filePath, attemptId] = process.argv.slice(2);
const needle = `[${attemptId}]`;
const raw = fs.readFileSync(filePath, 'utf8').trim();
if (!raw) process.exit(0);
const runs = JSON.parse(raw);
if (!Array.isArray(runs)) process.exit(0);
const match = runs.find((run) => String(run?.displayTitle || '').includes(needle));
if (match?.databaseId) {
  process.stdout.write(String(match.databaseId));
}
NODE
}

extract_run_fields() {
  local run_json="$1"
  node - "$run_json" <<'NODE'
const fs = require('node:fs');
const raw = fs.readFileSync(process.argv[2], 'utf8').trim();
if (!raw) process.exit(0);
const run = JSON.parse(raw);
const firstJob = Array.isArray(run.jobs) && run.jobs.length > 0 ? run.jobs[0] : null;
process.stdout.write(`RUN_STATUS=${String(run.status || '').toLowerCase()}\n`);
process.stdout.write(`RUN_CONCLUSION=${String(run.conclusion || '').toLowerCase()}\n`);
process.stdout.write(`RUN_URL=${String(run.url || '')}\n`);
process.stdout.write(`JOB_ID=${String(firstJob?.databaseId || firstJob?.id || '')}\n`);
NODE
}

parse_kv_file() {
  local kv_file="$1"
  local target_key="$2"
  local line
  while IFS= read -r line; do
    if [[ "$line" == "${target_key}="* ]]; then
      printf '%s' "${line#${target_key}=}"
      return 0
    fi
  done < "$kv_file"
  return 0
}

init_summary

POOL_INDEX=0
for RUNNER_LABEL in "${POOLS[@]}"; do
  POOL_INDEX=$((POOL_INDEX + 1))
  POOL_NAME="Pool ${POOL_INDEX}"
  if [[ "$POOL_INDEX" -eq 1 ]]; then
    POOL_NAME="Primary"
  else
    POOL_NAME="Fallback ${POOL_INDEX}"
  fi

  EPOCH="$(date -u +%s)"
  ATTEMPT_ID="${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}-p${POOL_INDEX}-${EPOCH}"
  CACHE_PREFIX="macos-pool-${RUNNER_LABEL}"

  echo "Dispatching isolated macOS worker (${POOL_NAME}: ${RUNNER_LABEL}, attempt_id=${ATTEMPT_ID})..."

  if ! "$GH_BIN" workflow run "$WORKER_WORKFLOW" \
    --repo "$REPO" \
    --ref "$DISPATCH_REF" \
    -f "ref=${TARGET_REF}" \
    -f "version=${VERSION}" \
    -f "runner_label=${RUNNER_LABEL}" \
    -f "cache_prefix=${CACHE_PREFIX}" \
    -f "build_arm64=${BUILD_ARM64}" \
    -f "build_x86_64=${BUILD_X86_64}" \
    -f "attempt_id=${ATTEMPT_ID}"; then
    append_summary_row "$POOL_NAME" "$RUNNER_LABEL" "" "" "dispatch_error" "Failed to dispatch ${WORKER_WORKFLOW} on ref '${DISPATCH_REF}'."
    echo "::error::Failed to dispatch ${WORKER_WORKFLOW} on ref '${DISPATCH_REF}' for runner '${RUNNER_LABEL}'. Ensure ${WORKER_WORKFLOW} exists on the default branch and actions: write permission is granted."
    emit_output "built" "false"
    exit 1
  fi

  # Discover dispatched run ID by unique [attempt_id] correlation token
  DISCOVERY_DEADLINE=$((EPOCH + DISCOVERY_TIMEOUT_SECONDS))
  WORKER_RUN_ID=""
  LIST_JSON="${TMP_DIR}/list-${POOL_INDEX}.json"
  while true; do
    if "$GH_BIN" run list \
      --repo "$REPO" \
      --workflow="$WORKER_WORKFLOW" \
      --event=workflow_dispatch \
      --limit 30 \
      --json databaseId,displayTitle,status,conclusion,url > "$LIST_JSON"; then
      WORKER_RUN_ID="$(find_worker_run_id "$LIST_JSON" "$ATTEMPT_ID")"
    fi

    if [[ -n "$WORKER_RUN_ID" ]]; then
      break
    fi

    NOW="$(date -u +%s)"
    if [[ "$NOW" -ge "$DISCOVERY_DEADLINE" ]]; then
      break
    fi
    sleep "$POLL_INTERVAL_SECONDS"
  done

  if [[ -z "$WORKER_RUN_ID" ]]; then
    echo "::warning::macOS ${POOL_NAME} (${RUNNER_LABEL}) worker run [${ATTEMPT_ID}] was not discovered within ${DISCOVERY_TIMEOUT_SECONDS}s; trying next pool."
    append_summary_row "$POOL_NAME" "$RUNNER_LABEL" "" "" "runner_unavailable" "Worker run [${ATTEMPT_ID}] not discovered within ${DISCOVERY_TIMEOUT_SECONDS}s."
    continue
  fi

  set_active_run_id "$WORKER_RUN_ID"
  echo "Tracking macOS worker run ID ${WORKER_RUN_ID} (${POOL_NAME}: ${RUNNER_LABEL})..."

  POOL_START="$(date -u +%s)"
  POOL_DEADLINE=$((POOL_START + POOL_TIMEOUT_SECONDS))
  RUN_JSON="${TMP_DIR}/run-${POOL_INDEX}.json"
  FIELDS_FILE="${TMP_DIR}/fields-${POOL_INDEX}.kv"
  TIMED_OUT="false"
  RUN_URL=""
  JOB_ID=""

  while true; do
    if "$GH_BIN" run view "$WORKER_RUN_ID" \
      --repo "$REPO" \
      --json status,conclusion,url,jobs > "$RUN_JSON"; then
      extract_run_fields "$RUN_JSON" > "$FIELDS_FILE"
      RUN_STATUS="$(parse_kv_file "$FIELDS_FILE" "RUN_STATUS")"
      RUN_URL="$(parse_kv_file "$FIELDS_FILE" "RUN_URL")"
      JOB_ID="$(parse_kv_file "$FIELDS_FILE" "JOB_ID")"

      if [[ "$RUN_STATUS" == "completed" ]]; then
        break
      fi
    fi

    NOW="$(date -u +%s)"
    if [[ "$NOW" -ge "$POOL_DEADLINE" ]]; then
      TIMED_OUT="true"
      echo "::warning::macOS ${POOL_NAME} (${RUNNER_LABEL}) run ${WORKER_RUN_ID} exceeded ${POOL_TIMEOUT_SECONDS}s timeout; requesting cancellation."
      "$GH_BIN" run cancel "$WORKER_RUN_ID" --repo "$REPO" >/dev/null 2>&1 || true
      break
    fi
    sleep "$POLL_INTERVAL_SECONDS"
  done

  ANNOTATIONS_JSON="${TMP_DIR}/annotations-${POOL_INDEX}.json"
  printf '[]\n' > "$ANNOTATIONS_JSON"
  if [[ ! -f "$RUN_JSON" ]]; then
    printf '{}\n' > "$RUN_JSON"
  fi
  if [[ -n "$JOB_ID" ]]; then
    "$GH_BIN" api "repos/${REPO}/check-runs/${JOB_ID}/annotations" > "$ANNOTATIONS_JSON" 2>/dev/null || printf '[]\n' > "$ANNOTATIONS_JSON"
  fi

  CLASS_FILE="${TMP_DIR}/class-${POOL_INDEX}.kv"
  bash "$CLASSIFIER" \
    --run-json "$RUN_JSON" \
    --annotations-json "$ANNOTATIONS_JSON" \
    --timed-out "$TIMED_OUT" > "$CLASS_FILE"

  STATUS="$(parse_kv_file "$CLASS_FILE" "STATUS")"
  REASON="$(parse_kv_file "$CLASS_FILE" "REASON")"

  append_summary_row "$POOL_NAME" "$RUNNER_LABEL" "$WORKER_RUN_ID" "$RUN_URL" "$STATUS" "$REASON"
  set_active_run_id ""

  case "$STATUS" in
    success)
      echo "macOS DMGs built successfully on ${POOL_NAME} (${RUNNER_LABEL}, run ${WORKER_RUN_ID})."
      emit_output "built" "true"
      emit_output "worker_run_id" "$WORKER_RUN_ID"
      emit_output "winning_runner" "$RUNNER_LABEL"
      emit_output "winning_pool" "$POOL_NAME"
      exit 0
      ;;
    runner_unavailable)
      echo "::warning::macOS ${POOL_NAME} (${RUNNER_LABEL}, run ${WORKER_RUN_ID}) unavailable: ${REASON} Failing over to next pool."
      continue
      ;;
    build_failure|cancelled_user|timeout)
      echo "::error::macOS ${POOL_NAME} (${RUNNER_LABEL}, run ${WORKER_RUN_ID}) stopped with '${STATUS}': ${REASON}"
      emit_output "built" "false"
      emit_output "worker_run_id" "$WORKER_RUN_ID"
      exit 1
      ;;
    *)
      echo "::error::Unexpected classification '${STATUS}' for macOS worker run ${WORKER_RUN_ID}: ${REASON}"
      emit_output "built" "false"
      emit_output "worker_run_id" "$WORKER_RUN_ID"
      exit 1
      ;;
  esac
done

echo "::error::All ${#POOLS[@]} macOS runner pool(s) (${POOLS_CSV}) were unavailable due to hosted runner capacity/broker outages. Re-run once capacity recovers or pass custom_fallback_runner."
emit_output "built" "false"
exit 1
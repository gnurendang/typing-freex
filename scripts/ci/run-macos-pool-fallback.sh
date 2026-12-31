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
# Isolated macOS Runner Pool Fallback Orchestrator (UNIX Pipeline Stage).
# Dispatches each runner pool as its own isolated `macos-build-worker.yml` run
# so GitHub-hosted runner broker cancellations NEVER poison the parent `release.yml`
# workflow run conclusion. Fails over on `runner_unavailable`; fails fast on `build_failure`.
#
# Delegates:
#   - JSON & CSV normalization -> scripts/ci/lib/macos-worker-json.mjs (pure, zero network)
#   - Outcome classification   -> scripts/ci/classify-macos-worker.sh  (pure, zero network)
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
JSON_HELPER="${SCRIPT_DIR}/lib/macos-worker-json.mjs"
GH_BIN="${GH_BIN:-gh}"

REPO=""
DISPATCH_REF=""
TARGET_REF=""
VERSION=""
PARENT_RUN_ID=""
BUILD_ARM64="true"
BUILD_X86_64="true"
POOLS_CSV=""
WORKER_WORKFLOW="macos-build-worker.yml"
STRATEGY="hedged"
MAX_PARALLEL=4
MAX_WAVES=1
WAVE_COOLDOWN_SECONDS=60
ALLOW_UNAVAILABLE="false"
STAGGER_SECONDS=3
POLL_INTERVAL_SECONDS=15
DISCOVERY_TIMEOUT_SECONDS=120
POOL_TIMEOUT_SECONDS=3600
CACHE_PREFIX_SHARED="macos-pool-shared"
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
  --parent-run-id <id>                 Optional parent release run ID for prebuilt dist reuse
  --build-arm64 <true|false>           Build Apple Silicon DMG (default: true)
  --build-x86_64 <true|false>          Build Intel x86_64 DMG (default: true)
  --worker-workflow <file>             Worker workflow filename (default: macos-build-worker.yml)
  --strategy <hedged|sequential>       Pool acquisition strategy (default: hedged)
  --max-parallel <int>                 Max concurrent pools in hedged mode (default: 4)
  --max-waves <int>                    Retry waves when all pools are runner_unavailable (default: 1)
  --wave-cooldown-seconds <int>        Delay between retry waves (default: 60)
  --allow-unavailable <true|false>     Exit 0 with warning if all waves hit runner_unavailable (default: false)
  --stagger-seconds <int>              Delay between parallel dispatches (default: 3)
  --poll-interval-seconds <int>        Poll interval in seconds (default: 15)
  --discovery-timeout-seconds <int>    Max seconds to locate dispatched worker run (default: 120)
  --pool-timeout-seconds <int>         Max seconds to wait per pool (default: 3600)
  --github-output                      Append outputs to $GITHUB_OUTPUT
  --summary-file <path>                Markdown summary file (defaults to $GITHUB_STEP_SUMMARY)
  --active-run-file <path>             Track active worker run IDs (one per line) for cleanup
  --dry-run                            Validate inputs and print pool plan without calling gh
  -h, --help                           Show this help message
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --repo) REPO="${2:-}"; shift 2 ;;
    --dispatch-ref) DISPATCH_REF="${2:-}"; shift 2 ;;
    --target-ref) TARGET_REF="${2:-}"; shift 2 ;;
    --version) VERSION="${2:-}"; shift 2 ;;
    --parent-run-id) PARENT_RUN_ID="${2:-}"; shift 2 ;;
    --build-arm64) BUILD_ARM64="${2:-true}"; shift 2 ;;
    --build-x86_64) BUILD_X86_64="${2:-true}"; shift 2 ;;
    --pools) POOLS_CSV="${2:-}"; shift 2 ;;
    --worker-workflow) WORKER_WORKFLOW="${2:-macos-build-worker.yml}"; shift 2 ;;
    --strategy) STRATEGY="${2:-hedged}"; shift 2 ;;
    --max-parallel) MAX_PARALLEL="${2:-4}"; shift 2 ;;
    --max-waves) MAX_WAVES="${2:-1}"; shift 2 ;;
    --wave-cooldown-seconds) WAVE_COOLDOWN_SECONDS="${2:-60}"; shift 2 ;;
    --allow-unavailable) ALLOW_UNAVAILABLE="${2:-false}"; shift 2 ;;
    --stagger-seconds) STAGGER_SECONDS="${2:-3}"; shift 2 ;;
    --poll-interval-seconds) POLL_INTERVAL_SECONDS="${2:-15}"; shift 2 ;;
    --discovery-timeout-seconds) DISCOVERY_TIMEOUT_SECONDS="${2:-120}"; shift 2 ;;
    --pool-timeout-seconds) POOL_TIMEOUT_SECONDS="${2:-3600}"; shift 2 ;;
    --github-output) USE_GITHUB_OUTPUT="true"; shift ;;
    --summary-file) SUMMARY_FILE="${2:-}"; shift 2 ;;
    --active-run-file) ACTIVE_RUN_FILE="${2:-}"; shift 2 ;;
    --dry-run) DRY_RUN="true"; shift ;;
    -h|--help) usage; exit 0 ;;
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

if [[ "$STRATEGY" != "hedged" && "$STRATEGY" != "sequential" ]]; then
  echo "ERROR: Invalid --strategy '${STRATEGY}'. Expected: hedged | sequential." >&2
  exit 1
fi

if [[ ! "$MAX_PARALLEL" =~ ^[0-9]+$ || "$MAX_PARALLEL" -lt 1 ]]; then
  echo "ERROR: --max-parallel must be an integer >= 1 (got '${MAX_PARALLEL}')." >&2
  exit 1
fi

if [[ ! "$MAX_WAVES" =~ ^[0-9]+$ || "$MAX_WAVES" -lt 1 ]]; then
  echo "ERROR: --max-waves must be an integer >= 1 (got '${MAX_WAVES}')." >&2
  exit 1
fi

if [[ ! "$WAVE_COOLDOWN_SECONDS" =~ ^[0-9]+$ ]]; then
  echo "ERROR: --wave-cooldown-seconds must be an integer >= 0 (got '${WAVE_COOLDOWN_SECONDS}')." >&2
  exit 1
fi

if [[ ! -f "$CLASSIFIER" ]]; then
  echo "ERROR: Missing classifier script at ${CLASSIFIER}." >&2
  exit 1
fi

if [[ ! -f "$JSON_HELPER" ]]; then
  echo "ERROR: Missing JSON helper module at ${JSON_HELPER}." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: node is required for JSON parsing." >&2
  exit 1
fi

mapfile -t POOLS < <(node "$JSON_HELPER" normalize-pools "$POOLS_CSV")
if [[ "${#POOLS[@]}" -eq 0 ]]; then
  echo "ERROR: No valid macOS runner labels found in --pools '${POOLS_CSV}'." >&2
  exit 1
fi

POOLS_DISPLAY="$(IFS=','; echo "${POOLS[*]}")"
POOL_COUNT="${#POOLS[@]}"

EFFECTIVE_MAX_PARALLEL="$MAX_PARALLEL"
if [[ "$STRATEGY" == "sequential" ]]; then
  EFFECTIVE_MAX_PARALLEL=1
fi
if [[ "$EFFECTIVE_MAX_PARALLEL" -gt "$POOL_COUNT" ]]; then
  EFFECTIVE_MAX_PARALLEL="$POOL_COUNT"
fi

if [[ "$DRY_RUN" == "true" ]]; then
  echo "DRY_RUN=true"
  echo "REPO=${REPO}"
  echo "DISPATCH_REF=${DISPATCH_REF}"
  echo "TARGET_REF=${TARGET_REF}"
  echo "WORKER_WORKFLOW=${WORKER_WORKFLOW}"
  echo "STRATEGY=${STRATEGY}"
  echo "MAX_PARALLEL=${EFFECTIVE_MAX_PARALLEL}"
  echo "MAX_WAVES=${MAX_WAVES}"
  echo "WAVE_COOLDOWN_SECONDS=${WAVE_COOLDOWN_SECONDS}"
  echo "ALLOW_UNAVAILABLE=${ALLOW_UNAVAILABLE}"
  echo "CACHE_PREFIX=${CACHE_PREFIX_SHARED}"
  echo "POOLS_DISPLAY=${POOLS_DISPLAY}"
  echo "POOL_COUNT=${POOL_COUNT}"
  for ((idx = 0; idx < POOL_COUNT; idx++)); do
    echo "POOL_$((idx + 1))=${POOLS[$idx]}"
  done
  exit 0
fi

TMP_DIR="$(mktemp -d)"

POOL_NAMES=()
POOL_STATES=()
POOL_ATTEMPTS=()
POOL_RUN_IDS=()
POOL_RUN_URLS=()
POOL_JOB_IDS=()
POOL_DISCOVERY_DEADLINES=()
POOL_DEADLINES=()
WINNER_INDEX=-1

reset_pool_table() {
  POOL_NAMES=()
  POOL_STATES=()
  POOL_ATTEMPTS=()
  POOL_RUN_IDS=()
  POOL_RUN_URLS=()
  POOL_JOB_IDS=()
  POOL_DISCOVERY_DEADLINES=()
  POOL_DEADLINES=()
  WINNER_INDEX=-1
  local idx
  for ((idx = 0; idx < POOL_COUNT; idx++)); do
    if [[ "$idx" -eq 0 ]]; then
      POOL_NAMES+=("Primary")
    else
      POOL_NAMES+=("Fallback $((idx + 1))")
    fi
    POOL_STATES+=("pending")
    POOL_ATTEMPTS+=("")
    POOL_RUN_IDS+=("")
    POOL_RUN_URLS+=("")
    POOL_JOB_IDS+=("")
    POOL_DISCOVERY_DEADLINES+=(0)
    POOL_DEADLINES+=(0)
  done
}

sync_active_run_file() {
  if [[ -z "$ACTIVE_RUN_FILE" ]]; then
    return 0
  fi
  local tmp_file="${ACTIVE_RUN_FILE}.tmp"
  local count=0
  local idx
  : > "$tmp_file"
  for ((idx = 0; idx < POOL_COUNT; idx++)); do
    if [[ -n "${POOL_RUN_IDS[$idx]}" && ( "${POOL_STATES[$idx]}" == "active" || "${POOL_STATES[$idx]}" == "won" ) ]]; then
      printf '%s\n' "${POOL_RUN_IDS[$idx]}" >> "$tmp_file"
      count=$((count + 1))
    fi
  done
  if [[ "$count" -gt 0 ]]; then
    mv -f "$tmp_file" "$ACTIVE_RUN_FILE"
  else
    rm -f "$tmp_file" "$ACTIVE_RUN_FILE"
  fi
}

clear_active_run_file() {
  if [[ -n "$ACTIVE_RUN_FILE" ]]; then
    rm -f "$ACTIVE_RUN_FILE"
  fi
}

cancel_worker_by_index() {
  local idx="$1"
  local reason="$2"
  local rid="${POOL_RUN_IDS[$idx]}"
  if [[ -n "$rid" ]]; then
    echo "Cancelling macOS worker run ${rid} (${POOL_NAMES[$idx]}: ${POOLS[$idx]}) — ${reason}" >&2
    "$GH_BIN" run cancel "$rid" --repo "$REPO" >/dev/null 2>&1 || true
  fi
  POOL_STATES[$idx]="cancelled_loser"
}

cancel_other_workers() {
  local keep_idx="$1"
  local reason="$2"
  local j
  for ((j = 0; j < POOL_COUNT; j++)); do
    if [[ "$j" -eq "$keep_idx" ]]; then
      continue
    fi
    if [[ "${POOL_STATES[$j]}" == "active" ]]; then
      cancel_worker_by_index "$j" "$reason"
      append_summary_row "${CURRENT_WAVE}" "${POOL_NAMES[$j]}" "${POOLS[$j]}" "${POOL_RUN_IDS[$j]}" "${POOL_RUN_URLS[$j]}" "cancelled_loser" "$reason"
    elif [[ "${POOL_STATES[$j]}" == "dispatched" ]]; then
      POOL_STATES[$j]="cancelled_loser"
    fi
  done
  sync_active_run_file
}

cleanup() {
  rm -rf "$TMP_DIR"
}

handle_signal() {
  echo "WARN: Signal received; cancelling all active macOS worker runs..." >&2
  cancel_other_workers -1 "orchestrator interrupted"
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
      echo "### macOS Isolated Worker Pool Acquisition Summary (${STRATEGY}, max_parallel=${EFFECTIVE_MAX_PARALLEL}, max_waves=${MAX_WAVES})"
      echo "| Wave | Pool | Runner Label | Worker Run | Classification | Details |"
      echo "| :---: | :--- | :--- | :--- | :--- | :--- |"
    } >> "$SUMMARY_FILE"
  fi
}

append_summary_row() {
  local wave="$1"
  local pool_label="$2"
  local runner_label="$3"
  local run_id="$4"
  local run_url="$5"
  local classification="$6"
  local reason="$7"
  if [[ -n "$SUMMARY_FILE" ]]; then
    local run_cell="—"
    if [[ -n "$run_id" && -n "$run_url" ]]; then
      run_cell="[#${run_id}](${run_url})"
    elif [[ -n "$run_id" ]]; then
      run_cell="\`${run_id}\`"
    fi
    local safe_reason="${reason//|/\\|}"
    echo "| ${wave} | ${pool_label} | \`${runner_label}\` | ${run_cell} | \`${classification}\` | ${safe_reason} |" >> "$SUMMARY_FILE"
  fi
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

dispatch_pool() {
  local idx="$1"
  local runner_label="${POOLS[$idx]}"
  local pool_name="${POOL_NAMES[$idx]}"
  local epoch
  epoch="$(date -u +%s)"
  local attempt_id="${GITHUB_RUN_ID:-local}-${GITHUB_RUN_ATTEMPT:-1}-w${CURRENT_WAVE}-p$((idx + 1))-${epoch}"

  echo "[Wave ${CURRENT_WAVE}/${MAX_WAVES}] Dispatching isolated macOS worker (${pool_name}: ${runner_label}, attempt_id=${attempt_id}, cache_prefix=${CACHE_PREFIX_SHARED})..."

  local -a gh_args=(
    workflow run "$WORKER_WORKFLOW"
    --repo "$REPO"
    --ref "$DISPATCH_REF"
    -f "ref=${TARGET_REF}"
    -f "version=${VERSION}"
    -f "runner_label=${runner_label}"
    -f "cache_prefix=${CACHE_PREFIX_SHARED}"
    -f "build_arm64=${BUILD_ARM64}"
    -f "build_x86_64=${BUILD_X86_64}"
    -f "attempt_id=${attempt_id}"
  )
  if [[ -n "$PARENT_RUN_ID" ]]; then
    gh_args+=(-f "parent_run_id=${PARENT_RUN_ID}")
  fi

  if ! "$GH_BIN" "${gh_args[@]}"; then
    append_summary_row "$CURRENT_WAVE" "$pool_name" "$runner_label" "" "" "dispatch_error" "Failed to dispatch ${WORKER_WORKFLOW} on ref '${DISPATCH_REF}'."
    echo "::error::Failed to dispatch ${WORKER_WORKFLOW} on ref '${DISPATCH_REF}' for runner '${runner_label}'. Ensure ${WORKER_WORKFLOW} exists on the default branch and actions: write permission is granted."
    cancel_other_workers "$idx" "dispatch error on ${runner_label}"
    emit_output "built" "false"
    emit_output "macos_status" "dispatch_error"
    exit 1
  fi

  POOL_STATES[$idx]="dispatched"
  POOL_ATTEMPTS[$idx]="$attempt_id"
  POOL_DISCOVERY_DEADLINES[$idx]=$((epoch + DISCOVERY_TIMEOUT_SECONDS))
}

count_in_flight() {
  local c=0
  local idx
  for ((idx = 0; idx < POOL_COUNT; idx++)); do
    if [[ "${POOL_STATES[$idx]}" == "dispatched" || "${POOL_STATES[$idx]}" == "active" || "${POOL_STATES[$idx]}" == "won" ]]; then
      c=$((c + 1))
    fi
  done
  printf '%s' "$c"
}

has_pending() {
  local idx
  for ((idx = 0; idx < POOL_COUNT; idx++)); do
    if [[ "${POOL_STATES[$idx]}" == "pending" ]]; then
      return 0
    fi
  done
  return 1
}

init_summary

for ((CURRENT_WAVE = 1; CURRENT_WAVE <= MAX_WAVES; CURRENT_WAVE++)); do
  reset_pool_table
  echo "=== macOS Acquisition Wave ${CURRENT_WAVE}/${MAX_WAVES} (${STRATEGY}, pools: ${POOLS_DISPLAY}) ==="

  while true; do
    # 1. Fill concurrency slots while no runner has been acquired yet
    if [[ "$WINNER_INDEX" -eq -1 ]]; then
      for ((i = 0; i < POOL_COUNT; i++)); do
        if [[ "${POOL_STATES[$i]}" != "pending" ]]; then
          continue
        fi
        in_flight="$(count_in_flight)"
        if [[ "$in_flight" -ge "$EFFECTIVE_MAX_PARALLEL" ]]; then
          break
        fi
        if [[ "$in_flight" -gt 0 && "$STAGGER_SECONDS" -gt 0 ]]; then
          sleep "$STAGGER_SECONDS"
        fi
        dispatch_pool "$i"
      done
    fi

    # 2. Break out to next wave when no work remains
    if [[ "$(count_in_flight)" -eq 0 ]] && ! has_pending; then
      break
    fi

    # 3. Batch-discover run IDs for newly dispatched workers (single API call per cycle)
    need_discovery="false"
    for ((i = 0; i < POOL_COUNT; i++)); do
      if [[ "${POOL_STATES[$i]}" == "dispatched" ]]; then
        need_discovery="true"
        break
      fi
    done

    if [[ "$need_discovery" == "true" ]]; then
      LIST_JSON="${TMP_DIR}/list-latest.json"
      if "$GH_BIN" run list \
        --repo "$REPO" \
        --workflow="$WORKER_WORKFLOW" \
        --event=workflow_dispatch \
        --limit 40 \
        --json databaseId,displayTitle,status,conclusion,url > "$LIST_JSON"; then
        discovered_any="false"
        for ((i = 0; i < POOL_COUNT; i++)); do
          if [[ "${POOL_STATES[$i]}" != "dispatched" ]]; then
            continue
          fi
          found_id="$(node "$JSON_HELPER" find-run-id "$LIST_JSON" "${POOL_ATTEMPTS[$i]}")"
          if [[ -n "$found_id" ]]; then
            POOL_RUN_IDS[$i]="$found_id"
            POOL_STATES[$i]="active"
            POOL_DEADLINES[$i]=$(( $(date -u +%s) + POOL_TIMEOUT_SECONDS ))
            echo "Tracking macOS worker run ID ${found_id} (${POOL_NAMES[$i]}: ${POOLS[$i]})..."
            discovered_any="true"
          fi
        done
        if [[ "$discovered_any" == "true" ]]; then
          sync_active_run_file
        fi
      fi

      now_disc="$(date -u +%s)"
      for ((i = 0; i < POOL_COUNT; i++)); do
        if [[ "${POOL_STATES[$i]}" == "dispatched" && "$now_disc" -ge "${POOL_DISCOVERY_DEADLINES[$i]}" ]]; then
          echo "::warning::macOS ${POOL_NAMES[$i]} (${POOLS[$i]}) worker run [${POOL_ATTEMPTS[$i]}] was not discovered within ${DISCOVERY_TIMEOUT_SECONDS}s; continuing with other pools."
          append_summary_row "$CURRENT_WAVE" "${POOL_NAMES[$i]}" "${POOLS[$i]}" "" "" "runner_unavailable" "Worker run [${POOL_ATTEMPTS[$i]}] not discovered within ${DISCOVERY_TIMEOUT_SECONDS}s."
          POOL_STATES[$i]="done_unavailable"
        fi
      done
    fi

    # 4. Poll active/winning workers
    for ((i = 0; i < POOL_COUNT; i++)); do
      if [[ "${POOL_STATES[$i]}" != "active" && "${POOL_STATES[$i]}" != "won" ]]; then
        continue
      fi

      rid="${POOL_RUN_IDS[$i]}"
      runner_label="${POOLS[$i]}"
      pool_name="${POOL_NAMES[$i]}"
      RUN_JSON="${TMP_DIR}/run-w${CURRENT_WAVE}-${i}.json"
      FIELDS_FILE="${TMP_DIR}/fields-w${CURRENT_WAVE}-${i}.kv"
      TIMED_OUT="false"
      COMPLETED="false"

      if "$GH_BIN" run view "$rid" \
        --repo "$REPO" \
        --json status,conclusion,url,jobs > "$RUN_JSON"; then
        node "$JSON_HELPER" extract-fields "$RUN_JSON" > "$FIELDS_FILE"
        RUN_STATUS="$(parse_kv_file "$FIELDS_FILE" "RUN_STATUS")"
        RUN_URL="$(parse_kv_file "$FIELDS_FILE" "RUN_URL")"
        JOB_ID="$(parse_kv_file "$FIELDS_FILE" "JOB_ID")"
        RUNNER_NAME="$(parse_kv_file "$FIELDS_FILE" "RUNNER_NAME")"
        RUNNER_ACQUIRED="$(parse_kv_file "$FIELDS_FILE" "RUNNER_ACQUIRED")"

        POOL_RUN_URLS[$i]="$RUN_URL"
        POOL_JOB_IDS[$i]="$JOB_ID"

        if [[ "$RUN_STATUS" == "completed" ]]; then
          COMPLETED="true"
        elif [[ "$WINNER_INDEX" -eq -1 && "$RUN_STATUS" == "in_progress" && "$RUNNER_ACQUIRED" == "true" ]]; then
          WINNER_INDEX="$i"
          POOL_STATES[$i]="won"
          echo "macOS runner acquired on ${pool_name} (${runner_label}, run ${rid}, runner=${RUNNER_NAME:-acquired-via-steps}); cancelling redundant pools."
          cancel_other_workers "$i" "runner already acquired by ${runner_label} (#${rid})"
          sync_active_run_file
        fi
      fi

      if [[ "$COMPLETED" != "true" ]]; then
        now_poll="$(date -u +%s)"
        if [[ "$now_poll" -ge "${POOL_DEADLINES[$i]}" ]]; then
          TIMED_OUT="true"
          COMPLETED="true"
          echo "::warning::macOS ${pool_name} (${runner_label}) run ${rid} exceeded ${POOL_TIMEOUT_SECONDS}s timeout; requesting cancellation."
          "$GH_BIN" run cancel "$rid" --repo "$REPO" >/dev/null 2>&1 || true
        fi
      fi

      if [[ "$COMPLETED" != "true" ]]; then
        continue
      fi

      ANNOTATIONS_JSON="${TMP_DIR}/annotations-w${CURRENT_WAVE}-${i}.json"
      printf '[]\n' > "$ANNOTATIONS_JSON"
      if [[ ! -f "$RUN_JSON" ]]; then
        printf '{}\n' > "$RUN_JSON"
      fi
      if [[ -n "${POOL_JOB_IDS[$i]}" ]]; then
        "$GH_BIN" api "repos/${REPO}/check-runs/${POOL_JOB_IDS[$i]}/annotations" > "$ANNOTATIONS_JSON" 2>/dev/null || printf '[]\n' > "$ANNOTATIONS_JSON"
      fi

      CLASS_FILE="${TMP_DIR}/class-w${CURRENT_WAVE}-${i}.kv"
      bash "$CLASSIFIER" \
        --run-json "$RUN_JSON" \
        --annotations-json "$ANNOTATIONS_JSON" \
        --timed-out "$TIMED_OUT" > "$CLASS_FILE"

      STATUS="$(parse_kv_file "$CLASS_FILE" "STATUS")"
      REASON="$(parse_kv_file "$CLASS_FILE" "REASON")"

      append_summary_row "$CURRENT_WAVE" "$pool_name" "$runner_label" "$rid" "${POOL_RUN_URLS[$i]}" "$STATUS" "$REASON"

      case "$STATUS" in
        success)
          echo "macOS DMGs built successfully on ${pool_name} (${runner_label}, run ${rid}, wave ${CURRENT_WAVE}/${MAX_WAVES})."
          cancel_other_workers "$i" "winning run #${rid} succeeded on ${runner_label}"
          POOL_STATES[$i]="won"
          clear_active_run_file
          emit_output "built" "true"
          emit_output "macos_status" "success"
          emit_output "worker_run_id" "$rid"
          emit_output "winning_runner" "$runner_label"
          emit_output "winning_pool" "$pool_name"
          exit 0
          ;;
        runner_unavailable)
          echo "::warning::macOS ${pool_name} (${runner_label}, run ${rid}) unavailable: ${REASON} Continuing fallback."
          POOL_STATES[$i]="done_unavailable"
          if [[ "$WINNER_INDEX" -eq "$i" ]]; then
            WINNER_INDEX=-1
          fi
          sync_active_run_file
          ;;
        build_failure|cancelled_user|timeout)
          echo "::error::macOS ${pool_name} (${runner_label}, run ${rid}) stopped with '${STATUS}': ${REASON}"
          cancel_other_workers "$i" "fail-fast due to ${STATUS} on ${runner_label} (#${rid})"
          POOL_STATES[$i]="done_failed"
          sync_active_run_file
          emit_output "built" "false"
          emit_output "macos_status" "$STATUS"
          emit_output "worker_run_id" "$rid"
          exit 1
          ;;
        *)
          echo "::error::Unexpected classification '${STATUS}' for macOS worker run ${rid}: ${REASON}"
          cancel_other_workers "$i" "unexpected classification on ${runner_label} (#${rid})"
          POOL_STATES[$i]="done_failed"
          sync_active_run_file
          emit_output "built" "false"
          emit_output "macos_status" "build_failure"
          emit_output "worker_run_id" "$rid"
          exit 1
          ;;
      esac
    done

    if [[ "$(count_in_flight)" -gt 0 && "$POLL_INTERVAL_SECONDS" -gt 0 ]]; then
      sleep "$POLL_INTERVAL_SECONDS"
    fi
  done

  if [[ "$CURRENT_WAVE" -lt "$MAX_WAVES" ]]; then
    echo "::warning::Wave ${CURRENT_WAVE}/${MAX_WAVES} exhausted (${POOLS_DISPLAY}) due to hosted runner capacity outages. Cooling down ${WAVE_COOLDOWN_SECONDS}s before next wave..."
    if [[ "$WAVE_COOLDOWN_SECONDS" -gt 0 ]]; then
      sleep "$WAVE_COOLDOWN_SECONDS"
    fi
  fi
done

clear_active_run_file
RECOVERY_TAG="v${VERSION:-<version>}"
MSG="All ${POOL_COUNT} macOS runner pool(s) (${POOLS_DISPLAY}) remained unavailable across ${MAX_WAVES} wave(s) due to GitHub-hosted runner capacity outages. Once capacity recovers, attach DMGs without rebuilding Linux/Windows via: gh workflow run macos-attach-release.yml -f attach_to_tag=${RECOVERY_TAG} -f max_waves=3"

emit_output "built" "false"
emit_output "macos_status" "runner_unavailable"

if [[ "$ALLOW_UNAVAILABLE" == "true" ]]; then
  echo "::warning::${MSG}"
  exit 0
fi

echo "::error::${MSG}"
exit 1

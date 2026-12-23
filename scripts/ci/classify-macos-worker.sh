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
# Pure UNIX classifier for an isolated macOS build worker workflow run.
# Zero network calls. Reads GitHub Actions run/job JSON + check-run annotations JSON
# and emits deterministic single-line KEY=VALUE classification on stdout.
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

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: node is required to classify worker JSON deterministically." >&2
  exit 1
fi

node - "$RUN_JSON" "$ANNOTATIONS_JSON" "$TIMED_OUT" <<'NODE'
const fs = require('node:fs');

const [runJsonPath, annotationsPath, timedOutRaw] = process.argv.slice(2);
const timedOut = String(timedOutRaw).toLowerCase() === 'true';

function readJsonFile(filePath, fallback) {
  if (!filePath) return fallback;
  const raw = filePath === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(filePath, 'utf8');
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  return JSON.parse(trimmed);
}

function sanitizeLine(value) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

function emit(status, reason) {
  process.stdout.write(`STATUS=${status}\n`);
  process.stdout.write(`REASON=${sanitizeLine(reason)}\n`);
}

let run;
try {
  run = readJsonFile(runJsonPath, null);
} catch (err) {
  emit('build_failure', `Invalid run JSON payload: ${err.message}`);
  process.exit(0);
}

if (!run || typeof run !== 'object') {
  emit('build_failure', 'Missing or empty run JSON payload.');
  process.exit(0);
}

let annotations = [];
try {
  const parsed = readJsonFile(annotationsPath, []);
  annotations = Array.isArray(parsed) ? parsed : [];
} catch {
  annotations = [];
}

const runConclusion = String(run.conclusion || '').toLowerCase();
const jobs = Array.isArray(run.jobs) ? run.jobs : [];
const primaryJob = jobs.length > 0 ? jobs[0] : null;
const jobConclusion = String(primaryJob?.conclusion || '').toLowerCase();
const steps = Array.isArray(primaryJob?.steps) ? primaryJob.steps : [];
const runnerName = String(primaryJob?.runner_name || primaryJob?.runnerName || '').trim();
const hasExecutedSteps = steps.length > 0;

if (runConclusion === 'success') {
  emit('success', 'Worker completed successfully.');
  process.exit(0);
}

const annotationMessages = annotations
  .map((item) => sanitizeLine(item?.message || ''))
  .filter(Boolean);
const joinedAnnotations = annotationMessages.join(' | ').toLowerCase();

const brokerPatterns = [
  'not acquired by runner of type hosted',
  'runner acquisition',
  'unable to acquire',
  'lost communication with the server',
  'no runner',
  'runner system',
];

const matchedBrokerMessage = brokerPatterns.some((pattern) => joinedAnnotations.includes(pattern))
  || (joinedAnnotations.includes('hosted runner') && joinedAnnotations.includes('unavailable'));

if (matchedBrokerMessage) {
  const detail = annotationMessages[0] || 'GitHub-hosted runner broker rejected or timed out acquisition.';
  emit('runner_unavailable', detail);
  process.exit(0);
}

if (timedOut) {
  if (!hasExecutedSteps || !runnerName) {
    emit('runner_unavailable', 'Timed out waiting for GitHub-hosted runner acquisition (0 steps executed).');
  } else {
    emit('timeout', 'Worker exceeded orchestrator polling timeout after acquiring runner.');
  }
  process.exit(0);
}

const effectiveConclusion = runConclusion || jobConclusion;

if ((effectiveConclusion === 'cancelled' || effectiveConclusion === 'failure') && (!hasExecutedSteps || !runnerName)) {
  const detail = effectiveConclusion === 'cancelled'
    ? 'Worker cancelled before runner acquisition or step execution (0 steps executed).'
    : 'Worker failed before runner acquisition or step execution (0 steps executed).';
  emit('runner_unavailable', detail);
  process.exit(0);
}

if (effectiveConclusion === 'cancelled') {
  emit('cancelled_user', 'Worker cancelled after acquiring runner and starting steps.');
  process.exit(0);
}

const failedStep = steps.find((step) => String(step?.conclusion || '').toLowerCase() === 'failure');
if (failedStep?.name) {
  emit('build_failure', `Worker step failed: ${failedStep.name}`);
} else if (annotationMessages.length > 0) {
  emit('build_failure', annotationMessages[0]);
} else {
  emit('build_failure', `Worker failed with conclusion '${effectiveConclusion || 'unknown'}'.`);
}
NODE
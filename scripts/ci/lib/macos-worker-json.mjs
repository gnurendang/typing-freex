#!/usr/bin/env node
/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, version 3 of the License.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Pure zero-dependency JSON, pool-list, and outcome classifier helper for macOS isolated
 * worker orchestration. Zero network calls. Single Source of Truth shared by
 * `run-macos-pool-fallback.sh`, `classify-macos-worker.sh`, and
 * `tests/unit/ci-macos-fallback.test.ts`.
 *
 * Important GitHub CLI contract:
 *   `gh run view --json status,conclusion,url,jobs` omits `runner_name` / `runnerName`
 *   on job objects (unlike REST API `/actions/runs/{id}/jobs`). Therefore runner acquisition
 *   is computed truthfully from `Boolean(runnerName) || hasActiveOrCompletedSteps(steps)`.
 *
 * CLI usage:
 *   node scripts/ci/lib/macos-worker-json.mjs normalize-pools "<csv>"
 *   node scripts/ci/lib/macos-worker-json.mjs find-run-id <list_json_path> <attempt_id>
 *   node scripts/ci/lib/macos-worker-json.mjs extract-fields <run_json_path>
 *   node scripts/ci/lib/macos-worker-json.mjs classify <run_json_path|-> [annotations_json_path|->] [timed_out]
 */

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const BROKER_UNAVAILABLE_PATTERNS = [
  'not acquired by runner of type hosted',
  'runner acquisition',
  'unable to acquire',
  'lost communication with the server',
  'no runner',
  'runner system',
];

function sanitizeLine(value) {
  return String(value ?? '').replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim();
}

/**
 * Trims, drops empty segments (including trailing commas), and deduplicates runner labels
 * while preserving original priority order.
 * @param {string} csv
 * @returns {string[]}
 */
export function normalizePoolsCsv(csv) {
  const seen = new Set();
  const result = [];
  for (const raw of String(csv ?? '').split(',')) {
    const label = raw.trim();
    if (!label || seen.has(label)) continue;
    seen.add(label);
    result.push(label);
  }
  return result;
}

/**
 * Finds the workflow run databaseId whose displayTitle contains `[attemptId]`.
 * @param {unknown} runs
 * @param {string} attemptId
 * @returns {string}
 */
export function findWorkerRunId(runs, attemptId) {
  if (!Array.isArray(runs) || !attemptId) return '';
  const needle = `[${attemptId}]`;
  const match = runs.find((run) => String(run?.displayTitle ?? '').includes(needle));
  return match?.databaseId ? String(match.databaseId) : '';
}

/**
 * Returns true if any job step has started or completed (works on both `gh run view`
 * CLI projections and GitHub REST API job objects).
 * @param {unknown} steps
 * @returns {boolean}
 */
export function hasActiveOrCompletedSteps(steps) {
  if (!Array.isArray(steps) || steps.length === 0) return false;
  return steps.some((step) => {
    const status = String(step?.status ?? '').toLowerCase();
    const conclusion = String(step?.conclusion ?? '').toLowerCase();
    return status === 'in_progress' || status === 'completed' || conclusion !== '';
  });
}

/**
 * Extracts normalized single-line key/value fields from either `gh run view --json status,conclusion,url,jobs`
 * or GitHub REST API run/jobs payloads.
 * @param {unknown} run
 * @returns {{
 *   status: string,
 *   conclusion: string,
 *   url: string,
 *   jobId: string,
 *   jobStatus: string,
 *   runnerName: string,
 *   hasExecutedSteps: boolean,
 *   runnerAcquired: boolean
 * }}
 */
export function extractRunFields(run) {
  const obj = run && typeof run === 'object' ? run : {};
  const jobs = Array.isArray(obj.jobs) ? obj.jobs : [];
  const firstJob = jobs.length > 0 ? jobs[0] : null;
  const runnerName = String(firstJob?.runner_name ?? firstJob?.runnerName ?? '').trim();
  const hasExecutedSteps = hasActiveOrCompletedSteps(firstJob?.steps);
  return {
    status: String(obj.status ?? '').toLowerCase(),
    conclusion: String(obj.conclusion ?? '').toLowerCase(),
    url: String(obj.url ?? obj.html_url ?? ''),
    jobId: String(firstJob?.databaseId ?? firstJob?.id ?? ''),
    jobStatus: String(firstJob?.status ?? '').toLowerCase(),
    runnerName,
    hasExecutedSteps,
    runnerAcquired: Boolean(runnerName) || hasExecutedSteps,
  };
}

/**
 * Pure deterministic classifier for an isolated macOS worker run outcome.
 * Uses truthful `runnerAcquired` (`Boolean(runnerName) || hasExecutedSteps`) so real
 * `build_failure`/`cancelled_user`/`timeout` outcomes are never misclassified as
 * `runner_unavailable` when `gh run view --json jobs` omits `runner_name`.
 * @param {{ run: unknown, annotations?: unknown, timedOut?: boolean }} params
 * @returns {{ status: 'success' | 'runner_unavailable' | 'build_failure' | 'cancelled_user' | 'timeout', reason: string }}
 */
export function classifyWorkerOutcome({ run, annotations = [], timedOut = false }) {
  if (!run || typeof run !== 'object') {
    return { status: 'build_failure', reason: 'Missing or empty run JSON payload.' };
  }

  const fields = extractRunFields(run);
  const jobs = Array.isArray(run.jobs) ? run.jobs : [];
  const primaryJob = jobs.length > 0 ? jobs[0] : null;
  const jobConclusion = String(primaryJob?.conclusion ?? '').toLowerCase();
  const steps = Array.isArray(primaryJob?.steps) ? primaryJob.steps : [];

  if (fields.conclusion === 'success') {
    return { status: 'success', reason: 'Worker completed successfully.' };
  }

  const safeAnnotations = Array.isArray(annotations) ? annotations : [];
  const annotationMessages = safeAnnotations
    .map((item) => sanitizeLine(item?.message ?? ''))
    .filter(Boolean);
  const joinedAnnotations = annotationMessages.join(' | ').toLowerCase();

  const matchedBrokerMessage =
    BROKER_UNAVAILABLE_PATTERNS.some((pattern) => joinedAnnotations.includes(pattern)) ||
    (joinedAnnotations.includes('hosted runner') && joinedAnnotations.includes('unavailable'));

  if (matchedBrokerMessage) {
    return {
      status: 'runner_unavailable',
      reason: sanitizeLine(
        annotationMessages[0] || 'GitHub-hosted runner broker rejected or timed out acquisition.',
      ),
    };
  }

  if (timedOut) {
    if (!fields.runnerAcquired) {
      return {
        status: 'runner_unavailable',
        reason: 'Timed out waiting for GitHub-hosted runner acquisition (0 steps executed).',
      };
    }
    return {
      status: 'timeout',
      reason: 'Worker exceeded orchestrator polling timeout after acquiring runner.',
    };
  }

  const effectiveConclusion = fields.conclusion || jobConclusion;

  if (
    (effectiveConclusion === 'cancelled' || effectiveConclusion === 'failure') &&
    !fields.runnerAcquired
  ) {
    return {
      status: 'runner_unavailable',
      reason:
        effectiveConclusion === 'cancelled'
          ? 'Worker cancelled before runner acquisition or step execution (0 steps executed).'
          : 'Worker failed before runner acquisition or step execution (0 steps executed).',
    };
  }

  if (effectiveConclusion === 'cancelled') {
    return {
      status: 'cancelled_user',
      reason: 'Worker cancelled after acquiring runner and starting steps.',
    };
  }

  const failedStep = steps.find(
    (step) => String(step?.conclusion ?? '').toLowerCase() === 'failure',
  );
  if (failedStep?.name) {
    return {
      status: 'build_failure',
      reason: sanitizeLine(`Worker step failed: ${failedStep.name}`),
    };
  }
  if (annotationMessages.length > 0) {
    return { status: 'build_failure', reason: annotationMessages[0] };
  }
  return {
    status: 'build_failure',
    reason: sanitizeLine(`Worker failed with conclusion '${effectiveConclusion || 'unknown'}'.`),
  };
}

function readJsonFile(filePath, fallback) {
  if (!filePath) return fallback;
  const raw = (filePath === '-' ? fs.readFileSync(0, 'utf8') : fs.readFileSync(filePath, 'utf8')).trim();
  if (!raw) return fallback;
  return JSON.parse(raw);
}

function main() {
  const [cmd, arg1, arg2, arg3] = process.argv.slice(2);
  if (cmd === 'normalize-pools') {
    for (const pool of normalizePoolsCsv(arg1 ?? '')) {
      process.stdout.write(`${pool}\n`);
    }
    return;
  }
  if (cmd === 'find-run-id') {
    if (!arg1 || !arg2) {
      throw new Error('Usage: macos-worker-json.mjs find-run-id <list_json_path> <attempt_id>');
    }
    const runs = readJsonFile(arg1, []);
    const found = findWorkerRunId(runs, arg2);
    if (found) process.stdout.write(found);
    return;
  }
  if (cmd === 'extract-fields') {
    if (!arg1) {
      throw new Error('Usage: macos-worker-json.mjs extract-fields <run_json_path>');
    }
    const run = readJsonFile(arg1, {});
    const fields = extractRunFields(run);
    process.stdout.write(`RUN_STATUS=${fields.status}\n`);
    process.stdout.write(`RUN_CONCLUSION=${fields.conclusion}\n`);
    process.stdout.write(`RUN_URL=${fields.url}\n`);
    process.stdout.write(`JOB_ID=${fields.jobId}\n`);
    process.stdout.write(`JOB_STATUS=${fields.jobStatus}\n`);
    process.stdout.write(`RUNNER_NAME=${fields.runnerName}\n`);
    process.stdout.write(`HAS_EXECUTED_STEPS=${fields.hasExecutedSteps}\n`);
    process.stdout.write(`RUNNER_ACQUIRED=${fields.runnerAcquired}\n`);
    return;
  }
  if (cmd === 'classify') {
    if (!arg1) {
      throw new Error(
        'Usage: macos-worker-json.mjs classify <run_json_path|-> [annotations_json_path|->] [timed_out]',
      );
    }
    let run;
    try {
      run = readJsonFile(arg1, null);
    } catch (err) {
      const msg = sanitizeLine(`Invalid run JSON payload: ${err instanceof Error ? err.message : String(err)}`);
      process.stdout.write('STATUS=build_failure\n');
      process.stdout.write(`REASON=${msg}\n`);
      return;
    }
    let annotations = [];
    try {
      const parsed = readJsonFile(arg2 ?? '', []);
      annotations = Array.isArray(parsed) ? parsed : [];
    } catch {
      annotations = [];
    }
    const timedOut = String(arg3 ?? 'false').toLowerCase() === 'true';
    const outcome = classifyWorkerOutcome({ run, annotations, timedOut });
    process.stdout.write(`STATUS=${outcome.status}\n`);
    process.stdout.write(`REASON=${sanitizeLine(outcome.reason)}\n`);
    return;
  }
  throw new Error(
    `Unknown command '${cmd ?? ''}'. Expected: normalize-pools | find-run-id | extract-fields | classify`,
  );
}

const isDirectExecution =
  process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href;

if (isDirectExecution) {
  try {
    main();
  } catch (err) {
    console.error(`ERROR: ${err instanceof Error ? err.message : String(err)}`);
    process.exit(1);
  }
}

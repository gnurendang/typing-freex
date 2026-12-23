#!/usr/bin/env node
/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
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
 * Pure zero-dependency JSON & pool-list helper for macOS isolated worker orchestration.
 * Zero network calls. Single Source of Truth shared by `run-macos-pool-fallback.sh`
 * and unit tests (`tests/unit/ci-macos-fallback.test.ts`).
 *
 * CLI usage:
 *   node scripts/ci/lib/macos-worker-json.mjs normalize-pools "<csv>"
 *   node scripts/ci/lib/macos-worker-json.mjs find-run-id <list_json_path> <attempt_id>
 *   node scripts/ci/lib/macos-worker-json.mjs extract-fields <run_json_path>
 */

import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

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
 * Extracts normalized single-line key/value fields from `gh run view --json status,conclusion,url,jobs`.
 * @param {unknown} run
 * @returns {{ status: string, conclusion: string, url: string, jobId: string, runnerName: string }}
 */
export function extractRunFields(run) {
  const obj = run && typeof run === 'object' ? run : {};
  const jobs = Array.isArray(obj.jobs) ? obj.jobs : [];
  const firstJob = jobs.length > 0 ? jobs[0] : null;
  return {
    status: String(obj.status ?? '').toLowerCase(),
    conclusion: String(obj.conclusion ?? '').toLowerCase(),
    url: String(obj.url ?? ''),
    jobId: String(firstJob?.databaseId ?? firstJob?.id ?? ''),
    runnerName: String(firstJob?.runner_name ?? firstJob?.runnerName ?? '').trim(),
  };
}

function readJsonFile(filePath, fallback) {
  const raw = fs.readFileSync(filePath, 'utf8').trim();
  if (!raw) return fallback;
  return JSON.parse(raw);
}

function main() {
  const [cmd, arg1, arg2] = process.argv.slice(2);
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
    process.stdout.write(`RUNNER_NAME=${fields.runnerName}\n`);
    return;
  }
  throw new Error(`Unknown command '${cmd ?? ''}'. Expected: normalize-pools | find-run-id | extract-fields`);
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

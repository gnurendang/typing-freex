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

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  classifyWorkerOutcome,
  extractRunFields,
  findWorkerRunId,
  normalizePoolsCsv,
} from '../../scripts/ci/lib/macos-worker-json.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CLASSIFY_SCRIPT = path.join(ROOT, 'scripts/ci/classify-macos-worker.sh');
const FALLBACK_SCRIPT = path.join(ROOT, 'scripts/ci/run-macos-pool-fallback.sh');
const ATTACH_SCRIPT = path.join(ROOT, 'scripts/ci/attach-release-assets.sh');

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-ci-macos-'));
  tempDirs.push(dir);
  return dir;
}

function buildTestEnv(overrides: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv {
  return {
    ...process.env,
    GITHUB_STEP_SUMMARY: '',
    GITHUB_OUTPUT: '',
    GITHUB_ENV: '',
    ...overrides,
  };
}

function parseKv(output: string): Record<string, string> {
  const result: Record<string, string> = {};
  for (const rawLine of output.split(/\r?\n/)) {
    const idx = rawLine.indexOf('=');
    if (idx > 0) {
      result[rawLine.slice(0, idx)] = rawLine.slice(idx + 1);
    }
  }
  return result;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('classify-macos-worker.sh (pure classifier)', () => {
  it('classifies exact GitHub Run 51211393660 broker cancellation as runner_unavailable', () => {
    const dir = makeTempDir();
    const runFile = path.join(dir, 'run.json');
    const annFile = path.join(dir, 'annotations.json');

    fs.writeFileSync(
      runFile,
      JSON.stringify({
        status: 'completed',
        conclusion: 'cancelled',
        url: 'https://github.com/gnurendang/typing-freex/actions/runs/51211393660',
        jobs: [
          {
            databaseId: 158181494888,
            conclusion: 'cancelled',
            runner_name: '',
            steps: [],
          },
        ],
      }),
    );

    fs.writeFileSync(
      annFile,
      JSON.stringify([
        {
          annotation_level: 'failure',
          message: 'The job was not acquired by Runner of type hosted even after multiple attempts',
        },
      ]),
    );

    const out = execFileSync('bash', [CLASSIFY_SCRIPT, '--run-json', runFile, '--annotations-json', annFile], {
      encoding: 'utf8',
    });
    const kv = parseKv(out);
    expect(kv.STATUS).toBe('runner_unavailable');
    expect(kv.REASON).toContain('not acquired by Runner of type hosted');
  });

  it('classifies cancelled 0-step job without annotations as runner_unavailable', () => {
    const dir = makeTempDir();
    const runFile = path.join(dir, 'run.json');
    fs.writeFileSync(
      runFile,
      JSON.stringify({
        status: 'completed',
        conclusion: 'cancelled',
        jobs: [{ databaseId: 1, conclusion: 'cancelled', runner_name: '', steps: [] }],
      }),
    );

    const out = execFileSync('bash', [CLASSIFY_SCRIPT, '--run-json', runFile], { encoding: 'utf8' });
    const kv = parseKv(out);
    expect(kv.STATUS).toBe('runner_unavailable');
  });

  it('classifies succeeded worker run as success', () => {
    const dir = makeTempDir();
    const runFile = path.join(dir, 'run.json');
    fs.writeFileSync(
      runFile,
      JSON.stringify({
        status: 'completed',
        conclusion: 'success',
        jobs: [
          {
            databaseId: 158189907616,
            conclusion: 'success',
            runner_name: 'GitHub Actions 1000000247',
            steps: [{ name: 'Build macOS dual-target DMGs', conclusion: 'success' }],
          },
        ],
      }),
    );

    const out = execFileSync('bash', [CLASSIFY_SCRIPT, '--run-json', runFile], { encoding: 'utf8' });
    expect(parseKv(out).STATUS).toBe('success');
  });

  it('classifies real build failure after steps ran as build_failure (fail-fast)', () => {
    const dir = makeTempDir();
    const runFile = path.join(dir, 'run.json');
    fs.writeFileSync(
      runFile,
      JSON.stringify({
        status: 'completed',
        conclusion: 'failure',
        jobs: [
          {
            databaseId: 2,
            conclusion: 'failure',
            runner_name: 'GitHub Actions 1000000999',
            steps: [
              { name: 'Checkout repository', conclusion: 'success' },
              { name: 'Build macOS dual-target DMGs', conclusion: 'failure' },
            ],
          },
        ],
      }),
    );

    const out = execFileSync('bash', [CLASSIFY_SCRIPT, '--run-json', runFile], { encoding: 'utf8' });
    const kv = parseKv(out);
    expect(kv.STATUS).toBe('build_failure');
    expect(kv.REASON).toContain('Build macOS dual-target DMGs');
  });

  it('classifies mid-execution cancellation as cancelled_user', () => {
    const dir = makeTempDir();
    const runFile = path.join(dir, 'run.json');
    fs.writeFileSync(
      runFile,
      JSON.stringify({
        status: 'completed',
        conclusion: 'cancelled',
        jobs: [
          {
            databaseId: 3,
            conclusion: 'cancelled',
            runner_name: 'GitHub Actions 1000000888',
            steps: [{ name: 'Build macOS dual-target DMGs', conclusion: 'cancelled' }],
          },
        ],
      }),
    );

    const out = execFileSync('bash', [CLASSIFY_SCRIPT, '--run-json', runFile], { encoding: 'utf8' });
    expect(parseKv(out).STATUS).toBe('cancelled_user');
  });

  it('classifies real gh run view projections (NO runner_name field) accurately for build_failure, cancelled_user, and timeout', () => {
    const dir = makeTempDir();

    // Real gh run view --json status,conclusion,url,jobs omits runner_name/runnerName.
    const buildFailFile = path.join(dir, 'cli-build-fail.json');
    fs.writeFileSync(
      buildFailFile,
      JSON.stringify({
        status: 'completed',
        conclusion: 'failure',
        url: 'https://github.com/gnurendang/typing-freex/actions/runs/52868582533',
        jobs: [
          {
            databaseId: 163667974091,
            name: 'macOS Worker (Dual-Target)',
            status: 'completed',
            conclusion: 'failure',
            steps: [
              { name: 'Set up job', status: 'completed', conclusion: 'success', number: 1 },
              { name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'failure', number: 4 },
            ],
          },
        ],
      }),
    );
    const buildFailKv = parseKv(
      execFileSync('bash', [CLASSIFY_SCRIPT, '--run-json', buildFailFile], { encoding: 'utf8' }),
    );
    expect(buildFailKv.STATUS).toBe('build_failure');
    expect(buildFailKv.REASON).toContain('Build macOS dual-target DMGs');

    const cancelledAfterStart = classifyWorkerOutcome({
      run: {
        status: 'completed',
        conclusion: 'cancelled',
        jobs: [
          {
            databaseId: 163667974091,
            status: 'completed',
            conclusion: 'cancelled',
            steps: [{ name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'cancelled' }],
          },
        ],
      },
    });
    expect(cancelledAfterStart.status).toBe('cancelled_user');

    const timedOutAfterStart = classifyWorkerOutcome({
      run: {
        status: 'in_progress',
        conclusion: '',
        jobs: [
          {
            databaseId: 163667974091,
            status: 'in_progress',
            conclusion: '',
            steps: [
              { name: 'Set up job', status: 'completed', conclusion: 'success' },
              { name: 'Build macOS dual-target DMGs', status: 'in_progress', conclusion: '' },
            ],
          },
        ],
      },
      timedOut: true,
    });
    expect(timedOutAfterStart.status).toBe('timeout');

    const queuedTimeout = classifyWorkerOutcome({
      run: {
        status: 'queued',
        conclusion: '',
        jobs: [{ databaseId: 163667939279, status: 'queued', conclusion: '', steps: [] }],
      },
      timedOut: true,
    });
    expect(queuedTimeout.status).toBe('runner_unavailable');
  });
});

function writeMockGh(
  dir: string,
  scenario:
    | 'failover_success'
    | 'build_fail_fast'
    | 'all_unavailable'
    | 'hedged_first_acquired'
    | 'hedged_three_down_one_wins'
    | 'hedged_build_fail_cancels_all'
    | 'hedged_wave2_recovers',
): string {
  const ghPath = path.join(dir, 'mock-gh');
  const stateFile = path.join(dir, 'state.json');
  fs.writeFileSync(stateFile, JSON.stringify({ dispatches: [], cancels: [], polls: 0 }));

  const script = `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
const statePath = ${JSON.stringify(stateFile)};
const scenario = ${JSON.stringify(scenario)};
const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));

if (args[0] === 'workflow' && args[1] === 'run') {
  let runner = '';
  let attemptId = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-f' && args[i + 1]) {
      const pair = args[i + 1];
      if (pair.startsWith('runner_label=')) runner = pair.slice('runner_label='.length);
      if (pair.startsWith('attempt_id=')) attemptId = pair.slice('attempt_id='.length);
    }
  }
  const runId = 900000 + state.dispatches.length + 1;
  state.dispatches.push({ runId, runner, attemptId, views: 0 });
  fs.writeFileSync(statePath, JSON.stringify(state));
  process.exit(0);
}

if (args[0] === 'run' && args[1] === 'list') {
  const list = state.dispatches.map((d) => ({
    databaseId: d.runId,
    displayTitle: \`macOS Build Worker [\${d.attemptId}] (\${d.runner})\`,
    status: 'queued',
    conclusion: '',
    url: \`https://example.test/runs/\${d.runId}\`,
  }));
  process.stdout.write(JSON.stringify(list));
  process.exit(0);
}

if (args[0] === 'run' && args[1] === 'view') {
  const runId = Number(args[2]);
  const dispatch = state.dispatches.find((d) => d.runId === runId);
  const idx = state.dispatches.indexOf(dispatch);
  dispatch.views = (dispatch.views || 0) + 1;
  fs.writeFileSync(statePath, JSON.stringify(state));

  if (scenario === 'hedged_first_acquired') {
    // Matches real gh run view --json status,conclusion,url,jobs output (NO runner_name field).
    if (idx === 1 && dispatch.views === 1) {
      process.stdout.write(JSON.stringify({
        status: 'in_progress',
        conclusion: '',
        url: \`https://example.test/runs/\${runId}\`,
        jobs: [{
          databaseId: runId * 10,
          name: 'macOS Worker (Dual-Target)',
          status: 'in_progress',
          conclusion: '',
          steps: [
            { name: 'Set up job', status: 'completed', conclusion: 'success', number: 1 },
            { name: 'Checkout repository', status: 'in_progress', conclusion: '', number: 2 },
          ],
        }],
      }));
      process.exit(0);
    }
    if (idx === 1 && dispatch.views >= 2) {
      process.stdout.write(JSON.stringify({
        status: 'completed',
        conclusion: 'success',
        url: \`https://example.test/runs/\${runId}\`,
        jobs: [{
          databaseId: runId * 10,
          name: 'macOS Worker (Dual-Target)',
          status: 'completed',
          conclusion: 'success',
          steps: [{ name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'success', number: 4 }],
        }],
      }));
      process.exit(0);
    }
    process.stdout.write(JSON.stringify({
      status: 'queued',
      conclusion: '',
      url: \`https://example.test/runs/\${runId}\`,
      jobs: [{ databaseId: runId * 10, name: 'macOS Worker (Dual-Target)', status: 'queued', conclusion: '', steps: [] }],
    }));
    process.exit(0);
  }

  if (scenario === 'hedged_three_down_one_wins') {
    if (idx === 3) {
      process.stdout.write(JSON.stringify({
        status: 'completed',
        conclusion: 'success',
        url: \`https://example.test/runs/\${runId}\`,
        jobs: [{ databaseId: runId * 10, status: 'completed', conclusion: 'success', steps: [{ name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'success' }] }],
      }));
      process.exit(0);
    }
    process.stdout.write(JSON.stringify({
      status: 'completed',
      conclusion: 'cancelled',
      url: \`https://example.test/runs/\${runId}\`,
      jobs: [{ databaseId: runId * 10, status: 'completed', conclusion: 'cancelled', steps: [] }],
    }));
    process.exit(0);
  }

  if (scenario === 'hedged_build_fail_cancels_all') {
    if (idx === 0) {
      process.stdout.write(JSON.stringify({
        status: 'completed',
        conclusion: 'failure',
        url: \`https://example.test/runs/\${runId}\`,
        jobs: [{ databaseId: runId * 10, status: 'completed', conclusion: 'failure', steps: [{ name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'failure' }] }],
      }));
      process.exit(0);
    }
    process.stdout.write(JSON.stringify({
      status: 'queued',
      conclusion: '',
      url: \`https://example.test/runs/\${runId}\`,
      jobs: [{ databaseId: runId * 10, status: 'queued', conclusion: '', steps: [] }],
    }));
    process.exit(0);
  }

  if (scenario === 'hedged_wave2_recovers') {
    if (dispatch?.attemptId.includes('-w2-') && dispatch.runner === 'macos-26') {
      process.stdout.write(JSON.stringify({
        status: 'completed',
        conclusion: 'success',
        url: \`https://example.test/runs/\${runId}\`,
        jobs: [{ databaseId: runId * 10, status: 'completed', conclusion: 'success', steps: [{ name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'success' }] }],
      }));
      process.exit(0);
    }
    process.stdout.write(JSON.stringify({
      status: 'completed',
      conclusion: 'cancelled',
      url: \`https://example.test/runs/\${runId}\`,
      jobs: [{ databaseId: runId * 10, status: 'completed', conclusion: 'cancelled', steps: [] }],
    }));
    process.exit(0);
  }

  let conclusion = 'cancelled';
  let steps = [];

  if (scenario === 'failover_success' && idx === 1) {
    conclusion = 'success';
    steps = [{ name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'success' }];
  } else if (scenario === 'build_fail_fast' && idx === 0) {
    conclusion = 'failure';
    steps = [{ name: 'Build macOS dual-target DMGs', status: 'completed', conclusion: 'failure' }];
  }

  process.stdout.write(JSON.stringify({
    status: 'completed',
    conclusion,
    url: \`https://example.test/runs/\${runId}\`,
    jobs: [{ databaseId: runId * 10, status: 'completed', conclusion, steps }],
  }));
  process.exit(0);
}

if (args[0] === 'api') {
  const url = args[1] || '';
  if (scenario === 'failover_success' && url.includes('9000010')) {
    process.stdout.write(JSON.stringify([
      { annotation_level: 'failure', message: 'The job was not acquired by Runner of type hosted even after multiple attempts' },
    ]));
  } else if (scenario === 'all_unavailable' || (scenario === 'hedged_three_down_one_wins' && !url.includes('9000040'))) {
    process.stdout.write(JSON.stringify([
      { annotation_level: 'failure', message: 'The job was not acquired by Runner of type hosted even after multiple attempts' },
    ]));
  } else if (scenario === 'hedged_wave2_recovers') {
    process.stdout.write(JSON.stringify([
      { annotation_level: 'failure', message: 'The job was not acquired by Runner of type hosted even after multiple attempts' },
    ]));
  } else {
    process.stdout.write('[]');
  }
  process.exit(0);
}

if (args[0] === 'run' && args[1] === 'cancel') {
  state.cancels.push(Number(args[2]));
  fs.writeFileSync(statePath, JSON.stringify(state));
  process.exit(0);
}

process.exit(1);
`;
  fs.writeFileSync(ghPath, script, { mode: 0o755 });
  return ghPath;
}

describe('run-macos-pool-fallback.sh (orchestrator)', () => {
  it('supports --dry-run and skips empty custom runner labels', () => {
    const out = execFileSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'abc123',
        '--pools',
        'macos-15-intel,macos-26-intel,macos-15,macos-26,',
        '--dry-run',
      ],
      { encoding: 'utf8' },
    );
    const kv = parseKv(out);
    expect(kv.DRY_RUN).toBe('true');
    expect(kv.STRATEGY).toBe('hedged');
    expect(kv.MAX_PARALLEL).toBe('4');
    expect(kv.CACHE_PREFIX).toBe('macos-pool-shared');
    expect(kv.POOL_COUNT).toBe('4');
    expect(kv.POOL_1).toBe('macos-15-intel');
    expect(kv.POOL_4).toBe('macos-26');
  });

  it('accepts --wave-cooldown-seconds 0 and rejects negative or non-numeric values fail-fast', () => {
    const okRes = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'abc123',
        '--pools',
        'macos-15-intel',
        '--wave-cooldown-seconds',
        '0',
        '--dry-run',
      ],
      { encoding: 'utf8' },
    );
    expect(okRes.status).toBe(0);
    expect(parseKv(okRes.stdout).WAVE_COOLDOWN_SECONDS).toBe('0');

    for (const badValue of ['-1', 'abc']) {
      const badRes = spawnSync(
        'bash',
        [
          FALLBACK_SCRIPT,
          '--repo',
          'gnurendang/typing-freex',
          '--dispatch-ref',
          'main',
          '--target-ref',
          'abc123',
          '--pools',
          'macos-15-intel',
          '--wave-cooldown-seconds',
          badValue,
          '--dry-run',
        ],
        { encoding: 'utf8' },
      );
      expect(badRes.status).toBe(1);
      expect(badRes.stderr).toContain('--wave-cooldown-seconds must be an integer >= 0');
    }
  });

  it('hedged mode races pools, locks first acquired runner, cancels losers, and exits 0', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'hedged_first_acquired');
    const stateFile = path.join(dir, 'state.json');
    const outputFile = path.join(dir, 'github_output.txt');
    const activeFile = path.join(dir, 'active.ids');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--pools',
        'macos-15-intel,macos-26-intel,macos-15,macos-26',
        '--strategy',
        'hedged',
        '--max-parallel',
        '4',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
        '--active-run-file',
        activeFile,
        '--github-output',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_OUTPUT: outputFile, GITHUB_RUN_ID: '801', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(0);
    const outputs = parseKv(fs.readFileSync(outputFile, 'utf8'));
    expect(outputs.built).toBe('true');
    expect(outputs.winning_runner).toBe('macos-26-intel');
    expect(outputs.worker_run_id).toBe('900002');
    expect(fs.existsSync(activeFile)).toBe(false);

    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as {
      dispatches: unknown[];
      cancels: number[];
    };
    expect(state.dispatches).toHaveLength(4);
    expect(state.cancels.sort()).toEqual([900001, 900003, 900004]);
  });

  it('hedged mode survives 3 broker-unavailable pools when the 4th succeeds', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'hedged_three_down_one_wins');
    const outputFile = path.join(dir, 'github_output.txt');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--pools',
        'macos-15-intel,macos-26-intel,macos-15,macos-26',
        '--strategy',
        'hedged',
        '--max-parallel',
        '4',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
        '--github-output',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_OUTPUT: outputFile, GITHUB_RUN_ID: '802', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(0);
    const outputs = parseKv(fs.readFileSync(outputFile, 'utf8'));
    expect(outputs.built).toBe('true');
    expect(outputs.winning_runner).toBe('macos-26');
    expect(outputs.worker_run_id).toBe('900004');
  });

  it('hedged mode fails fast on real build_failure and cancels all other active pools', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'hedged_build_fail_cancels_all');
    const stateFile = path.join(dir, 'state.json');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--pools',
        'macos-15-intel,macos-26-intel,macos-15,macos-26',
        '--strategy',
        'hedged',
        '--max-parallel',
        '4',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_RUN_ID: '803', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(1);
    expect(res.stdout).toContain('::error::');
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as { cancels: number[] };
    expect(state.cancels.sort()).toEqual([900002, 900003, 900004]);
  });

  it('fails over from broker-cancelled Pool 1 to Pool 2 in sequential mode and exits 0 with warning only', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'failover_success');
    const summaryFile = path.join(dir, 'summary.md');
    const outputFile = path.join(dir, 'github_output.txt');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--version',
        '0.1.5',
        '--pools',
        'macos-15-intel,macos-26-intel,macos-15,macos-26,',
        '--strategy',
        'sequential',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
        '--summary-file',
        summaryFile,
        '--github-output',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_OUTPUT: outputFile, GITHUB_RUN_ID: '777', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(0);
    expect(res.stdout).toContain('::warning::');
    expect(res.stdout).not.toContain('::error::');

    const outputs = parseKv(fs.readFileSync(outputFile, 'utf8'));
    expect(outputs.built).toBe('true');
    expect(outputs.winning_runner).toBe('macos-26-intel');
    expect(outputs.worker_run_id).toBe('900002');

    const summary = fs.readFileSync(summaryFile, 'utf8');
    expect(summary).toContain('runner_unavailable');
    expect(summary).toContain('macos-26-intel');
    expect(summary).toContain('success');
  });

  it('fails fast on real build_failure without wasting remaining pools', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'build_fail_fast');
    const stateFile = path.join(dir, 'state.json');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--pools',
        'macos-15-intel,macos-26-intel,macos-15,macos-26',
        '--strategy',
        'sequential',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_RUN_ID: '778', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(1);
    expect(res.stdout).toContain('::error::');
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as { dispatches: unknown[] };
    expect(state.dispatches).toHaveLength(1);
  });

  it('exhausts all pools cleanly and exits 1 when every pool is unavailable', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'all_unavailable');
    const stateFile = path.join(dir, 'state.json');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--pools',
        'macos-15-intel,macos-26-intel',
        '--strategy',
        'sequential',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_RUN_ID: '779', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(1);
    expect(res.stdout).toContain('All 2 macOS runner pool(s)');
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as { dispatches: unknown[] };
    expect(state.dispatches).toHaveLength(2);
  });

  it('soft-fails with exit 0, warning, and macos_status=runner_unavailable when --allow-unavailable true', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'all_unavailable');
    const outputFile = path.join(dir, 'github_output.txt');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--version',
        '0.1.6',
        '--pools',
        'macos-15-intel,macos-26-intel,macos-15,macos-26,',
        '--strategy',
        'hedged',
        '--max-parallel',
        '4',
        '--max-waves',
        '1',
        '--allow-unavailable',
        'true',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
        '--github-output',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_OUTPUT: outputFile, GITHUB_RUN_ID: '810', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(0);
    expect(res.stdout).toContain('::warning::');
    expect(res.stdout).not.toContain('macos-26,)');
    expect(res.stdout).toContain('attach_to_tag=v0.1.6');
    const outputs = parseKv(fs.readFileSync(outputFile, 'utf8'));
    expect(outputs.built).toBe('false');
    expect(outputs.macos_status).toBe('runner_unavailable');
  });

  it('retries across bounded waves on runner_unavailable and succeeds on wave 2', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'hedged_wave2_recovers');
    const outputFile = path.join(dir, 'github_output.txt');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--version',
        '0.1.6',
        '--pools',
        'macos-15-intel,macos-26',
        '--strategy',
        'hedged',
        '--max-parallel',
        '2',
        '--max-waves',
        '2',
        '--wave-cooldown-seconds',
        '0',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
        '--github-output',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_OUTPUT: outputFile, GITHUB_RUN_ID: '811', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(0);
    const outputs = parseKv(fs.readFileSync(outputFile, 'utf8'));
    expect(outputs.built).toBe('true');
    expect(outputs.macos_status).toBe('success');
    expect(outputs.winning_runner).toBe('macos-26');
  });

  it('does NOT retry wave 2 when wave 1 fails with real build_failure', () => {
    const dir = makeTempDir();
    const ghBin = writeMockGh(dir, 'hedged_build_fail_cancels_all');
    const stateFile = path.join(dir, 'state.json');

    const res = spawnSync(
      'bash',
      [
        FALLBACK_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--dispatch-ref',
        'main',
        '--target-ref',
        'f204f1d',
        '--pools',
        'macos-15-intel,macos-26-intel',
        '--strategy',
        'hedged',
        '--max-parallel',
        '2',
        '--max-waves',
        '2',
        '--wave-cooldown-seconds',
        '0',
        '--stagger-seconds',
        '0',
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
      ],
      {
        encoding: 'utf8',
        env: buildTestEnv({ GH_BIN: ghBin, GITHUB_RUN_ID: '812', GITHUB_RUN_ATTEMPT: '1' }),
      },
    );

    expect(res.status).toBe(1);
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as { dispatches: unknown[] };
    expect(state.dispatches).toHaveLength(2);
  });
});

describe('lib/macos-worker-json.mjs (pure helper)', () => {
  it('normalizes trailing commas, whitespace, and duplicates while preserving priority order', () => {
    expect(normalizePoolsCsv(' macos-15-intel , macos-26-intel, macos-15-intel, , macos-15 ,')).toEqual([
      'macos-15-intel',
      'macos-26-intel',
      'macos-15',
    ]);
  });

  it('finds run ID by attempt token and extracts normalized runner fields', () => {
    const runs = [
      { databaseId: 111, displayTitle: 'macOS Build Worker [other] (macos-15)' },
      { databaseId: 222, displayTitle: 'macOS Build Worker [999-1-w2-p2] (macos-26)' },
    ];
    expect(findWorkerRunId(runs, '999-1-w2-p2')).toBe('222');
    expect(findWorkerRunId(runs, 'missing')).toBe('');

    expect(
      extractRunFields({
        status: 'IN_PROGRESS',
        conclusion: '',
        url: 'https://example.test/runs/222',
        jobs: [{ databaseId: 2220, status: 'in_progress', runner_name: 'MacCloud-26' }],
      }),
    ).toEqual({
      status: 'in_progress',
      conclusion: '',
      url: 'https://example.test/runs/222',
      jobId: '2220',
      jobStatus: 'in_progress',
      runnerName: 'MacCloud-26',
      hasExecutedSteps: false,
      runnerAcquired: true,
    });

    // Real `gh run view --json status,conclusion,url,jobs` projection (no runner_name field)
    expect(
      extractRunFields({
        status: 'IN_PROGRESS',
        conclusion: '',
        url: 'https://example.test/runs/333',
        jobs: [
          {
            databaseId: 3330,
            status: 'in_progress',
            steps: [{ name: 'Set up job', status: 'completed', conclusion: 'success' }],
          },
        ],
      }),
    ).toEqual({
      status: 'in_progress',
      conclusion: '',
      url: 'https://example.test/runs/333',
      jobId: '3330',
      jobStatus: 'in_progress',
      runnerName: '',
      hasExecutedSteps: true,
      runnerAcquired: true,
    });

    expect(
      extractRunFields({
        status: 'QUEUED',
        conclusion: '',
        url: 'https://example.test/runs/444',
        jobs: [{ databaseId: 4440, status: 'queued', steps: [] }],
      }),
    ).toEqual({
      status: 'queued',
      conclusion: '',
      url: 'https://example.test/runs/444',
      jobId: '4440',
      jobStatus: 'queued',
      runnerName: '',
      hasExecutedSteps: false,
      runnerAcquired: false,
    });
  });
});

describe('attach-release-assets.sh (atomic late DMG attacher)', () => {
  it('merges macOS DMGs with existing release assets, refreshes checksums & notes, and uploads with --clobber', () => {
    const dir = makeTempDir();
    const incomingDir = path.join(dir, 'incoming');
    const logFile = path.join(dir, 'gh-calls.json');
    fs.mkdirSync(path.join(incomingDir, 'raw-artifacts-macos-arm64'), { recursive: true });
    fs.mkdirSync(path.join(incomingDir, 'raw-artifacts-macos-x86_64'), { recursive: true });
    fs.writeFileSync(path.join(incomingDir, 'raw-artifacts-macos-arm64', 'Typing FreeX_0.1.6_aarch64.dmg'), 'arm64-dmg-bytes');
    fs.writeFileSync(path.join(incomingDir, 'raw-artifacts-macos-x86_64', 'Typing FreeX_0.1.6_x64.dmg'), 'x64-dmg-bytes');
    fs.writeFileSync(logFile, '[]');

    const mockGh = path.join(dir, 'mock-gh-release');
    fs.writeFileSync(
      mockGh,
      `#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const args = process.argv.slice(2);
const logPath = ${JSON.stringify(logFile)};
const calls = JSON.parse(fs.readFileSync(logPath, 'utf8'));
calls.push(args);
fs.writeFileSync(logPath, JSON.stringify(calls));
if (args[0] === 'release' && args[1] === 'view') process.exit(0);
if (args[0] === 'release' && args[1] === 'download') {
  const dIdx = args.indexOf('--dir');
  const outDir = args[dIdx + 1];
  fs.writeFileSync(path.join(outDir, 'TypingFreeX-0.1.6-gnu-linux-x86_64.AppImage'), 'linux-appimage');
  fs.writeFileSync(path.join(outDir, 'SHA256SUMS.txt'), 'stale');
  process.exit(0);
}
if (args[0] === 'release' && args[1] === 'upload') process.exit(0);
if (args[0] === 'release' && args[1] === 'edit') {
  const nIdx = args.indexOf('--notes-file');
  const body = fs.readFileSync(args[nIdx + 1], 'utf8');
  if (!body.includes('TypingFreeX-0.1.6-macos-arm64.dmg') || !body.includes('TypingFreeX-0.1.6-gnu-linux-x86_64.AppImage')) {
    process.exit(2);
  }
  if (body.includes('Partial build notice')) {
    process.exit(3);
  }
  process.exit(0);
}
process.exit(1);
`,
      { mode: 0o755 },
    );

    const res = spawnSync(
      'bash',
      [
        ATTACH_SCRIPT,
        '--repo',
        'gnurendang/typing-freex',
        '--tag',
        'v0.1.6',
        '--version',
        '0.1.6',
        '--incoming-dir',
        incomingDir,
      ],
      { encoding: 'utf8', env: buildTestEnv({ GH_BIN: mockGh }) },
    );

    expect(res.status).toBe(0);
    const calls = JSON.parse(fs.readFileSync(logFile, 'utf8')) as string[][];
    const uploadCall = calls.find((c) => c[0] === 'release' && c[1] === 'upload');
    expect(uploadCall).toBeDefined();
    expect(uploadCall).toContain('--clobber');
    expect(uploadCall?.some((a) => a.endsWith('TypingFreeX-0.1.6-macos-arm64.dmg'))).toBe(true);
    expect(uploadCall?.some((a) => a.endsWith('SHA256SUMS.txt'))).toBe(true);
    expect(uploadCall?.some((a) => a.endsWith('SHA512SUMS.txt'))).toBe(true);
  });
});

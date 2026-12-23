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

import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

const ROOT = path.resolve(import.meta.dirname, '../..');
const CLASSIFY_SCRIPT = path.join(ROOT, 'scripts/ci/classify-macos-worker.sh');
const FALLBACK_SCRIPT = path.join(ROOT, 'scripts/ci/run-macos-pool-fallback.sh');

const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tf-ci-macos-'));
  tempDirs.push(dir);
  return dir;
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
});

function writeMockGh(dir: string, scenario: 'failover_success' | 'build_fail_fast' | 'all_unavailable'): string {
  const ghPath = path.join(dir, 'mock-gh');
  const stateFile = path.join(dir, 'state.json');
  fs.writeFileSync(stateFile, JSON.stringify({ dispatches: [] }));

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
  state.dispatches.push({ runId, runner, attemptId });
  fs.writeFileSync(statePath, JSON.stringify(state));
  process.exit(0);
}

if (args[0] === 'run' && args[1] === 'list') {
  const list = state.dispatches.map((d) => ({
    databaseId: d.runId,
    displayTitle: \`macOS Build Worker [\${d.attemptId}] (\${d.runner})\`,
    status: 'completed',
    conclusion: 'completed',
    url: \`https://example.test/runs/\${d.runId}\`,
  }));
  process.stdout.write(JSON.stringify(list));
  process.exit(0);
}

if (args[0] === 'run' && args[1] === 'view') {
  const runId = Number(args[2]);
  const dispatch = state.dispatches.find((d) => d.runId === runId);
  const idx = state.dispatches.indexOf(dispatch);
  let conclusion = 'cancelled';
  let runnerName = '';
  let steps = [];

  if (scenario === 'failover_success' && idx === 1) {
    conclusion = 'success';
    runnerName = 'GitHub Actions mock-intel-26';
    steps = [{ name: 'Build macOS dual-target DMGs', conclusion: 'success' }];
  } else if (scenario === 'build_fail_fast' && idx === 0) {
    conclusion = 'failure';
    runnerName = 'GitHub Actions mock-intel-15';
    steps = [{ name: 'Build macOS dual-target DMGs', conclusion: 'failure' }];
  }

  process.stdout.write(JSON.stringify({
    status: 'completed',
    conclusion,
    url: \`https://example.test/runs/\${runId}\`,
    jobs: [{ databaseId: runId * 10, conclusion, runner_name: runnerName, steps }],
  }));
  process.exit(0);
}

if (args[0] === 'api') {
  const url = args[1] || '';
  if (scenario === 'failover_success' && url.includes('9000010')) {
    process.stdout.write(JSON.stringify([
      { annotation_level: 'failure', message: 'The job was not acquired by Runner of type hosted even after multiple attempts' },
    ]));
  } else if (scenario === 'all_unavailable') {
    process.stdout.write(JSON.stringify([
      { annotation_level: 'failure', message: 'The job was not acquired by Runner of type hosted even after multiple attempts' },
    ]));
  } else {
    process.stdout.write('[]');
  }
  process.exit(0);
}

if (args[0] === 'run' && args[1] === 'cancel') {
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
    expect(kv.POOL_COUNT).toBe('4');
    expect(kv.POOL_1).toBe('macos-15-intel');
    expect(kv.POOL_4).toBe('macos-26');
  });

  it('fails over from broker-cancelled Pool 1 to Pool 2 and exits 0 with warning only', () => {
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
        env: { ...process.env, GH_BIN: ghBin, GITHUB_OUTPUT: outputFile, GITHUB_RUN_ID: '777', GITHUB_RUN_ATTEMPT: '1' },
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
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
      ],
      {
        encoding: 'utf8',
        env: { ...process.env, GH_BIN: ghBin, GITHUB_RUN_ID: '778', GITHUB_RUN_ATTEMPT: '1' },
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
        '--poll-interval-seconds',
        '0',
        '--discovery-timeout-seconds',
        '5',
        '--pool-timeout-seconds',
        '5',
      ],
      {
        encoding: 'utf8',
        env: { ...process.env, GH_BIN: ghBin, GITHUB_RUN_ID: '779', GITHUB_RUN_ATTEMPT: '1' },
      },
    );

    expect(res.status).toBe(1);
    expect(res.stdout).toContain('All 2 macOS runner pool(s)');
    const state = JSON.parse(fs.readFileSync(stateFile, 'utf8')) as { dispatches: unknown[] };
    expect(state.dispatches).toHaveLength(2);
  });
});

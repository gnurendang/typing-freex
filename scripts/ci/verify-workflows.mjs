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
 * Static CI/CD Workflow & UNIX Pipe Contract Verifier.
 * Zero external dependencies. Enforces anti-regression invariants across
 * .github/workflows/, .github/actions/, .forgejo/workflows/, and scripts/ci/.
 *
 * Usage:
 *   node scripts/ci/verify-workflows.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  findReusablePermissionEscalations,
  getPermissionRank,
  parseWorkflowPermissions,
} from './lib/workflow-permissions.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

const errors = [];
const passed = [];

function check(cond, okMsg, errMsg) {
  if (cond) {
    passed.push(okMsg);
  } else {
    errors.push(errMsg);
  }
}

function listYamlFiles(dirRel) {
  const fullDir = path.join(ROOT, dirRel);
  if (!fs.existsSync(fullDir)) return [];
  return fs
    .readdirSync(fullDir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && (entry.name.endsWith('.yml') || entry.name.endsWith('.yaml')))
    .map((entry) => path.join(dirRel, entry.name))
    .sort();
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

// 1. Verify required CI scripts exist & carry AGPL-3.0 header
const requiredScripts = [
  'scripts/ci/resolve-release.sh',
  'scripts/ci/verify-release-version.sh',
  'scripts/ci/configure-build-env.sh',
  'scripts/ci/install-gnu-linux-deps.sh',
  'scripts/ci/install-windows-deps.sh',
  'scripts/ci/collect-build-meta.sh',
  'scripts/ci/retry.sh',
  'scripts/ci/sanitize-appimage.sh',
  'scripts/ci/verify-package.sh',
  'scripts/ci/verify-dist.mjs',
  'scripts/ci/resolve-rust-deps.sh',
  'scripts/ci/run-quality-gate.sh',
  'scripts/ci/build-gnu-linux.sh',
  'scripts/ci/build-windows.sh',
  'scripts/ci/build-macos.sh',
  'scripts/ci/compile-macos-icon.sh',
  'scripts/ci/classify-macos-worker.sh',
  'scripts/ci/lib/macos-worker-json.mjs',
  'scripts/ci/lib/workflow-permissions.mjs',
  'scripts/ci/run-macos-pool-fallback.sh',
  'scripts/ci/attach-release-assets.sh',
  'scripts/ci/build-flatpak.sh',
  'scripts/ci/verify-flatpak-preflight.sh',
  'scripts/ci/check-license.sh',
  'scripts/ci/rename-artifacts.sh',
  'scripts/ci/generate-checksums.sh',
  'scripts/ci/lib/minisign-sig.mjs',
  'scripts/ci/verify-updater-sig.mjs',
  'scripts/ci/generate-updater-manifest.mjs',
  'scripts/ci/sign-checksums.sh',
  'scripts/ci/generate-release-notes.sh',
  'scripts/ci/extract-changelog.sh',
  'scripts/ci/publish-forgejo-release.sh',
  'scripts/ci/verify-workflows.mjs',
];

for (const scriptPath of requiredScripts) {
  const exists = fs.existsSync(path.join(ROOT, scriptPath));
  check(exists, `CI script present: ${scriptPath}`, `Missing required CI script: ${scriptPath}`);
  if (exists) {
    const content = readText(scriptPath);
    check(
      content.includes('GNU Affero General Public License'),
      `AGPL-3.0 header present: ${scriptPath}`,
      `Missing AGPL-3.0 header in ${scriptPath}`,
    );
  }
}

// 2. Verify GitHub composite actions
const compositeActions = [
  '.github/actions/setup-toolchain/action.yml',
  '.github/actions/build-macos-dual/action.yml',
];
for (const compositeAction of compositeActions) {
  const exists = fs.existsSync(path.join(ROOT, compositeAction));
  check(exists, `Composite action present: ${compositeAction}`, `Missing composite action: ${compositeAction}`);
  if (exists) {
    check(
      readText(compositeAction).includes('GNU Affero General Public License'),
      `AGPL-3.0 header present: ${compositeAction}`,
      `Missing AGPL-3.0 header in ${compositeAction}`,
    );
  }
}

// 3. Expected 2026 pinned major versions for GitHub Actions
const expectedGitHubActionVersions = [
  ['actions/checkout', '@v7'],
  ['actions/setup-node', '@v7'],
  ['actions/setup-go', '@v7'],
  ['actions/upload-artifact', '@v7'],
  ['actions/download-artifact', '@v8'],
  ['actions/attest', '@v4'],
  ['actions/cache', '@v6'],
  ['pnpm/action-setup', '@v6'],
  ['dtolnay/rust-toolchain', '@stable'],
  ['Swatinem/rust-cache', '@v2'],
  ['softprops/action-gh-release', '@v3'],
  ['github/codeql-action/init', '@v4'],
  ['github/codeql-action/analyze', '@v4'],
];

const githubWorkflows = listYamlFiles('.github/workflows');
check(githubWorkflows.length >= 7, `Found ${githubWorkflows.length} GitHub workflows`, 'Missing expected .github/workflows/*.yml files');

const existingCompositeActions = compositeActions.filter((actionPath) =>
  fs.existsSync(path.join(ROOT, actionPath)),
);

for (const wf of [...githubWorkflows, ...existingCompositeActions]) {
  const content = readText(wf);
  const base = path.basename(wf);

  // Manual trigger enforcement (only codeql.yml may schedule)
  if (wf.startsWith('.github/workflows/')) {
    const hasForbiddenTrigger = /^\s*(push|pull_request|pull_request_target)\s*:/m.test(content);
    check(
      !hasForbiddenTrigger,
      `Manual-only trigger verified: ${wf}`,
      `Forbidden auto-trigger (push/pull_request) in ${wf}`,
    );
    if (base !== 'codeql.yml') {
      check(
        /^\s*(workflow_dispatch|workflow_call)\s*:/m.test(content),
        `Explicit workflow_dispatch/workflow_call present: ${wf}`,
        `Missing workflow_dispatch/workflow_call in ${wf}`,
      );
    }
  }

  // Enforce PNPM only (no npm/npx/yarn invocations in run steps)
  const hasForeignPkgMgr = /^\s*(run:.*\b(npm|npx|yarn)\s+|\b(npm|npx|yarn)\s+(install|ci|run|exec)\b)/m.test(content);
  check(
    !hasForeignPkgMgr,
    `PNPM-only workflow verified: ${wf}`,
    `Forbidden npm/npx/yarn invocation detected in ${wf}`,
  );

  // Enforce 2026 action major versions
  for (const [actionName, expectedRef] of expectedGitHubActionVersions) {
    const regex = new RegExp(`uses:\\s*${actionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(@[^\\s#]+)`, 'g');
    let match;
    while ((match = regex.exec(content)) !== null) {
      check(
        match[1] === expectedRef,
        `${wf}: ${actionName}${expectedRef}`,
        `${wf}: expected ${actionName}${expectedRef}, found ${actionName}${match[1]}`,
      );
    }
  }

  // Enforce container pre-checkout ordering in gnu-linux-release.yml
  if (wf === '.github/workflows/gnu-linux-release.yml') {
    const containerBlockEnd = content.indexOf('  build-flatpak:');
    const containerJob = containerBlockEnd > 0 ? content.slice(0, containerBlockEnd) : content;
    const checkoutIdx = containerJob.indexOf('actions/checkout@v7');
    const depsIdx = containerJob.indexOf('scripts/ci/install-gnu-linux-deps.sh');
    check(
      checkoutIdx > 0 && depsIdx > checkoutIdx,
      `${wf}: container checkout precedes scripts/ci/install-gnu-linux-deps.sh`,
      `${wf}: scripts/ci/install-gnu-linux-deps.sh MUST run AFTER actions/checkout@v7 inside container job`,
    );
    const preCheckout = checkoutIdx > 0 ? containerJob.slice(0, checkoutIdx) : '';
    check(
      preCheckout.includes('git') && preCheckout.includes('ca-certificates'),
      `${wf}: container pre-checkout bootstraps git & ca-certificates`,
      `${wf}: container pre-checkout must install ca-certificates and git before actions/checkout`,
    );
    const setupToolchainIdx = containerJob.indexOf('./.github/actions/setup-toolchain');
    const verifyVerIdx = containerJob.indexOf('scripts/ci/verify-release-version.sh');
    check(
      setupToolchainIdx > 0 && (verifyVerIdx === -1 || verifyVerIdx > setupToolchainIdx),
      `${wf}: container setup-toolchain precedes verify-release-version.sh (Node available)`,
      `${wf}: setup-toolchain MUST run BEFORE verify-release-version.sh inside container job (node required)`,
    );
    check(
      containerJob.includes('NO_STRIP: "1"'),
      `${wf}: AppImage container job sets NO_STRIP: "1"`,
      `${wf}: AppImage container job must set NO_STRIP: "1" to avoid linuxdeploy strip crashes`,
    );
    const flatpakJob = containerBlockEnd > 0 ? content.slice(containerBlockEnd) : '';
    const preflightIdx = flatpakJob.indexOf('scripts/ci/verify-flatpak-preflight.sh');
    const tauriBuildIdx = flatpakJob.indexOf('pnpm tauri build --no-bundle');
    check(
      preflightIdx > 0 && tauriBuildIdx > preflightIdx,
      `${wf}: Flatpak job runs verify-flatpak-preflight.sh before Tauri release build`,
      `${wf}: Flatpak job MUST run scripts/ci/verify-flatpak-preflight.sh BEFORE pnpm tauri build --no-bundle`,
    );
  }

  // Enforce public-repo guard on actions/attest@v4 & least-privilege actions: write in release.yml
  if (wf === '.github/workflows/release.yml') {
    check(
      content.includes('github.event.repository.private == false'),
      `${wf}: actions/attest@v4 guarded for public repositories`,
      `${wf}: actions/attest@v4 must be guarded with github.event.repository.private == false`,
    );
    const macosJobStart = content.indexOf('  macos-release:');
    const publishJobStart = content.indexOf('  publish-release:');
    const macosJobBlock =
      macosJobStart > 0 && publishJobStart > macosJobStart
        ? content.slice(macosJobStart, publishJobStart)
        : '';
    const topLevelPermsBlock = content.slice(0, content.indexOf('concurrency:'));
    check(
      macosJobBlock.includes('actions: write') && !topLevelPermsBlock.includes('actions: write'),
      `${wf}: actions: write scoped strictly to macos-release job`,
      `${wf}: actions: write MUST be scoped strictly to macos-release job (not top-level permissions)`,
    );
    check(
      macosJobBlock.includes('allow_unavailable:') &&
        content.includes('pattern: raw-artifacts-*'),
      `${wf}: passes allow_unavailable to macOS and filters Stage 3 downloads to raw-artifacts-*`,
      `${wf}: must pass allow_unavailable to macos-release and filter Stage 3 download-artifact with pattern: raw-artifacts-*`,
    );
  }

  // Enforce isolated single-pool worker contract in macos-build-worker.yml
  if (wf === '.github/workflows/macos-build-worker.yml') {
    check(
      content.includes('workflow_dispatch:') && !/^\s*workflow_call\s*:/m.test(content),
      `${wf}: manual/API workflow_dispatch-only trigger`,
      `${wf}: must only declare workflow_dispatch trigger`,
    );
    check(
      content.includes('build-macos-dual') && content.includes('attempt_id'),
      `${wf}: uses build-macos-dual and embeds attempt_id correlation token`,
      `${wf}: must use ./.github/actions/build-macos-dual and embed attempt_id in run-name`,
    );
    check(
      !/\bmacos-14\b/.test(content),
      `${wf}: free of retired macos-14 runner label`,
      `${wf}: must NOT reference retired macos-14 runner label`,
    );
  }

  // Enforce isolated worker orchestrator fallback contract in macos-release.yml
  if (wf === '.github/workflows/macos-release.yml') {
    check(
      content.includes('macos_built:') && content.includes('scripts/ci/run-macos-pool-fallback.sh'),
      `${wf}: exposes macos_built output and delegates fallback to scripts/ci/run-macos-pool-fallback.sh`,
      `${wf}: must expose macos_built output and invoke scripts/ci/run-macos-pool-fallback.sh`,
    );
    check(
      content.includes('actions: write') && content.includes('macos-build-worker.yml'),
      `${wf}: declares actions: write and targets isolated macos-build-worker.yml`,
      `${wf}: must declare actions: write and dispatch macos-build-worker.yml`,
    );
    check(
      !/build-macos-(primary|fallback-)/.test(content),
      `${wf}: free of inline fallback jobs that poison parent Release conclusion`,
      `${wf}: must NOT inline build-macos-primary or build-macos-fallback-* jobs (use isolated macos-build-worker.yml)`,
    );
    check(
      !content.includes('"abandoned"') && !content.includes("'abandoned'"),
      `${wf}: free of dead 'abandoned' job result check`,
      `${wf}: must NOT check nonexistent 'abandoned' result (GitHub returns success|failure|cancelled|skipped)`,
    );
    check(
      content.includes('actions/download-artifact@v8') &&
        content.includes('run-id:') &&
        content.includes('actions/upload-artifact@v7') &&
        content.includes('overwrite: true'),
      `${wf}: downloads worker artifact by run-id and re-uploads with overwrite: true`,
      `${wf}: must download winning worker artifact via run-id and re-upload with overwrite: true`,
    );
    check(
      content.includes('if: cancelled()') && content.includes('gh run cancel'),
      `${wf}: cleans up orphaned macOS worker on orchestrator cancellation`,
      `${wf}: must cancel active worker run inside an if: cancelled() cleanup step`,
    );
    check(
      content.includes('--strategy') && content.includes('hedged') && content.includes('.macos-worker-active-run-ids'),
      `${wf}: uses hedged parallel pool racing with plural active-run-ids cleanup`,
      `${wf}: must pass --strategy hedged and clean up all IDs from .macos-worker-active-run-ids`,
    );
    check(
      content.includes('macos_status:') &&
        content.includes('allow_unavailable:') &&
        content.includes('max_waves:') &&
        !content.includes('attach-macos-assets:') &&
        !content.includes('attach_to_tag:') &&
        !content.includes('contents: write'),
      `${wf}: pure build-only macOS orchestrator (exposes macos_status/allow_unavailable/max_waves, zero contents: write)`,
      `${wf}: must expose macos_status/allow_unavailable/max_waves and MUST NOT embed attach-macos-assets or contents: write (use macos-attach-release.yml)`,
    );
    const hasAll4Pools =
      content.includes('macos-15-intel') &&
      content.includes('macos-26-intel') &&
      content.includes('macos-15') &&
      content.includes('macos-26') &&
      content.includes('custom_fallback_runner');
    check(
      hasAll4Pools,
      `${wf}: configures 4-pool fallback (macos-15-intel -> macos-26-intel -> macos-15 -> macos-26) + custom_fallback_runner`,
      `${wf}: must configure 4-pool fallback (macos-15-intel, macos-26-intel, macos-15, macos-26) and custom_fallback_runner`,
    );
    check(
      !/\bmacos-14\b/.test(content),
      `${wf}: free of retired macos-14 runner label`,
      `${wf}: must NOT reference retired macos-14 runner label`,
    );
    const hasExprInJobName = /^\s+name:\s*.*\$\{\{\s*inputs\./m.test(content);
    check(
      !hasExprInJobName,
      `${wf}: static job names (no raw \${{ inputs.* }} on skipped jobs)`,
      `${wf}: avoid \${{ inputs.* }} in job name: fields (renders raw text when skipped)`,
    );
  }

  if (wf === '.github/actions/build-macos-dual/action.yml') {
    check(
      content.includes('overwrite: true'),
      `${wf}: upload-artifact sets overwrite: true for fallback safety`,
      `${wf}: upload-artifact@v7 must set overwrite: true so fallback pools do not hit 409 conflict`,
    );
    check(
      content.includes("cache_tauri: 'false'"),
      `${wf}: disables unused cache_tauri lookup on macOS DMG builds`,
      `${wf}: must set cache_tauri: 'false' (macOS DMG builds have no ~/.cache/tauri)`,
    );
  }

  if (wf === '.github/workflows/macos-attach-release.yml') {
    const parsedAttach = parseWorkflowPermissions(content);
    const buildJob = parsedAttach.jobs.get('build-macos');
    const attachJob = parsedAttach.jobs.get('attach-macos-assets');
    const topContentsRank = parsedAttach.topLevel ? getPermissionRank(parsedAttach.topLevel, 'contents') : 0;
    const topActionsRank = parsedAttach.topLevel ? getPermissionRank(parsedAttach.topLevel, 'actions') : 0;
    const buildContentsRank = buildJob?.permissions ? getPermissionRank(buildJob.permissions, 'contents') : topContentsRank;
    const buildActionsRank = buildJob?.permissions ? getPermissionRank(buildJob.permissions, 'actions') : topActionsRank;
    const attachContentsRank = attachJob?.permissions ? getPermissionRank(attachJob.permissions, 'contents') : topContentsRank;
    check(
      content.includes('workflow_dispatch:') && !/^\s*workflow_call\s*:/m.test(content),
      `${wf}: workflow_dispatch-only standalone recovery workflow`,
      `${wf}: must be workflow_dispatch-only (never reusable workflow_call)`,
    );
    check(
      topContentsRank <= 1 &&
        topActionsRank === 0 &&
        buildJob?.usesPath === '.github/workflows/macos-release.yml' &&
        buildContentsRank <= 1 &&
        buildActionsRank === 2 &&
        attachContentsRank === 2 &&
        content.includes('scripts/ci/attach-release-assets.sh'),
      `${wf}: isolates contents: write strictly to attach-macos-assets and keeps build-macos least-privilege`,
      `${wf}: must keep top-level & build-macos free of contents: write, call macos-release.yml with actions: write, and scope contents: write strictly to attach-macos-assets`,
    );
  }

  if (wf === '.github/workflows/windows-release.yml') {
    const winDepsIdx = content.indexOf('scripts/ci/install-windows-deps.sh');
    const winBuildIdx = content.indexOf('scripts/ci/build-windows.sh');
    check(
      winDepsIdx > 0 && winBuildIdx > winDepsIdx,
      `${wf}: install-windows-deps.sh precedes build-windows.sh (windows-2025 NSIS safety)`,
      `${wf}: scripts/ci/install-windows-deps.sh MUST run BEFORE scripts/ci/build-windows.sh`,
    );
  }
}

// 3a. Validate reusable workflow_call caller `with:` keys against callee `on.workflow_call.inputs:`
function parseWorkflowCallInputs(yamlText) {
  const lines = yamlText.split(/\r?\n/);
  const inputs = new Set();
  let inOn = false;
  let onIndent = -1;
  let inWorkflowCall = false;
  let wcIndent = -1;
  let inInputs = false;
  let inputsIndent = -1;
  let keyIndent = -1;

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    const indent = rawLine.match(/^(\s*)/)[1].length;
    const trimmed = rawLine.trim();

    if (!inOn) {
      if (trimmed === 'on:') {
        inOn = true;
        onIndent = indent;
      }
      continue;
    }

    if (indent <= onIndent) break;

    if (!inWorkflowCall) {
      if (trimmed === 'workflow_call:') {
        inWorkflowCall = true;
        wcIndent = indent;
      }
      continue;
    }

    if (indent <= wcIndent) break;

    if (!inInputs) {
      if (trimmed === 'inputs:') {
        inInputs = true;
        inputsIndent = indent;
      }
      continue;
    }

    if (indent <= inputsIndent) break;

    if (keyIndent === -1) keyIndent = indent;
    if (indent === keyIndent) {
      const m = trimmed.match(/^([A-Za-z0-9_-]+)\s*:/);
      if (m) inputs.add(m[1]);
    }
  }
  return inputs;
}

function parseReusableWorkflowCalls(yamlText) {
  const lines = yamlText.split(/\r?\n/);
  const calls = [];
  let inJobs = false;
  let jobsIndent = -1;
  let jobIndent = -1;
  let currentJob = null;
  let inWith = false;
  let withIndent = -1;
  let keyIndent = -1;

  const flushJob = () => {
    if (currentJob && currentJob.usesPath) {
      calls.push(currentJob);
    }
    currentJob = null;
    inWith = false;
    withIndent = -1;
    keyIndent = -1;
  };

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trim().startsWith('#')) continue;
    const indent = rawLine.match(/^(\s*)/)[1].length;
    const trimmed = rawLine.trim();

    if (!inJobs) {
      if (trimmed === 'jobs:') {
        inJobs = true;
        jobsIndent = indent;
      }
      continue;
    }

    if (indent <= jobsIndent) {
      flushJob();
      break;
    }

    if (jobIndent === -1 || indent === jobIndent) {
      jobIndent = indent;
      flushJob();
      const jm = trimmed.match(/^([A-Za-z0-9_-]+)\s*:/);
      if (jm) {
        currentJob = { jobId: jm[1], usesPath: null, withKeys: [] };
      }
      continue;
    }

    if (!currentJob) continue;

    if (inWith) {
      if (indent <= withIndent) {
        inWith = false;
        withIndent = -1;
        keyIndent = -1;
      } else {
        if (keyIndent === -1) keyIndent = indent;
        if (indent === keyIndent) {
          const km = trimmed.match(/^([A-Za-z0-9_-]+)\s*:/);
          if (km) currentJob.withKeys.push(km[1]);
        }
        continue;
      }
    }

    const usesMatch = trimmed.match(/^uses:\s*\.\/(\.github\/workflows\/[^\s#]+\.ya?ml)\b/);
    if (usesMatch) {
      currentJob.usesPath = usesMatch[1];
      continue;
    }

    if (trimmed === 'with:') {
      inWith = true;
      withIndent = indent;
      keyIndent = -1;
    }
  }
  flushJob();
  return calls;
}

const workflowCallInputsByPath = new Map();
for (const wf of githubWorkflows) {
  workflowCallInputsByPath.set(wf, parseWorkflowCallInputs(readText(wf)));
}

for (const wf of githubWorkflows) {
  const calls = parseReusableWorkflowCalls(readText(wf));
  for (const call of calls) {
    const allowedInputs = workflowCallInputsByPath.get(call.usesPath);
    check(
      Boolean(allowedInputs),
      `${wf} (${call.jobId}): referenced reusable workflow exists (${call.usesPath})`,
      `${wf} (${call.jobId}): references missing reusable workflow ${call.usesPath}`,
    );
    if (allowedInputs) {
      for (const key of call.withKeys) {
        check(
          allowedInputs.has(key),
          `${wf} (${call.jobId}): input '${key}' defined in ${call.usesPath}`,
          `${wf} (${call.jobId}): invalid workflow_call input '${key}' is NOT defined in ${call.usesPath}`,
        );
      }
    }
  }
}

const workflowTextByPath = new Map();
for (const wf of githubWorkflows) {
  workflowTextByPath.set(wf, readText(wf));
}
const permissionEscalations = findReusablePermissionEscalations(workflowTextByPath);
check(
  permissionEscalations.length === 0,
  `All reusable workflow_call caller jobs satisfy callee top-level & nested job permissions (${githubWorkflows.length} workflows checked)`,
  permissionEscalations
    .map(
      (v) =>
        `${v.callerPath} (${v.callerJobId}) -> ${v.calleePath}: ${v.message}`,
    )
    .join('\n  [FAIL] '),
);

// 3b. Verify Flatpak manifest, metainfo & app.html anti-regression runtime contracts
const flatpakManifest = readText('flatpak/com.typing_freex.app.yml');
check(
  !flatpakManifest.includes('WEBKIT_DISABLE_DMABUF_RENDERER=0'),
  'flatpak/com.typing_freex.app.yml lets linux_webview.rs manage NVIDIA/Wayland DMA-BUF policy',
  'flatpak/com.typing_freex.app.yml must NOT hardcode WEBKIT_DISABLE_DMABUF_RENDERER=0',
);
check(
  flatpakManifest.includes('--share=network'),
  'flatpak/com.typing_freex.app.yml retains --share=network for update checker',
  'flatpak/com.typing_freex.app.yml must retain --share=network for update checker support',
);

const flatpakMetainfo = readText('flatpak/com.typing_freex.app.metainfo.xml');
check(
  /<url\s+type="homepage">\s*https:\/\/[^<\s]+\s*<\/url>/.test(flatpakMetainfo) && !/<urls[\s>]/.test(flatpakMetainfo),
  'flatpak/com.typing_freex.app.metainfo.xml declares direct <url type="homepage"> (AppStream compliant)',
  'flatpak/com.typing_freex.app.metainfo.xml must declare direct-child <url type="homepage">https://...</url> without <urls> wrapper',
);

const buildFlatpakSh = readText('scripts/ci/build-flatpak.sh');
check(
  buildFlatpakSh.includes('verify-flatpak-preflight.sh') && !/appstreamcli\s+validate[^\n]*\|\|\s*true/.test(buildFlatpakSh),
  'scripts/ci/build-flatpak.sh enforces fail-fast verify-flatpak-preflight.sh (no swallowed appstreamcli)',
  'scripts/ci/build-flatpak.sh must call verify-flatpak-preflight.sh and must NOT swallow appstreamcli validate with || true',
);

const appHtml = readText('src/app.html');
check(
  appHtml.includes('<div id="app">%sveltekit.body%</div>') && !appHtml.includes('display: contents'),
  'src/app.html uses #app flex root (free of display: contents WebKit height bug)',
  'src/app.html must mount SvelteKit inside <div id="app"> without display: contents',
);

const installDepsSh = readText('scripts/ci/install-gnu-linux-deps.sh');
check(
  installDepsSh.includes('squashfs-tools') && installDepsSh.includes('mksquashfs'),
  'scripts/ci/install-gnu-linux-deps.sh provisions squashfs-tools (mksquashfs for AppImage)',
  'scripts/ci/install-gnu-linux-deps.sh must check and install squashfs-tools (mksquashfs)',
);
check(
  installDepsSh.includes('elfutils') &&
    installDepsSh.includes('eu-strip') &&
    installDepsSh.includes('eu-elfcompress') &&
    installDepsSh.includes('ostree'),
  'scripts/ci/install-gnu-linux-deps.sh provisions & verifies ostree and elfutils (eu-strip, eu-elfcompress for Flatpak)',
  'scripts/ci/install-gnu-linux-deps.sh must check ostree/eu-strip/eu-elfcompress and install ostree + elfutils under --flatpak',
);
const verifyPackageSh = readText('scripts/ci/verify-package.sh');
check(
  !/\bflatpak\s+info\b/.test(verifyPackageSh) &&
    verifyPackageSh.includes('flatpak build-import-bundle') &&
    verifyPackageSh.includes('ostree --repo='),
  'scripts/ci/verify-package.sh verifies .flatpak bundles via isolated ostree + build-import-bundle (no invalid flatpak info)',
  'scripts/ci/verify-package.sh must use ostree --repo= + flatpak build-import-bundle and must NOT invoke flatpak info on .flatpak files',
);

const buildEnvSh = readText('scripts/ci/configure-build-env.sh');
const hasSpacedCompilerOrLinker = /"(?:CC|CXX|CARGO_TARGET_[A-Z0-9_]+_LINKER)=[^"]*\s+[^"]*"/.test(buildEnvSh);
check(
  !hasSpacedCompilerOrLinker,
  'scripts/ci/configure-build-env.sh keeps CC/CXX/CARGO_TARGET_*_LINKER free of inline flags/spaces',
  'scripts/ci/configure-build-env.sh must NOT embed spaces/flags inside CC_*, CXX_*, or CARGO_TARGET_*_LINKER (put flags in CFLAGS_*/CXXFLAGS_*)',
);
check(
  buildEnvSh.includes('CARGO_TARGET_AARCH64_APPLE_DARWIN_RUSTFLAGS=') &&
    buildEnvSh.includes('CARGO_TARGET_X86_64_APPLE_DARWIN_RUSTFLAGS='),
  'scripts/ci/configure-build-env.sh scopes macOS RUSTFLAGS per target to share host build scripts/proc-macros',
  'scripts/ci/configure-build-env.sh must emit CARGO_TARGET_{AARCH64,X86_64}_APPLE_DARWIN_RUSTFLAGS instead of overwriting global RUSTFLAGS',
);

const sanitizeAppImageSh = readText('scripts/ci/sanitize-appimage.sh');
check(
  sanitizeAppImageSh.includes('--appimage-offset') &&
    sanitizeAppImageSh.includes('mksquashfs') &&
    !sanitizeAppImageSh.includes('linuxdeploy-plugin-appimage'),
  'scripts/ci/sanitize-appimage.sh uses Type-2 --appimage-offset runtime slicing + mksquashfs',
  'scripts/ci/sanitize-appimage.sh must repack Type-2 AppImages via --appimage-offset + mksquashfs without nested plugin extraction',
);

const tauriConf = JSON.parse(readText('src-tauri/tauri.conf.json'));
const nsisCompression = tauriConf?.bundle?.windows?.nsis?.compression;
check(
  ['lzma', 'bzip2', 'zlib', 'none'].includes(nsisCompression),
  `src-tauri/tauri.conf.json uses valid NsisCompression (${nsisCompression})`,
  `src-tauri/tauri.conf.json invalid NsisCompression '${nsisCompression}' (NSIS only supports lzma|bzip2|zlib|none, NOT zstd)`,
);
check(
  tauriConf?.bundle?.windows?.webviewInstallMode?.type === 'embedBootstrapper',
  'src-tauri/tauri.conf.json uses lean Windows embedBootstrapper WebView2 mode by default',
  'src-tauri/tauri.conf.json must use webviewInstallMode.type = "embedBootstrapper" for default lightweight Windows installers',
);
const buildWindowsSh = readText('scripts/ci/build-windows.sh');
const renameArtifactsSh = readText('scripts/ci/rename-artifacts.sh');
check(
  buildWindowsSh.includes('offlineInstaller') &&
    buildWindowsSh.includes('TypingFreeX-offline-setup.exe') &&
    renameArtifactsSh.includes('*-offline-setup.exe'),
  'scripts/ci/{build-windows,rename-artifacts}.sh preserve optional standalone Windows offline NSIS build',
  'scripts/ci/build-windows.sh and rename-artifacts.sh must support standalone offlineInstaller NSIS variant (*-offline-setup.exe)',
);
const cargoToml = readText('src-tauri/Cargo.toml');
check(
  /\[profile\.release\][\s\S]*opt-level\s*=\s*"s"/.test(cargoToml),
  'src-tauri/Cargo.toml release profile uses opt-level = "s" for compact cross-OS binaries',
  'src-tauri/Cargo.toml [profile.release] must set opt-level = "s" to prevent cross-OS binary bloat',
);
check(
  !('compression' in (tauriConf?.bundle?.linux?.deb ?? {})),
  'src-tauri/tauri.conf.json keeps bundle.linux.deb free of unsupported compression field',
  'src-tauri/tauri.conf.json must NOT set bundle.linux.deb.compression (unsupported by tauri-utils DebConfig deny_unknown_fields)',
);
check(
  tauriConf?.bundle?.createUpdaterArtifacts === true,
  'src-tauri/tauri.conf.json enables bundle.createUpdaterArtifacts for Tauri v2 updater',
  'src-tauri/tauri.conf.json must set bundle.createUpdaterArtifacts = true',
);
check(
  tauriConf?.plugins?.updater?.requireSignedVersion === true,
  'src-tauri/tauri.conf.json enables plugins.updater.requireSignedVersion (CVE-2026-95625 guard)',
  'src-tauri/tauri.conf.json must set plugins.updater.requireSignedVersion = true',
);
check(
  !/strip\s*=\s*true/.test(cargoToml),
  'src-tauri/Cargo.toml preserves __TAURI_BUNDLE_TYPE (strip = false)',
  'src-tauri/Cargo.toml must NOT set strip = true (breaks __TAURI_BUNDLE_TYPE multi-format updater patching)',
);
check(
  cargoToml.includes('tauri-plugin-updater'),
  'src-tauri/Cargo.toml declares official tauri-plugin-updater crate',
  'src-tauri/Cargo.toml must declare tauri-plugin-updater dependency',
);
const defaultCap = JSON.parse(readText('src-tauri/capabilities/default.json'));
const capPerms = Array.isArray(defaultCap?.permissions) ? defaultCap.permissions : [];
check(
  !capPerms.some((p) => typeof p === 'string' && p.startsWith('updater:')),
  'src-tauri/capabilities/default.json grants zero WebView updater:* permissions (Rust-only boundary)',
  'src-tauri/capabilities/default.json must NOT grant updater:* permissions to WebView (use Rust commands)',
);
check(
  buildWindowsSh.includes('"createUpdaterArtifacts":false') &&
    buildWindowsSh.includes('offlineInstaller'),
  'scripts/ci/build-windows.sh excludes offlineInstaller (~295 MB) from updater signing',
  'scripts/ci/build-windows.sh must set createUpdaterArtifacts:false on Pass 2 offlineInstaller build',
);
const winSigVerifyIdx = buildWindowsSh.indexOf('verify-updater-sig.mjs');
const winPass2Idx = buildWindowsSh.indexOf('offlineInstaller');
check(
  winSigVerifyIdx > 0 && winPass2Idx > winSigVerifyIdx,
  'scripts/ci/build-windows.sh validates Pass 1 Base64 Minisign .sig files before Pass 2 offline build',
  'scripts/ci/build-windows.sh must invoke verify-updater-sig.mjs BEFORE Pass 2 offlineInstaller build',
);
const gnuLinuxBuildSh = readText('scripts/ci/build-gnu-linux.sh');
const sanIdx = gnuLinuxBuildSh.indexOf('sanitize-appimage.sh');
const resignIdx = gnuLinuxBuildSh.indexOf('tauri signer sign');
check(
  sanIdx > 0 && resignIdx > sanIdx,
  'scripts/ci/build-gnu-linux.sh re-signs AppImage AFTER sanitize-appimage.sh repack',
  'scripts/ci/build-gnu-linux.sh must run sanitize-appimage.sh BEFORE tauri signer sign',
);
check(
  gnuLinuxBuildSh.includes('verify-updater-sig.mjs'),
  'scripts/ci/build-gnu-linux.sh validates GNU/Linux Base64 Minisign .sig files fail-fast in Stage 2',
  'scripts/ci/build-gnu-linux.sh must invoke verify-updater-sig.mjs when signing is enabled',
);
const manifestGenMjs = readText('scripts/ci/generate-updater-manifest.mjs');
check(
  manifestGenMjs.includes('./lib/minisign-sig.mjs') &&
    !manifestGenMjs.includes("lines[0].startsWith('untrusted comment:')"),
  'scripts/ci/generate-updater-manifest.mjs delegates Base64 Minisign validation to lib/minisign-sig.mjs',
  'scripts/ci/generate-updater-manifest.mjs must import ./lib/minisign-sig.mjs and must NOT validate undecoded plaintext headers',
);
const macosFallbackSh = readText('scripts/ci/run-macos-pool-fallback.sh');
check(
  macosFallbackSh.includes('lib/macos-worker-json.mjs') &&
    macosFallbackSh.includes('--max-waves') &&
    macosFallbackSh.includes('--allow-unavailable') &&
    macosFallbackSh.includes('macos_status'),
  'scripts/ci/run-macos-pool-fallback.sh delegates JSON/CSV parsing to lib/macos-worker-json.mjs and supports waves/allow-unavailable',
  'scripts/ci/run-macos-pool-fallback.sh must delegate to lib/macos-worker-json.mjs and expose --max-waves, --allow-unavailable, and macos_status',
);
check(
  renameArtifactsSh.includes('*-offline-setup.exe.sig') &&
    renameArtifactsSh.includes('*.AppImage.sig') &&
    renameArtifactsSh.includes('*.deb.sig') &&
    renameArtifactsSh.includes('*-setup.exe.sig') &&
    renameArtifactsSh.includes('*.msi.sig'),
  'scripts/ci/rename-artifacts.sh preserves updater .sig artifacts and skips offline-setup .sig',
  'scripts/ci/rename-artifacts.sh must normalize .AppImage.sig/.deb.sig/-setup.exe.sig/.msi.sig and ignore *-offline-setup.exe.sig',
);
const resolveRustDepsSh = readText('scripts/ci/resolve-rust-deps.sh');
check(
  resolveRustDepsSh.includes('CARGO_HTTP_MULTIPLEXING="false"') &&
    resolveRustDepsSh.includes('CARGO_HTTP_LOW_SPEED_LIMIT="0"') &&
    resolveRustDepsSh.includes('CARGO_HTTP_TIMEOUT="120"') &&
    resolveRustDepsSh.includes('CARGO_NET_RETRY="5"') &&
    resolveRustDepsSh.includes('retry.sh') &&
    resolveRustDepsSh.includes('cargo fetch --manifest-path "$MANIFEST_PATH"') &&
    resolveRustDepsSh.includes('cargo check --manifest-path "$MANIFEST_PATH" --locked') &&
    resolveRustDepsSh.includes('--check-lock') &&
    resolveRustDepsSh.includes('--resolve') &&
    resolveRustDepsSh.includes('--verify'),
  'scripts/ci/resolve-rust-deps.sh enforces resilient HTTP/1.1 sparse flags, retry reuse, and fail-fast modes',
  'scripts/ci/resolve-rust-deps.sh must preserve HTTP/1.1 multiplexing=false, low-speed-limit=0, timeout=120, retry=5, retry.sh reuse, and --check-lock/--resolve/--verify modes',
);

// 4. Verify Forgejo workflows parity & constraints
const forgejoWorkflows = listYamlFiles('.forgejo/workflows');
check(forgejoWorkflows.length >= 7, `Found ${forgejoWorkflows.length} Forgejo workflows`, 'Missing expected .forgejo/workflows/*.yml files');

for (const wf of forgejoWorkflows) {
  const content = readText(wf);
  const hasForbiddenTrigger = /^\s*(push|pull_request|pull_request_target)\s*:/m.test(content);
  check(!hasForbiddenTrigger, `Manual-only trigger verified: ${wf}`, `Forbidden auto-trigger in ${wf}`);

  const hasUpstreamArtifact = /uses:\s*actions\/(upload|download)-artifact/.test(content);
  check(
    !hasUpstreamArtifact,
    `Forgejo artifact fork used: ${wf}`,
    `${wf}: must use https://code.forgejo.org/forgejo/{upload,download}-artifact@v4`,
  );

  const hasBareGithubAction = /uses:\s*(pnpm\/action-setup|dtolnay\/rust-toolchain|Swatinem\/rust-cache)/.test(content);
  check(
    !hasBareGithubAction,
    `Forgejo full https://github.com/ URLs used: ${wf}`,
    `${wf}: third-party GitHub actions in .forgejo/workflows must include https://github.com/ prefix`,
  );

  const hasSetupNodePnpmCache = /cache:\s*['"]?pnpm['"]?/.test(content);
  check(
    !hasSetupNodePnpmCache,
    `Forgejo decoupled pnpm store cache verified: ${wf}`,
    `${wf}: do not use cache: 'pnpm' in setup-node on Forgejo`,
  );

  if (wf === '.forgejo/workflows/gnu-linux-release.yml') {
    const containerBlockEnd = content.indexOf('  build-appimage-deb-host:');
    const containerJob = containerBlockEnd > 0 ? content.slice(0, containerBlockEnd) : content;
    const checkoutIdx = containerJob.indexOf('checkout@v6');
    const depsIdx = containerJob.indexOf('scripts/ci/install-gnu-linux-deps.sh');
    check(
      checkoutIdx > 0 && depsIdx > checkoutIdx,
      `${wf}: container checkout precedes scripts/ci/install-gnu-linux-deps.sh`,
      `${wf}: scripts/ci/install-gnu-linux-deps.sh MUST run AFTER checkout inside container job`,
    );
    const setupNodeIdx = containerJob.indexOf('setup-node@');
    const verifyVerIdx = containerJob.indexOf('scripts/ci/verify-release-version.sh');
    check(
      setupNodeIdx > 0 && (verifyVerIdx === -1 || verifyVerIdx > setupNodeIdx),
      `${wf}: container setup-node precedes verify-release-version.sh (Node available)`,
      `${wf}: setup-node MUST run BEFORE verify-release-version.sh inside container job (node required)`,
    );
    const flatpakJobStart = content.indexOf('  build-flatpak:');
    const flatpakJob = flatpakJobStart > 0 ? content.slice(flatpakJobStart) : '';
    const preflightIdx = flatpakJob.indexOf('scripts/ci/verify-flatpak-preflight.sh');
    const tauriBuildIdx = flatpakJob.indexOf('pnpm tauri build --no-bundle');
    check(
      preflightIdx > 0 && tauriBuildIdx > preflightIdx,
      `${wf}: Flatpak job runs verify-flatpak-preflight.sh before Tauri release build`,
      `${wf}: Flatpak job MUST run scripts/ci/verify-flatpak-preflight.sh BEFORE pnpm tauri build --no-bundle`,
    );
  }

  if (wf === '.forgejo/workflows/windows-release.yml') {
    const winDepsIdx = content.indexOf('scripts/ci/install-windows-deps.sh');
    const winBuildIdx = content.indexOf('scripts/ci/build-windows.sh');
    check(
      winDepsIdx > 0 && winBuildIdx > winDepsIdx,
      `${wf}: install-windows-deps.sh precedes build-windows.sh`,
      `${wf}: scripts/ci/install-windows-deps.sh MUST run BEFORE scripts/ci/build-windows.sh`,
    );
  }
}

if (errors.length > 0) {
  console.error(`Workflow verification FAILED (${errors.length} error(s), ${passed.length} passed):`);
  for (const err of errors) {
    console.error(`  [FAIL] ${err}`);
  }
  process.exit(1);
}

console.log(`Workflow verification PASSED (${passed.length} checks).`);

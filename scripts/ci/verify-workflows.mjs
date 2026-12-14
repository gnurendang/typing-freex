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
  'scripts/ci/run-quality-gate.sh',
  'scripts/ci/build-gnu-linux.sh',
  'scripts/ci/build-windows.sh',
  'scripts/ci/build-macos.sh',
  'scripts/ci/compile-macos-icon.sh',
  'scripts/ci/build-flatpak.sh',
  'scripts/ci/check-license.sh',
  'scripts/ci/rename-artifacts.sh',
  'scripts/ci/generate-checksums.sh',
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
  }

  // Enforce public-repo guard on actions/attest@v4 in release.yml
  if (wf === '.github/workflows/release.yml') {
    check(
      content.includes('github.event.repository.private == false'),
      `${wf}: actions/attest@v4 guarded for public repositories`,
      `${wf}: actions/attest@v4 must be guarded with github.event.repository.private == false`,
    );
  }

  // Enforce resilient multi-pool fallback contract in macos-release.yml
  if (wf === '.github/workflows/macos-release.yml') {
    check(
      content.includes('macos_built:') && content.includes('build-macos-dual'),
      `${wf}: exposes macos_built output and uses build-macos-dual composite action`,
      `${wf}: must expose macos_built output and use ./.github/actions/build-macos-dual`,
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

// 3b. Verify Flatpak manifest & app.html anti-regression runtime contracts
const flatpakManifest = readText('flatpak/com.typing_freex.app.yml');
check(
  !flatpakManifest.includes('WEBKIT_DISABLE_DMABUF_RENDERER=0'),
  'flatpak/com.typing_freex.app.yml lets linux_webview.rs manage NVIDIA/Wayland DMA-BUF policy',
  'flatpak/com.typing_freex.app.yml must NOT hardcode WEBKIT_DISABLE_DMABUF_RENDERER=0',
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

const buildEnvSh = readText('scripts/ci/configure-build-env.sh');
const hasSpacedCompilerOrLinker = /"(?:CC|CXX|CARGO_TARGET_[A-Z0-9_]+_LINKER)=[^"]*\s+[^"]*"/.test(buildEnvSh);
check(
  !hasSpacedCompilerOrLinker,
  'scripts/ci/configure-build-env.sh keeps CC/CXX/CARGO_TARGET_*_LINKER free of inline flags/spaces',
  'scripts/ci/configure-build-env.sh must NOT embed spaces/flags inside CC_*, CXX_*, or CARGO_TARGET_*_LINKER (put flags in CFLAGS_*/CXXFLAGS_*)',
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
  tauriConf?.bundle?.windows?.webviewInstallMode?.type === 'offlineInstaller',
  'src-tauri/tauri.conf.json preserves Windows full offlineInstaller WebView2 mode',
  'src-tauri/tauri.conf.json must preserve webviewInstallMode.type = "offlineInstaller" for full offline Windows distribution',
);
check(
  !('compression' in (tauriConf?.bundle?.linux?.deb ?? {})),
  'src-tauri/tauri.conf.json keeps bundle.linux.deb free of unsupported compression field',
  'src-tauri/tauri.conf.json must NOT set bundle.linux.deb.compression (unsupported by tauri-utils DebConfig deny_unknown_fields)',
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

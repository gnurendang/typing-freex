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
 * Built SPA Production Integrity Auditor (UNIX Gate Stage).
 * Validates `dist/` after `pnpm build` so release-only regressions
 * (WebKit height collapse via `display: contents`, `mediaDevices` camera triggers,
 * or missing runtime assets) fail immediately in Quality Gate.
 *
 * Usage:
 *   node scripts/ci/verify-dist.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const DIST_DIR = path.join(ROOT, 'dist');

const errors = [];
const passed = [];

function check(cond, okMsg, errMsg) {
  if (cond) {
    passed.push(okMsg);
  } else {
    errors.push(errMsg);
  }
}

function collectFiles(dir, extFilter) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full, extFilter));
    } else if (extFilter.some((ext) => entry.name.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

check(fs.existsSync(DIST_DIR), 'dist/ directory exists', 'dist/ directory not found; run pnpm build first.');

const indexPath = path.join(DIST_DIR, 'index.html');
if (fs.existsSync(indexPath)) {
  const indexHtml = fs.readFileSync(indexPath, 'utf8');
  check(
    indexHtml.includes('<div id="app">'),
    'dist/index.html mounts into #app',
    'dist/index.html missing #app mount wrapper (prevents WebKit percentage height collapse)',
  );
  check(
    !indexHtml.includes('style="display: contents"'),
    'dist/index.html free of display:contents body wrapper',
    'dist/index.html contains style="display: contents" wrapper that breaks WebKit height:100%',
  );
  check(
    !indexHtml.includes('vite.svg'),
    'dist/index.html free of vite.svg placeholder',
    'dist/index.html still references vite.svg',
  );
} else {
  errors.push('dist/index.html missing');
}

const requiredAssets = [
  'favicon.svg',
  'favicon-32x32.png',
  'apple-touch-icon.png',
  'keyboard-hero.png',
  'cursors/default.svg',
  'assets/donate/trakteer-qr.webp',
  'assets/learning/hand-guide-spritesheet.png',
];

for (const relAsset of requiredAssets) {
  const full = path.join(DIST_DIR, relAsset);
  const ok = fs.existsSync(full) && fs.statSync(full).size > 0;
  check(ok, `Static asset present in dist/: ${relAsset}`, `Missing or empty dist/${relAsset}`);
}

const jsFiles = collectFiles(path.join(DIST_DIR, '_app/immutable'), ['.js']);
check(jsFiles.length > 0, `Scanned ${jsFiles.length} production JS chunk(s)`, 'No JS chunks found in dist/_app/immutable');

const pkgJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const appVersion = typeof pkgJson.version === 'string' ? pkgJson.version.trim() : '';
let foundBuiltVersion = false;

for (const jsFile of jsFiles) {
  const content = fs.readFileSync(jsFile, 'utf8');
  const rel = path.relative(ROOT, jsFile);
  if (appVersion && content.includes(appVersion)) {
    foundBuiltVersion = true;
  }
  if (appVersion && appVersion !== '0.1.0') {
    check(
      !content.includes('v0.1.0 (Desktop Native)'),
      `Zero stale v0.1.0 About version literal in ${rel}`,
      `Stale hardcoded "v0.1.0 (Desktop Native)" detected in built chunk ${rel}`,
    );
  }
  check(
    !content.includes('mediaDevices'),
    `Zero mediaDevices capture reference in ${rel}`,
    `Forbidden navigator.mediaDevices reference leaked into built chunk ${rel}`,
  );
  check(
    !content.includes('getUserMedia'),
    `Zero getUserMedia reference in ${rel}`,
    `Forbidden getUserMedia reference leaked into built chunk ${rel}`,
  );
  check(
    !content.includes('enumerateDevices'),
    `Zero enumerateDevices reference in ${rel}`,
    `Forbidden enumerateDevices reference leaked into built chunk ${rel}`,
  );
}

check(
  foundBuiltVersion,
  `Built JS chunks include dynamic app version ${appVersion}`,
  `Built JS chunks missing dynamic app version ${appVersion} from package.json`,
);

function hasNestedAtPageInMedia(css) {
  const mediaDepthStack = [];
  let pendingMedia = false;

  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === '@' && css.slice(i, i + 6).toLowerCase() === '@media') {
      const next = css[i + 6];
      if (!next || /[\s(]/.test(next)) pendingMedia = true;
    } else if (ch === '@' && css.slice(i, i + 5).toLowerCase() === '@page') {
      const next = css[i + 5];
      if ((!next || /[\s{:]/.test(next)) && mediaDepthStack.includes(true)) {
        return true;
      }
    } else if (ch === '{') {
      mediaDepthStack.push(pendingMedia);
      pendingMedia = false;
    } else if (ch === '}') {
      mediaDepthStack.pop();
      pendingMedia = false;
    }
  }
  return false;
}

const cssFiles = collectFiles(path.join(DIST_DIR, '_app/immutable'), ['.css']);
let foundAppRule = false;
let foundWindowFrameContainLayoutTrap = false;

for (const cssFile of cssFiles) {
  const css = fs.readFileSync(cssFile, 'utf8');
  const rel = path.relative(ROOT, cssFile);
  if (css.includes('#app{')) {
    foundAppRule = true;
  }
  if (/\.tf-window-frame[^{]*\{[^}]*contain:\s*layout/.test(css)) {
    foundWindowFrameContainLayoutTrap = true;
  }
  check(
    !/:global\s*[({]/.test(css),
    `Zero leaked Svelte :global syntax in ${rel}`,
    `Leaked Svelte :global syntax found in built CSS ${rel}`,
  );
  check(
    !hasNestedAtPageInMedia(css),
    `Zero @page nested inside @media in ${rel}`,
    `Invalid @page rule nested inside @media in built CSS ${rel}`,
  );
}

check(foundAppRule, 'Built CSS includes #app layout container rules', 'Built CSS missing #app rule');
check(
  !foundWindowFrameContainLayoutTrap,
  'WindowChromeFrame free of contain:layout fixed-positioning trap',
  'WindowChromeFrame built CSS applies contain:layout which traps fixed ThemeFab',
);

if (errors.length > 0) {
  console.error(`Dist verification FAILED (${errors.length} error(s), ${passed.length} passed):`);
  for (const err of errors) {
    console.error(`  [FAIL] ${err}`);
  }
  process.exit(1);
}

console.log(`Dist verification PASSED (${passed.length} checks).`);

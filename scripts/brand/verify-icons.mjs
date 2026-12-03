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
 * Automated verifier for Typing FreeX cross-OS app icons, macOS Liquid Glass `.icon`,
 * Linux freedesktop/Flatpak desktop integration, Windows `.ico`, and web favicons.
 * Zero external dependencies.
 *
 * Usage:
 *   node scripts/brand/verify-icons.mjs
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const errors = [];
const passed = [];

function check(cond, okMsg, errMsg) {
  if (cond) {
    passed.push(okMsg);
  } else {
    errors.push(errMsg);
  }
}

function readRel(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath));
}

function verifyPng(relPath, expectedSize) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing PNG file: ${relPath}`);
    return;
  }
  const buf = fs.readFileSync(full);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    errors.push(`Invalid PNG signature: ${relPath}`);
    return;
  }
  const ihdrType = buf.subarray(12, 16).toString('ascii');
  if (ihdrType !== 'IHDR') {
    errors.push(`Missing IHDR chunk: ${relPath}`);
    return;
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  const bitDepth = buf.readUInt8(24);
  const colorType = buf.readUInt8(25);

  check(
    width === expectedSize && height === expectedSize && bitDepth === 8 && colorType === 6,
    `PNG ${relPath} (${width}x${height} 8-bit RGBA)`,
    `PNG ${relPath} invalid spec: got ${width}x${height} bitDepth=${bitDepth} colorType=${colorType}, expected ${expectedSize}x${expectedSize} 8-bit RGBA (colorType=6)`,
  );
}

function verifyIco(relPath, requiredSizes) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing ICO file: ${relPath}`);
    return;
  }
  const buf = fs.readFileSync(full);
  if (buf.length < 22) {
    errors.push(`Truncated ICO file: ${relPath}`);
    return;
  }
  const reserved = buf.readUInt16LE(0);
  const type = buf.readUInt16LE(2);
  const count = buf.readUInt16LE(4);
  if (reserved !== 0 || type !== 1 || count < requiredSizes.length) {
    errors.push(`Invalid ICO header in ${relPath}: reserved=${reserved}, type=${type}, count=${count}`);
    return;
  }

  const foundSizes = new Set();
  for (let i = 0; i < count; i++) {
    const off = 6 + i * 16;
    if (off + 16 > buf.length) break;
    const rawW = buf.readUInt8(off);
    const rawH = buf.readUInt8(off + 1);
    const w = rawW === 0 ? 256 : rawW;
    const h = rawH === 0 ? 256 : rawH;
    if (w === h) foundSizes.add(w);
  }

  const missing = requiredSizes.filter((s) => !foundSizes.has(s));
  check(
    missing.length === 0,
    `ICO ${relPath} contains layers [${[...foundSizes].sort((a, b) => a - b).join(', ')}]`,
    `ICO ${relPath} missing layers: [${missing.join(', ')}]`,
  );
}

function verifyIcns(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing ICNS file: ${relPath}`);
    return;
  }
  const buf = fs.readFileSync(full);
  if (buf.length < 16 || buf.subarray(0, 4).toString('ascii') !== 'icns') {
    errors.push(`Invalid ICNS magic header: ${relPath}`);
    return;
  }
  const declaredLen = buf.readUInt32BE(4);
  const types = new Set();
  let off = 8;
  while (off + 8 <= buf.length) {
    const chunkType = buf.subarray(off, off + 4).toString('ascii');
    const chunkLen = buf.readUInt32BE(off + 4);
    if (chunkLen < 8 || off + chunkLen > buf.length) break;
    types.add(chunkType);
    off += chunkLen;
  }
  check(
    declaredLen === buf.length && types.has('ic07') && (types.has('ic09') || types.has('ic10')),
    `ICNS ${relPath} (${buf.length} bytes, blocks: ${[...types].join(', ')})`,
    `ICNS ${relPath} incomplete or truncated: declared=${declaredLen} actual=${buf.length} blocks=[${[...types].join(', ')}]`,
  );
}

// 1. Canonical Brand Sources & macOS 2026 Liquid Glass .icon Bundle
check(
  fs.existsSync(path.join(ROOT, 'assets/brand/icon-master.svg')),
  'Canonical assets/brand/icon-master.svg present',
  'Missing assets/brand/icon-master.svg',
);
check(
  fs.existsSync(path.join(ROOT, 'assets/brand/icon-small.svg')),
  'Canonical assets/brand/icon-small.svg present',
  'Missing assets/brand/icon-small.svg',
);

const iconBundleDir = 'src-tauri/resources/TypingFreeX.icon';
const iconJsonPath = `${iconBundleDir}/icon.json`;
if (fs.existsSync(path.join(ROOT, iconJsonPath))) {
  try {
    const iconJson = JSON.parse(readRel(iconJsonPath).toString('utf8'));
    const layers = Array.isArray(iconJson.groups)
      ? iconJson.groups.flatMap((g) => (Array.isArray(g.layers) ? g.layers : []))
      : [];
    const missingAssets = layers
      .map((l) => l['image-name'])
      .filter((name) => typeof name === 'string' && !fs.existsSync(path.join(ROOT, iconBundleDir, 'Assets', name)));
    check(
      layers.length >= 2 && missingAssets.length === 0,
      `Apple Icon Composer bundle ${iconBundleDir} valid (${layers.length} layers)`,
      `Apple Icon Composer bundle invalid or missing layer SVGs: [${missingAssets.join(', ')}]`,
    );
  } catch (err) {
    errors.push(`Invalid JSON in ${iconJsonPath}: ${err.message}`);
  }
} else {
  errors.push(`Missing Apple Icon Composer bundle: ${iconJsonPath}`);
}

// 2. Generated Binary Icons (Linux/Windows/macOS/Web)
verifyPng('src-tauri/icons/16x16.png', 16);
verifyPng('src-tauri/icons/32x32.png', 32);
verifyPng('src-tauri/icons/48x48.png', 48);
verifyPng('src-tauri/icons/64x64.png', 64);
verifyPng('src-tauri/icons/128x128.png', 128);
verifyPng('src-tauri/icons/128x128@2x.png', 256);
verifyPng('src-tauri/icons/icon.png', 512);
verifyIco('src-tauri/icons/icon.ico', [16, 24, 32, 48, 64, 256]);
verifyIcns('src-tauri/icons/icon.icns');

check(
  fs.existsSync(path.join(ROOT, 'src-tauri/icons/icon.svg')),
  'Scalable SVG src-tauri/icons/icon.svg present',
  'Missing src-tauri/icons/icon.svg',
);
check(
  fs.existsSync(path.join(ROOT, 'static/favicon.svg')),
  'Web favicon static/favicon.svg present',
  'Missing static/favicon.svg',
);
verifyPng('static/favicon-32x32.png', 32);
verifyPng('static/apple-touch-icon.png', 180);
check(
  !fs.existsSync(path.join(ROOT, 'static/vite.svg')),
  'Legacy static/vite.svg absent',
  'Legacy static/vite.svg must be removed',
);

// 3. Tauri Config, Linux Desktop Templates & Flatpak Parity
const tauriConf = JSON.parse(readRel('src-tauri/tauri.conf.json').toString('utf8'));
const bundleIcons = tauriConf?.bundle?.icon ?? [];
check(
  bundleIcons[0] === 'icons/icon.png' || bundleIcons[0] === 'icons/128x128@2x.png',
  `tauri.conf.json bundle.icon[0] is high-res (${bundleIcons[0]})`,
  `tauri.conf.json bundle.icon[0] must be high-res ('icons/icon.png' or 'icons/128x128@2x.png'), got '${bundleIcons[0]}'`,
);
for (const reqIcon of [
  'icons/icon.png',
  'icons/128x128@2x.png',
  'icons/128x128.png',
  'icons/64x64.png',
  'icons/48x48.png',
  'icons/32x32.png',
  'icons/16x16.png',
  'icons/icon.icns',
  'icons/icon.ico',
]) {
  check(
    bundleIcons.includes(reqIcon),
    `tauri.conf.json bundle.icon includes ${reqIcon}`,
    `tauri.conf.json bundle.icon missing ${reqIcon}`,
  );
}
check(
  tauriConf?.bundle?.linux?.deb?.desktopTemplate === 'linux/typing-freex.desktop' &&
    tauriConf?.bundle?.linux?.rpm?.desktopTemplate === 'linux/typing-freex.desktop',
  'tauri.conf.json wires linux.{deb,rpm}.desktopTemplate',
  'tauri.conf.json missing linux.{deb,rpm}.desktopTemplate = "linux/typing-freex.desktop"',
);
check(
  Boolean(tauriConf?.bundle?.linux?.deb?.files?.['/usr/share/icons/hicolor/scalable/apps/typing_freex.svg']) &&
    Boolean(tauriConf?.bundle?.linux?.rpm?.files?.['/usr/share/icons/hicolor/scalable/apps/typing_freex.svg']),
  'tauri.conf.json installs scalable SVG icon for DEB & RPM',
  'tauri.conf.json missing scalable hicolor SVG mapping in linux.{deb,rpm}.files',
);
check(
  tauriConf?.bundle?.windows?.nsis?.installerIcon === 'icons/icon.ico',
  'tauri.conf.json sets windows.nsis.installerIcon',
  'tauri.conf.json missing bundle.windows.nsis.installerIcon = "icons/icon.ico"',
);

const linuxDesktop = readRel('src-tauri/linux/typing-freex.desktop').toString('utf8');
check(
  linuxDesktop.includes('StartupWMClass={{exec}}') && linuxDesktop.includes('Icon={{icon}}'),
  'src-tauri/linux/typing-freex.desktop sets StartupWMClass & Icon',
  'src-tauri/linux/typing-freex.desktop must contain StartupWMClass={{exec}} and Icon={{icon}}',
);

const flatpakDesktop = readRel('flatpak/com.typing_freex.app.desktop').toString('utf8');
check(
  flatpakDesktop.includes('StartupWMClass=typing_freex') && flatpakDesktop.includes('Icon=com.typing_freex.app'),
  'flatpak/com.typing_freex.app.desktop sets StartupWMClass & Icon',
  'flatpak/com.typing_freex.app.desktop missing StartupWMClass=typing_freex or Icon=com.typing_freex.app',
);

const flatpakManifest = readRel('flatpak/com.typing_freex.app.yml').toString('utf8');
for (const size of ['32x32', '48x48', '64x64', '128x128', '256x256', '512x512', 'scalable']) {
  check(
    flatpakManifest.includes(`/app/share/icons/hicolor/${size}/apps/com.typing_freex.app.`),
    `Flatpak manifest installs ${size} hicolor icon`,
    `Flatpak manifest missing /app/share/icons/hicolor/${size}/apps/ installation`,
  );
}

const appHtml = readRel('src/app.html').toString('utf8');
check(
  !appHtml.includes('vite.svg') && appHtml.includes('favicon.svg'),
  'src/app.html uses Typing FreeX favicon.svg (no vite.svg)',
  'src/app.html must reference favicon.svg and must not reference vite.svg',
);

console.log('--- Cross-OS Icon & Desktop Verification ---');
for (const p of passed) {
  console.log(`✓ ${p}`);
}
if (errors.length > 0) {
  console.error('\nIcon Verification FAILED:');
  for (const e of errors) {
    console.error(`  ✕ ${e}`);
  }
  process.exit(1);
}
console.log(`\n✓ All ${passed.length} cross-OS icon & desktop checks passed!`);

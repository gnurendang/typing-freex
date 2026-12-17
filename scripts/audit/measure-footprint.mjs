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

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');

function walkFiles(dirPath, out = []) {
  if (!fs.existsSync(dirPath)) {
    return out;
  }
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, out);
    } else if (entry.isFile()) {
      const stat = fs.statSync(fullPath);
      out.push({
        path: fullPath,
        rel: path.relative(ROOT_DIR, fullPath).replace(/\\/g, '/'),
        bytes: stat.size,
      });
    }
  }
  return out;
}

function sumBytes(files) {
  let total = 0;
  for (const f of files) total += f.bytes;
  return total;
}

function formatSize(bytes) {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MiB (${bytes.toLocaleString()} B)`;
  }
  return `${(bytes / 1024).toFixed(2)} KiB (${bytes.toLocaleString()} B)`;
}

function groupBySubdir(files, basePrefix) {
  const groups = new Map();
  for (const f of files) {
    const suffix = f.rel.startsWith(basePrefix) ? f.rel.slice(basePrefix.length) : f.rel;
    const parts = suffix.split('/');
    const bucket = parts.length > 1 ? parts[0] : '(root)';
    const cur = groups.get(bucket) ?? { count: 0, bytes: 0 };
    cur.count += 1;
    cur.bytes += f.bytes;
    groups.set(bucket, cur);
  }
  return [...groups.entries()]
    .map(([name, info]) => ({ name, ...info }))
    .sort((a, b) => b.bytes - a.bytes);
}

function summarizeTree(relDir) {
  const absDir = path.join(ROOT_DIR, relDir);
  const files = walkFiles(absDir);
  const prefix = relDir.endsWith('/') ? relDir : `${relDir}/`;
  return {
    exists: fs.existsSync(absDir),
    count: files.length,
    bytes: sumBytes(files),
    groups: groupBySubdir(files, prefix),
    topFiles: [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 12),
  };
}

function collectReleaseArtifacts() {
  const releaseDir = path.join(ROOT_DIR, 'src-tauri', 'target', 'release');
  if (!fs.existsSync(releaseDir)) {
    return { exists: false, binary: null, bundles: [] };
  }
  const binaryPath = ['typing_freex', 'typing_freex.exe']
    .map((name) => path.join(releaseDir, name))
    .find((p) => fs.existsSync(p));
  const binary = binaryPath
    ? {
        rel: path.relative(ROOT_DIR, binaryPath).replace(/\\/g, '/'),
        bytes: fs.statSync(binaryPath).size,
      }
    : null;
  const bundleFiles = walkFiles(path.join(releaseDir, 'bundle')).filter((f) =>
    /\.(exe|msi|AppImage|deb|dmg|flatpak|tar\.gz)$/i.test(f.rel),
  );
  return { exists: true, binary, bundles: bundleFiles.sort((a, b) => b.bytes - a.bytes) };
}

function main() {
  const jsonFlag = process.argv.includes('--json');
  const report = {
    static: summarizeTree('static'),
    contentPacks: summarizeTree('content-packs'),
    icons: summarizeTree('src-tauri/icons'),
    dist: summarizeTree('dist'),
    release: collectReleaseArtifacts(),
  };

  if (jsonFlag) {
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    return;
  }

  const sections = [
    ['static/', report.static],
    ['content-packs/', report.contentPacks],
    ['src-tauri/icons/', report.icons],
    ['dist/', report.dist],
  ];

  console.log('=== Typing FreeX Footprint Audit ===');
  for (const [label, data] of sections) {
    if (!data.exists) {
      console.log(`\n[${label}] (not present)`);
      continue;
    }
    console.log(`\n[${label}] ${data.count} files | Total: ${formatSize(data.bytes)}`);
    for (const g of data.groups) {
      console.log(`  - ${g.name.padEnd(20)} ${String(g.count).padStart(4)} files | ${formatSize(g.bytes)}`);
    }
    if (data.topFiles.length > 0) {
      console.log('  Top files:');
      for (const f of data.topFiles.slice(0, 8)) {
        console.log(`    * ${f.rel}: ${formatSize(f.bytes)}`);
      }
    }
  }

  if (report.release.exists) {
    console.log('\n[src-tauri/target/release/]');
    if (report.release.binary) {
      console.log(`  - binary ${report.release.binary.rel}: ${formatSize(report.release.binary.bytes)}`);
    }
    for (const b of report.release.bundles) {
      console.log(`  - bundle ${b.rel}: ${formatSize(b.bytes)}`);
    }
  }
}

main();

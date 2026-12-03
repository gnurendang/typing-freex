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
 * Modular UNIX helper for enforcing AGPL-3.0-only license headers on `.svelte`
 * components, which google/addlicense@v1.2.0 skips silently by extension.
 *
 * Usage:
 *   node scripts/license-svelte.mjs --check
 *   node scripts/license-svelte.mjs --add
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT_DIR, "src");
const HEADER_FILE = path.join(ROOT_DIR, "license-header.txt");

const IGNORED_DIRS = new Set([
  "node_modules",
  "dist",
  "target",
  ".svelte-kit",
  "build",
  "coverage",
  ".git",
]);

function buildSvelteHeader(headerFilePath) {
  const raw = fs.readFileSync(headerFilePath, "utf8").trimEnd();
  const lines = raw
    .split(/\r?\n/)
    .map((line) => (line.length === 0 ? "" : `  ${line}`));
  return `<!--\n${lines.join("\n")}\n-->`;
}

function collectSvelteFiles(dir, out = []) {
  if (!fs.existsSync(dir)) {
    return out;
  }

  const entries = fs.readdirSync(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRS.has(entry.name)) {
        collectSvelteFiles(path.join(dir, entry.name), out);
      }
    } else if (entry.isFile() && entry.name.endsWith(".svelte")) {
      out.push(path.join(dir, entry.name));
    }
  }

  return out;
}

function hasLicenseHeader(content) {
  const clean = content.startsWith("\uFEFF") ? content.slice(1) : content;
  const head = clean.split(/\r?\n/, 40).join("\n");
  return (
    head.includes("GNU Affero General Public License") ||
    head.includes("SPDX-License-Identifier: AGPL-3.0-only")
  );
}

function addHeaderToFile(filePath, headerBlock) {
  const original = fs.readFileSync(filePath, "utf8");
  const hasBom = original.startsWith("\uFEFF");
  const body = hasBom ? original.slice(1) : original;
  const eol = body.includes("\r\n") ? "\r\n" : "\n";
  const normalizedHeader =
    eol === "\r\n" ? headerBlock.replace(/\n/g, "\r\n") : headerBlock;
  const updated = `${hasBom ? "\uFEFF" : ""}${normalizedHeader}${eol}${eol}${body}`;

  const tmpPath = `${filePath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, updated, "utf8");
  fs.renameSync(tmpPath, filePath);
}

function main() {
  const mode = process.argv[2];
  if (mode !== "--check" && mode !== "--add") {
    console.error("Usage: node scripts/license-svelte.mjs <--check | --add>");
    process.exit(1);
  }

  if (!fs.existsSync(HEADER_FILE)) {
    console.error(`ERROR: Canonical license header file not found: ${HEADER_FILE}`);
    process.exit(1);
  }

  const headerBlock = buildSvelteHeader(HEADER_FILE);
  const svelteFiles = collectSvelteFiles(SRC_DIR);
  const missing = [];

  for (const filePath of svelteFiles) {
    const content = fs.readFileSync(filePath, "utf8");
    if (!hasLicenseHeader(content)) {
      missing.push(filePath);
    }
  }

  if (mode === "--check") {
    if (missing.length > 0) {
      for (const filePath of missing) {
        console.log(path.relative(ROOT_DIR, filePath));
      }
      console.error(
        `ERROR: ${missing.length} .svelte file(s) missing AGPL-3.0 license header. Run 'pnpm run license:add'.`
      );
      process.exit(1);
    }
    console.log(
      `OK: All ${svelteFiles.length} .svelte file(s) contain AGPL-3.0 license headers.`
    );
    return;
  }

  for (const filePath of missing) {
    addHeaderToFile(filePath, headerBlock);
  }
  console.log(
    `Updated ${missing.length} of ${svelteFiles.length} .svelte file(s) with AGPL-3.0 license headers.`
  );
}

main();

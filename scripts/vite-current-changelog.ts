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

import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { parseCurrentChangelog, type CurrentChangelogPayload } from "../src/core/app/changelog-parser.ts";

const VIRTUAL_ID = "virtual:current-changelog";
const RESOLVED_VIRTUAL_ID = "\0virtual:current-changelog";

function loadCurrentChangelogPayload(rootDir: string): CurrentChangelogPayload {
  const pkgPath = path.resolve(rootDir, "package.json");
  const changelogPath = path.resolve(rootDir, "CHANGELOG.md");

  let version = "0.0.0";
  try {
    const pkgMeta = JSON.parse(fs.readFileSync(pkgPath, "utf8")) as { version?: unknown };
    if (typeof pkgMeta.version === "string" && pkgMeta.version.trim().length > 0) {
      version = pkgMeta.version.trim();
    }
  } catch {
    // Keep safe default version token
  }

  try {
    const markdown = fs.readFileSync(changelogPath, "utf8");
    return parseCurrentChangelog(markdown, version);
  } catch {
    return {
      requestedVersion: version.replace(/^v+/i, "") || "0.0.0",
      resolvedHeading: "",
      source: "empty",
      date: null,
      groups: [],
    };
  }
}

/**
 * Vite virtual module plugin that extracts ONLY the current version's section
 * from `CHANGELOG.md` at build time using the pure parser in `src/core/app/changelog-parser.ts`.
 *
 * Keeps Initial JS at 0 bytes when imported exclusively by the lazy AboutDialog chunk.
 */
export function currentChangelogPlugin(): Plugin {
  let rootDir = process.cwd();
  return {
    name: "current-changelog-virtual-module",
    enforce: "pre",
    configResolved(resolved) {
      rootDir = resolved.root;
    },
    resolveId(id) {
      if (id === VIRTUAL_ID) return RESOLVED_VIRTUAL_ID;
      return null;
    },
    load(id) {
      if (id !== RESOLVED_VIRTUAL_ID) return null;
      this.addWatchFile(path.resolve(rootDir, "CHANGELOG.md"));
      this.addWatchFile(path.resolve(rootDir, "package.json"));
      const payload = loadCurrentChangelogPayload(rootDir);
      return {
        code: `export default ${JSON.stringify(payload)};`,
        map: null,
      };
    },
  };
}

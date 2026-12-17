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

import fs from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

const RAW_QUERY_RE = /(?:^|[?&])raw(?:=|&|$)/;
const RAW_OR_URL_QUERY_RE = /(?:^|[?&])(?:raw|url)(?:=|&|$)/;

/**
 * Returns true when a Vite module ID points to a `.json?raw` import inside `content-packs/`.
 */
export function isContentPackRawJsonId(id: string): boolean {
  const qIdx = id.indexOf("?");
  if (qIdx < 0) return false;
  const cleanId = id.slice(0, qIdx).replace(/\\/g, "/");
  const query = id.slice(qIdx);
  if (!RAW_QUERY_RE.test(query)) return false;
  if (!cleanId.endsWith(".json") || cleanId.includes("/node_modules/")) {
    return false;
  }
  return cleanId.includes("/content-packs/") || cleanId.startsWith("content-packs/");
}

/**
 * Strips whitespace & indentation from `content-packs/*.json?raw` payloads at build time
 * without altering the readable JSON source files on disk.
 */
export function minifyContentPackRawJson(
  rawContent: string,
  id: string,
): { code: string; map: null; moduleType: "js" } | undefined {
  if (!isContentPackRawJsonId(id)) {
    return undefined;
  }
  const clean = rawContent.replace(/^\uFEFF/, "").trim();
  if (clean.length === 0) {
    return { code: 'export default "";', map: null, moduleType: "js" };
  }
  try {
    const compacted = JSON.stringify(JSON.parse(clean));
    return {
      code: `export default ${JSON.stringify(compacted)};`,
      map: null,
      moduleType: "js",
    };
  } catch {
    return undefined;
  }
}

/**
 * Checks whether a Vite module ID points to a JSON file inside `content-packs/`
 * (excluding `?raw` / `?url` asset queries and `node_modules`).
 */
export function isContentPackJsonId(id: string): boolean {
  const qIdx = id.indexOf("?");
  const cleanId = qIdx >= 0 ? id.slice(0, qIdx) : id;
  const query = qIdx >= 0 ? id.slice(qIdx) : "";

  if (query && RAW_OR_URL_QUERY_RE.test(query)) {
    return false;
  }

  const normalized = cleanId.replace(/\\/g, "/");
  if (!normalized.endsWith(".json")) {
    return false;
  }
  if (normalized.includes("/node_modules/")) {
    return false;
  }

  return normalized.includes("/content-packs/") || normalized.startsWith("content-packs/");
}

/**
 * Converts empty/whitespace-only/BOM-only JSON contents inside `content-packs/`
 * into an ESM JS module (`export default []` for `_list.json`, `export default null` otherwise)
 * with `moduleType: "js"`, bypassing `builtin:vite-json` completely.
 */
export function guardEmptyContentPackJson(
  rawContent: string,
  id: string,
): { code: string; map: null; moduleType: "js" } | undefined {
  if (!isContentPackJsonId(id)) {
    return undefined;
  }

  const trimmed = rawContent.replace(/^\uFEFF/, "").trim();
  if (trimmed.length > 0) {
    return undefined;
  }

  const qIdx = id.indexOf("?");
  const cleanId = (qIdx >= 0 ? id.slice(0, qIdx) : id).replace(/\\/g, "/");
  const baseName = path.posix.basename(cleanId);

  return {
    code: baseName === "_list.json" ? "export default [];" : "export default null;",
    map: null,
    moduleType: "js",
  };
}

/**
 * Vite pre-load plugin that prevents `builtin:vite-json` crashes on
 * empty placeholder `.json` files inside `content-packs/`, and compacts
 * `?raw` JSON payloads during production builds so indentation whitespace
 * is omitted from the shipped bundle.
 */
export function contentPacksJsonGuard(): Plugin {
  let isBuild = false;
  return {
    name: "content-packs-json-guard",
    enforce: "pre",
    configResolved(resolved) {
      isBuild = resolved.command === "build";
    },
    load(id) {
      const qIdx = id.indexOf("?");
      const cleanId = qIdx >= 0 ? id.slice(0, qIdx) : id;

      if (isBuild && isContentPackRawJsonId(id)) {
        return fs
          .readFile(cleanId, "utf8")
          .then((rawContent) => {
            const minified = minifyContentPackRawJson(rawContent, id);
            if (minified) {
              this.addWatchFile(cleanId);
              return minified;
            }
            return null;
          })
          .catch(() => null);
      }

      if (!isContentPackJsonId(id)) {
        return null;
      }

      return fs
        .readFile(cleanId, "utf8")
        .then((rawContent) => {
          const guarded = guardEmptyContentPackJson(rawContent, id);
          if (guarded) {
            this.addWatchFile(cleanId);
            return guarded;
          }
          return null;
        })
        .catch(() => null);
    },
  };
}

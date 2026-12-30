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

import { defineConfig } from "vitest/config";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import path from "node:path";
import fs from "node:fs";
import { currentChangelogPlugin } from "./scripts/vite-current-changelog.ts";

const pkgMeta = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf8"),
) as { version?: string };
const appVersion = typeof pkgMeta.version === "string" ? pkgMeta.version : "0.0.0";

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [currentChangelogPlugin(), svelte({ configFile: false })],
  resolve: {
    conditions: ['browser'],
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "#lib": path.resolve(import.meta.dirname, "./src/lib"),
      "$lib": path.resolve(import.meta.dirname, "./src/lib"),
      "$core": path.resolve(import.meta.dirname, "./src/core"),
      "$app": path.resolve(import.meta.dirname, "./tests/mocks/app"),
    },
  },
  test: {
    globals: true,
    environment: "happy-dom",
    setupFiles: ["./tests/setup-audio.ts"],
    server: {
      deps: {
        inline: ["@skeletonlabs/skeleton-svelte", "phosphor-svelte"],
      },
    },
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/core/**"],
      exclude: [
        "src/core/achievements/index.ts",
        "src/core/caret/index.ts",
        "src/core/classic/index.ts",
        "src/core/donate/index.ts",
        "src/core/external/index.ts",
        "src/core/hand-guide/index.ts",
        "src/core/keymap/index.ts",
        "src/core/learning/hand-guide/index.ts",
        "src/core/learning/index.ts",
        "src/core/learning/typing-meter/index.ts",
        "src/core/text-tools/index.ts",
        "src/core/typing-engine/generators/index.ts",
        "src/core/typing-engine/metrics/index.ts",
        "src/core/update/index.ts",
        "src/core/window/index.ts",
        "src/core/**/types.ts",
        "src/core/ipc/**",
      ],
      thresholds: {
        lines: 85,
        functions: 85,
        statements: 85,
      },
    },
  },
});

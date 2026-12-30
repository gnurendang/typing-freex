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

import eslint from "@eslint/js";
import tseslint from "typescript-eslint";
import pluginSvelte from "eslint-plugin-svelte";
import boundaries from "eslint-plugin-boundaries";
import svelteParser from "svelte-eslint-parser";
import globals from "globals";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginSvelte.configs["flat/recommended"],
  {
    languageOptions: {
      globals: {
        ...globals.browser,
        ...globals.node,
      },
    },
  },
  {
    files: ["**/*.ts", "**/*.svelte.ts"],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        sourceType: "module",
      },
    },
  },
  {
    files: ["*.svelte", "**/*.svelte"],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        parser: tseslint.parser,
        sourceType: "module",
        extraFileExtensions: [".svelte"],
      },
    },
  },
  {
    plugins: {
      boundaries,
    },
    settings: {
      "boundaries/elements": [
        { type: "core", pattern: "src/core/**", partialMatch: false },
        { type: "mode-classic", pattern: "src/lib/modules/modes/classic/**", partialMatch: false },
        { type: "mode-learning", pattern: "src/lib/modules/modes/learning/**", partialMatch: false },
        { type: "mode-shared", pattern: "src/lib/modules/typing-shared/**", partialMatch: false },
        { type: "games", pattern: "src/lib/modules/modes/games/**", partialMatch: false },
        { type: "games", pattern: "src/lib/modules/games/**", partialMatch: false },
        { type: "donate", pattern: "src/lib/modules/donate/**", partialMatch: false },
        { type: "update", pattern: "src/lib/modules/update/**", partialMatch: false },
        { type: "about", pattern: "src/lib/modules/about/**", partialMatch: false },
        { type: "mode-select", pattern: "src/lib/modules/mode-select/**", partialMatch: false },
        { type: "profile-logic", pattern: "src/lib/modules/profile/logic/**", partialMatch: false },
        { type: "profile-ui", pattern: "src/lib/modules/profile/components/**", partialMatch: false },
        { type: "profile", pattern: "src/lib/modules/profile/**", partialMatch: false },
        { type: "result-logic", pattern: "src/lib/modules/result/types/**", partialMatch: false },
        { type: "result-logic", pattern: "src/lib/modules/result/logic/**", partialMatch: false },
        { type: "result-ui", pattern: "src/lib/modules/result/components/**", partialMatch: false },
        { type: "result", pattern: "src/lib/modules/result/**", partialMatch: false },
        { type: "settings-store", pattern: "src/lib/modules/settings/stores/**", partialMatch: false },
        { type: "settings", pattern: "src/lib/modules/settings/**", partialMatch: false },
        { type: "analytics", pattern: "src/lib/modules/analytics/**", partialMatch: false },
        { type: "custom-text", pattern: "src/lib/modules/custom-text/**", partialMatch: false },
        { type: "database", pattern: "src/lib/modules/database/**", partialMatch: false },
        { type: "history", pattern: "src/lib/modules/history/**", partialMatch: false },
        { type: "main-menu", pattern: "src/lib/modules/main-menu/**", partialMatch: false },
        { type: "typing-sound", pattern: "src/lib/modules/typing-sound/**", partialMatch: false },
        { type: "welcome", pattern: "src/lib/modules/welcome/**", partialMatch: false },
        { type: "shared", pattern: "src/lib/shared/**", partialMatch: false },
        { type: "shell", pattern: "src/lib/shell/**", partialMatch: false },
        { type: "routes", pattern: "src/routes/**", partialMatch: false },
      ],
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      "boundaries/dependencies": [
        "error",
        {
          default: "disallow",
          policies: [
            { from: { element: { type: "core" } }, allow: [{ to: { element: { type: "core" } } }] },
            {
              from: { element: { type: "mode-classic" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "mode-classic" } } },
                { to: { element: { type: "mode-shared" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "profile" } } },
                { to: { element: { type: "profile-logic" } } },
                { to: { element: { type: "profile-ui" } } },
                { to: { element: { type: "custom-text" } } },
                { to: { element: { type: "typing-sound" } } },
                { to: { element: { type: "analytics" } } },
              ],
            },
            {
              from: { element: { type: "mode-learning" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "mode-learning" } } },
                { to: { element: { type: "mode-shared" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "typing-sound" } } },
                { to: { element: { type: "profile" } } },
              ],
            },
            {
              from: { element: { type: "mode-shared" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "mode-shared" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "settings" } } },
                { to: { element: { type: "mode-classic" } } },
              ],
            },
            {
              from: { element: { type: "games" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "games" } } },
                { to: { element: { type: "mode-shared" } } },
                { to: { element: { type: "shared" } } },
              ],
            },
            {
              from: { element: { type: "donate" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "donate" } } },
                { to: { element: { type: "shared" } } },
              ],
            },
            {
              from: { element: { type: "update" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "update" } } },
                { to: { element: { type: "shared" } } },
              ],
            },
            {
              from: { element: { type: "about" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "about" } } },
                { to: { element: { type: "shared" } } },
              ],
            },
            {
              from: { element: { type: "mode-select" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "mode-select" } } },
                { to: { element: { type: "shared" } } },
              ],
            },
            {
              from: { element: { type: "profile-logic" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "profile-logic" } } },
                { to: { element: { type: "profile" } } },
              ],
            },
            {
              from: { element: { type: "profile-ui" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "profile-ui" } } },
                { to: { element: { type: "profile-logic" } } },
                { to: { element: { type: "profile" } } },
                { to: { element: { type: "settings-store" } } },
              ],
            },
            {
              from: { element: { type: "profile" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "profile" } } },
                { to: { element: { type: "profile-logic" } } },
                { to: { element: { type: "profile-ui" } } },
                { to: { element: { type: "result-logic" } } },
                { to: { element: { type: "result-ui" } } },
                { to: { element: { type: "result" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "mode-learning" } } },
                { to: { element: { type: "analytics" } } },
              ],
            },
            {
              from: { element: { type: "result-logic" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "result-logic" } } },
              ],
            },
            {
              from: { element: { type: "result-ui" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "result-logic" } } },
                { to: { element: { type: "result-ui" } } },
                { to: { element: { type: "result" } } },
              ],
            },
            {
              from: { element: { type: "result" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "result-logic" } } },
                { to: { element: { type: "result-ui" } } },
                { to: { element: { type: "result" } } },
                { to: { element: { type: "mode-classic" } } },
                { to: { element: { type: "settings-store" } } },
              ],
            },
            {
              from: { element: { type: "settings-store" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "settings" } } },
              ],
            },
            {
              from: { element: { type: "settings" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "settings" } } },
                { to: { element: { type: "database" } } },
                { to: { element: { type: "typing-sound" } } },
                { to: { element: { type: "mode-shared" } } },
                { to: { element: { type: "mode-classic" } } },
              ],
            },
            {
              from: { element: { type: "analytics" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "analytics" } } },
              ],
            },
            {
              from: { element: { type: "custom-text" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "custom-text" } } },
                { to: { element: { type: "mode-classic" } } },
              ],
            },
            {
              from: { element: { type: "database" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "database" } } },
                { to: { element: { type: "profile" } } },
              ],
            },
            {
              from: { element: { type: "history" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "history" } } },
                { to: { element: { type: "analytics" } } },
              ],
            },
            {
              from: { element: { type: "main-menu" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "main-menu" } } },
                { to: { element: { type: "profile" } } },
                { to: { element: { type: "database" } } },
              ],
            },
            {
              from: { element: { type: "typing-sound" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "typing-sound" } } },
              ],
            },
            {
              from: { element: { type: "welcome" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "welcome" } } },
                { to: { element: { type: "profile" } } },
              ],
            },
            {
              from: { element: { type: "shared" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "settings-store" } } },
              ],
            },
            {
              from: { element: { type: "shell" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "shell" } } },
                { to: { element: { type: "donate" } } },
                { to: { element: { type: "update" } } },
                { to: { element: { type: "about" } } },
                { to: { element: { type: "mode-select" } } },
                { to: { element: { type: "profile" } } },
                { to: { element: { type: "profile-logic" } } },
                { to: { element: { type: "profile-ui" } } },
                { to: { element: { type: "result-logic" } } },
                { to: { element: { type: "result-ui" } } },
                { to: { element: { type: "result" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "settings" } } },
                { to: { element: { type: "typing-sound" } } },
                { to: { element: { type: "mode-shared" } } },
                { to: { element: { type: "mode-classic" } } },
              ],
            },
            {
              from: { element: { type: "routes" } },
              allow: [
                { to: { element: { type: "core" } } },
                { to: { element: { type: "shared" } } },
                { to: { element: { type: "shell" } } },
                { to: { element: { type: "donate" } } },
                { to: { element: { type: "update" } } },
                { to: { element: { type: "about" } } },
                { to: { element: { type: "mode-select" } } },
                { to: { element: { type: "profile" } } },
                { to: { element: { type: "profile-logic" } } },
                { to: { element: { type: "profile-ui" } } },
                { to: { element: { type: "result-logic" } } },
                { to: { element: { type: "result-ui" } } },
                { to: { element: { type: "result" } } },
                { to: { element: { type: "settings-store" } } },
                { to: { element: { type: "settings" } } },
                { to: { element: { type: "analytics" } } },
                { to: { element: { type: "custom-text" } } },
                { to: { element: { type: "database" } } },
                { to: { element: { type: "history" } } },
                { to: { element: { type: "main-menu" } } },
                { to: { element: { type: "typing-sound" } } },
                { to: { element: { type: "welcome" } } },
                { to: { element: { type: "mode-shared" } } },
                { to: { element: { type: "mode-classic" } } },
                { to: { element: { type: "mode-learning" } } },
                { to: { element: { type: "games" } } },
                { to: { element: { type: "routes" } } },
              ],
            },
          ],
        },
      ],
      "no-control-regex": "off",
      "no-restricted-properties": [
        "error",
        {
          object: "navigator",
          property: "mediaDevices",
          message: "Strictly offline app: never access navigator.mediaDevices (triggers OS camera/mic popups in WebKitGTK/WKWebView).",
        },
        {
          property: "getUserMedia",
          message: "Strictly offline app: camera/microphone capture APIs are forbidden.",
        },
        {
          property: "enumerateDevices",
          message: "Strictly offline app: media capture device enumeration is forbidden.",
        },
      ],
      "svelte/no-at-html-tags": "warn",
      "svelte/no-navigation-without-resolve": "off",
    },
  },
  {
    files: ["src/core/**/*.ts", "src/lib/**/logic/**/*.ts", "src/lib/modules/result/types/**/*.ts"],
    ignores: [
      "**/*.test.ts",
      "**/*.svelte.ts",
      "src/core/ipc/client.ts",
      "src/core/ipc/mock.ts",
      "src/core/ipc/mock/**/*.ts",
      "src/core/sound/**/*.ts",
      "src/lib/modules/typing-shared/logic/tape-dom-reader.ts",
      "src/lib/modules/custom-text/logic/gutter-dom-reader.ts",
      "src/lib/modules/analytics/logic/analytics-events.ts",
      "src/lib/shell/logic/scroll-reset.ts",
      "src/lib/modules/modes/learning/logic/hand-sprite-preloader.ts",
    ],
    rules: {
      "no-restricted-globals": [
        "error",
        { name: "window", message: "Pure core/logic modules must stay DOM-free (UNIX Rule of Separation)." },
        { name: "document", message: "Pure core/logic modules must stay DOM-free (UNIX Rule of Separation)." },
        { name: "HTMLElement", message: "Pure core/logic modules must stay DOM-free (UNIX Rule of Separation)." },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["svelte", "svelte/*"], message: "Pure core/logic modules must stay Svelte-free." },
            { group: ["$app", "$app/*"], message: "Pure core/logic modules must stay SvelteKit-runtime-free." },
            { group: ["@tauri-apps/*"], message: "Pure core/logic modules must stay Tauri-IPC-free (use src/core/ipc/*)." },
            { group: ["#lib/*", "#modules/*", "#shell/*", "@/lib/*"], message: "Do not couple pure core/logic modules to UI/store modules." },
          ],
        },
      ],
    },
  },
  {
    ignores: [
      ".svelte-kit/**",
      "dist/**",
      "node_modules/**",
      "src-tauri/**",
      "coverage/**",
      "*.config.*",
      "scripts/**",
      "static/**",
      "public/**",
    ],
  }
);

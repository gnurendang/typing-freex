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

import adapter from "@sveltejs/adapter-static";
import { sveltekit } from "@sveltejs/kit/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin, type ServerOptions } from "vite";
import path from "node:path";
import fs from "node:fs";
import process from "node:process";
import { contentPacksJsonGuard } from "./scripts/vite-content-packs-json-guard.ts";
import { currentChangelogPlugin } from "./scripts/vite-current-changelog.ts";

const pkgMeta = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, "package.json"), "utf8"),
) as { version?: string };
const appVersion = typeof pkgMeta.version === "string" ? pkgMeta.version : "0.0.0";

/**
 * Guard plugin: prevents @tailwindcss/vite (enforce:"pre") from crashing
 * when vite-plugin-svelte's virtual CSS module load returns unprocessed
 * script content during cold-start race conditions.
 *
 * Both this plugin and @tailwindcss/vite use enforce:"pre", but this
 * plugin appears first in the array so Vite calls its transform first.
 */
function svelteStyleGuard(): Plugin {
  return {
    name: "svelte-style-guard",
    enforce: "pre",
    transform(code, id) {
      if (!id.includes("?svelte&type=style&lang.css")) return;
      const trimmed = code.trimStart();
      if (
        trimmed.startsWith("<script") ||
        trimmed.startsWith("<svelte:") ||
        trimmed.startsWith("<!--") ||
        trimmed.startsWith("{#") ||
        trimmed.startsWith("{@") ||
        trimmed.startsWith("import ") ||
        trimmed.startsWith("import{") ||
        trimmed.startsWith("export ") ||
        trimmed.startsWith("export{") ||
        code.includes("</script>")
      ) {
        return { code: "/* svelte css pending */", map: null };
      }
    },
  };
}

const host = process.env.TAURI_DEV_HOST;
const isDebug = process.env.DEBUG === "true";

const serverConfig: ServerOptions = {
  port: 1420,
  strictPort: true,
  host: host || false,
  fs: {
    allow: [path.resolve(import.meta.dirname)],
  },
  watch: {
    ignored: [
      "**/src-tauri/**",
      "**/dist/**",
      "**/dist.*/**",
      "**/raw-artifacts/**",
      "**/incoming-artifacts/**",
      "**/release-assets/**",
      "**/flatpak/**",
      "**/coverage/**",
    ],
  },
};

if (host) {
  serverConfig.hmr = {
    protocol: "ws",
    host,
    port: 1421,
  };
}

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [
    svelteStyleGuard(),
    contentPacksJsonGuard(),
    currentChangelogPlugin(),
    sveltekit({
      adapter: adapter({
        pages: "dist",
        assets: "dist",
        fallback: "index.html",
        precompress: false,
        strict: false,
      }),
    }),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "$core": path.resolve(import.meta.dirname, "./src/core"),
    },
  },
  ssr: {
    noExternal: ["@sveltejs/kit", /@sveltejs\/kit/],
  },
  clearScreen: false,
  server: serverConfig,
  build: {
    sourcemap: false,
    minify: "terser", // Menggunakan Terser untuk kompresi JS yang lebih agresif dibanding esbuild
    terserOptions: {
      compress: {
        drop_console: !isDebug, // Menghapus console.log otomatis pada mode release
        drop_debugger: !isDebug, // Menghapus debugger otomatis
        pure_funcs: !isDebug ? ["console.info", "console.error", "console.warn"] : [],
      },
      mangle: true, // Menyamarkan nama variabel & fungsi agar kode menjadi sangat pendek
    },
    cssMinify: "lightningcss", // Menggunakan Lightning CSS yang sangat cepat dan maksimal mengecilkan CSS Tailwind
    reportCompressedSize: false, // Mempercepat proses build dengan tidak menghitung ulang ukuran gzip di terminal
    chunkSizeWarningLimit: 500,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "svelte-runtime",
              test: /node_modules[\\/]svelte[\\/]/,
              priority: 30,
            },
            {
              name: "phosphor-icons-a",
              test: /node_modules[\\/]phosphor-svelte[\\/]lib[\\/][A-La-l][^\\/]*\.svelte$/,
              priority: 20,
            },
            {
              name: "phosphor-icons-b",
              test: /node_modules[\\/]phosphor-svelte[\\/]lib[\\/][M-Zm-z][^\\/]*\.svelte$/,
              priority: 20,
            },
            {
              name: "achievements-core",
              test: /src[\\/]core[\\/]achievements[\\/]/,
              priority: 15,
            },
            {
              name: "content-packs-learning",
              test: /content-packs[\\/]learning[\\/]/,
              priority: 15,
            },
            {
              name: "content-packs-quotes",
              test: /content-packs[\\/](?:quotes|tech)[\\/]/,
              priority: 14,
            },
            {
              name: "content-packs-wordlists",
              test: /content-packs[\\/]wordlists[\\/]/,
              priority: 14,
            },
            {
              name: "trophy-svg-ach",
              test: /src[\\/]lib[\\/]modules[\\/]profile[\\/]components[\\/]trophies[\\/][^\\/]+\.svelte$/,
              priority: 15,
            },
            {
              name: "trophy-svg-adv",
              test: /src[\\/]lib[\\/]modules[\\/]profile[\\/]components[\\/]trophies[\\/]advancements[\\/]/,
              priority: 15,
            },
          ],
        },
      },
    },
  },
});



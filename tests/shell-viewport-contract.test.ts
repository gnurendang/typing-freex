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
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(import.meta.dirname, "..");

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), "utf8");
}

describe("Shell viewport height chain & anti-blank-screen contracts", () => {
  it("uses concrete #app height chain instead of display: contents in app.html and base.css", () => {
    const appHtml = readRepoFile("src/app.html");
    expect(appHtml).toContain('<div id="app">%sveltekit.body%</div>');
    expect(appHtml).not.toContain('style="display: contents"');

    const baseCss = readRepoFile("src/lib/shared/styles/base.css");
    expect(baseCss).toMatch(/#app\s*\{[^}]*height:\s*100%/);
    expect(baseCss).toMatch(/#app\s*\{[^}]*min-height:\s*0/);
    expect(baseCss).toMatch(/#app\s*\{[^}]*display:\s*flex/);
  });

  it("keeps flex-1 min-h-0 across layout, window chrome, shell, and fullscreen views", () => {
    const files = [
      "src/routes/+layout.svelte",
      "src/lib/shell/window-chrome/WindowChromeFrame.svelte",
      "src/lib/shell/AppShell.svelte",
      "src/lib/modules/main-menu/components/MainMenuView.svelte",
      "src/lib/modules/modes/classic/components/TypingArena.svelte",
      "src/lib/modules/modes/learning/components/LearningView.svelte",
    ];
    for (const file of files) {
      const content = readRepoFile(file);
      expect(content, `${file} missing flex-1`).toContain("flex-1");
      expect(content, `${file} missing min-h-0`).toContain("min-h-0");
    }

    const modeSelectCss = readRepoFile("src/lib/modules/mode-select/components/ModeSelectView.css");
    expect(modeSelectCss).toMatch(/\.mode-select-page\s*\{[^}]*flex:\s*1 0 auto;/);
  });

  it("never traps fixed ThemeFab inside contain: layout on WindowChromeFrame", () => {
    const chrome = readRepoFile("src/lib/shell/window-chrome/WindowChromeFrame.svelte");
    expect(chrome).toContain("contain: style;");
    expect(chrome).not.toMatch(/\.tf-window-frame\s*\{[^}]*contain:\s*layout/);

    const layout = readRepoFile("src/routes/+layout.svelte");
    const chromeCloseIdx = layout.indexOf("</WindowChromeFrameComponent>");
    const fabIdx = layout.indexOf("<ThemeFabComponent");
    expect(chromeCloseIdx).toBeGreaterThan(-1);
    expect(fabIdx).toBeGreaterThan(chromeCloseIdx);

    const themeFab = readRepoFile("src/lib/shared/ui/ThemeFab.svelte");
    expect(themeFab).toContain("use:portal={true}");
  });

  it("permits blob: sprites in Tauri CSP and never exposes navigator.mediaDevices", () => {
    const tauriConf = readRepoFile("src-tauri/tauri.conf.json");
    expect(tauriConf).toMatch(/img-src\s+'self'\s+data:\s+blob:/);

    const routeGuard = readRepoFile("src/lib/shared/audio/output-route-guard.ts")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    expect(routeGuard).not.toContain("mediaDevices");

    const flatpak = readRepoFile("flatpak/com.typing_freex.app.yml");
    expect(flatpak).not.toContain("WEBKIT_DISABLE_DMABUF_RENDERER=0");
  });
});

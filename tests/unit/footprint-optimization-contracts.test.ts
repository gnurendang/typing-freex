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
import { describe, expect, it } from 'vitest';
import {
  SPRITE_CELL_PIXEL_HEIGHT,
  SPRITE_CELL_PIXEL_WIDTH,
  SPRITE_SHEET_PIXEL_HEIGHT,
  SPRITE_SHEET_PIXEL_WIDTH,
} from '@/core/learning/hand-sprite-guide';
import { minifyContentPackRawJson } from '../../scripts/vite-content-packs-json-guard';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

describe('Footprint, Zero-Lag Runtime, & UNIX Modularity Anti-Regression Contracts', () => {
  it('enforces size-optimized Cargo release profile and eliminates duplicate Rust content bundles', () => {
    const cargoToml = readRepoFile('src-tauri/Cargo.toml');
    const buildRs = readRepoFile('src-tauri/build.rs');
    const contentRs = readRepoFile('src-tauri/src/commands/content.rs');

    expect(cargoToml).toContain('opt-level = "s"');
    expect(cargoToml).not.toContain('opt-level = 2');

    expect(buildRs).toContain('cargo:rerun-if-changed=../content-packs/tech');
    expect(buildRs).not.toContain('wordlists_bundle.json');
    expect(buildRs).not.toContain('quotes_bundle.json');

    expect(contentRs).not.toContain('CACHED_WORDLISTS_BUNDLE');
    expect(contentRs).not.toContain('CACHED_QUOTES_BUNDLE');
    expect(contentRs).toContain('languages_summary.json');
  });

  it('compacts content-pack ?raw JSON payloads in production builds without altering source JSON', () => {
    const sample = '{\n  "id": "english_1k",\n  "items": [\n    "the",\n    "be"\n  ]\n}\n';
    const result = minifyContentPackRawJson(
      sample,
      '/repo/content-packs/wordlists/languages/en/english_1k.json?raw',
    );
    expect(result).toBeDefined();
    expect(result?.code).toBe('export default "{\\"id\\":\\"english_1k\\",\\"items\\":[\\"the\\",\\"be\\"]}";');
  });

  it('enforces compact borderless 3744x2080 hand spritesheet and zero-blob runtime preloader', () => {
    expect(SPRITE_SHEET_PIXEL_WIDTH).toBe(3744);
    expect(SPRITE_SHEET_PIXEL_HEIGHT).toBe(2080);
    expect(SPRITE_CELL_PIXEL_WIDTH).toBe(624);
    expect(SPRITE_CELL_PIXEL_HEIGHT).toBe(416);

    const preloaderSrc = readRepoFile('src/lib/modules/modes/learning/logic/hand-sprite-preloader.ts');
    expect(preloaderSrc).not.toContain('canvas.toBlob');
    expect(preloaderSrc).not.toContain('URL.createObjectURL');
  });

  it('enforces binary/asset-resolver audio preload, Arc buffer sharing, and unified CPAL stream builder', () => {
    const audioCmds = readRepoFile('src-tauri/src/commands/audio.rs');
    const audioEngine = readRepoFile('src-tauri/src/audio/engine.rs');
    const audioDevice = readRepoFile('src-tauri/src/audio/device.rs');
    const nativeEngine = readRepoFile('src/lib/shared/audio/native-sound-engine.ts');

    expect(audioCmds).toContain('pub fn audio_register_bundled_sample');
    expect(audioCmds).toContain('pub fn audio_register_sample_raw');
    expect(audioEngine).toContain('RwLock<HashMap<String, Arc<SampleData>>>');
    expect(audioDevice).toContain('fn build_typed_output_stream');
    expect(audioDevice).toContain('fn render_stereo_f32_mapped');
    expect(nativeEngine).toContain("'audio_register_bundled_sample'");
    expect(nativeEngine).toContain("'audio_register_sample_raw'");
  });

  it('enforces zero-blur focus transitions, >=0.8125rem UI floor, and modular ThemeFabPopover', () => {
    const arena = readRepoFile('src/lib/modules/modes/classic/components/TypingArena.svelte');
    const learningHeader = readRepoFile('src/lib/modules/modes/learning/components/LearningHeader.svelte');
    const mainMenu = readRepoFile('src/lib/modules/main-menu/components/MainMenuView.svelte');
    const keymap = readRepoFile('src/lib/modules/typing-shared/components/Keymap.svelte');
    const themeFab = readRepoFile('src/lib/shared/ui/ThemeFab.svelte');

    expect(arena).not.toContain('blur-[3px]');
    expect(arena).not.toContain('transition-[max-width]');
    expect(learningHeader).not.toContain('blur-[1.5px]');
    expect(mainMenu).not.toContain('text-[10px]');
    expect(mainMenu).not.toContain('text-[11px]');
    expect(keymap).not.toContain('--color-ios-');
    expect(themeFab).toContain('ThemeFabPopover');
  });
});

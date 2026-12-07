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

import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import {
  MODE_SELECT_DEFINITIONS,
  findModeDefinition,
} from '#lib/modules/mode-select/logic/mode-select-registry.js';
import {
  buildModeRibbonViewModels,
  buildModeSelectHeaderViewModel,
  resolveRibbonFocusState,
} from '#lib/modules/mode-select/logic/mode-select-presenter.js';
import {
  classifyModeSelectKeyEvent,
  resolveNextModeIndex,
} from '#lib/modules/mode-select/logic/mode-select-navigation.js';
import ModeSelectView from '#lib/modules/mode-select/components/ModeSelectView.svelte';
import ModeRibbon from '#lib/modules/mode-select/components/ModeRibbon.svelte';
import ModeSelectHeader from '#lib/modules/mode-select/components/ModeSelectHeader.svelte';
import ModeSelectFooter from '#lib/modules/mode-select/components/ModeSelectFooter.svelte';

const ROOT_DIR = resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return readFileSync(resolve(ROOT_DIR, relPath), 'utf8');
}

describe('Mode Select 5-Stage UNIX Pipeline', () => {
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
    document.body.innerHTML = '';
  });

  it('exposes accurate mode catalog and projects EN/ID view models without stale counts or capsule slop', () => {
    expect(MODE_SELECT_DEFINITIONS.map((m) => m.key)).toEqual(['classic', 'learning', 'games']);
    expect(MODE_SELECT_DEFINITIONS.map((m) => m.stagger)).toEqual(['left', 'right', 'left']);
    expect(findModeDefinition('arena')?.key).toBe('classic');

    i18n.setLocale('en');
    const headerEn = buildModeSelectHeaderViewModel(i18n.t);
    expect(headerEn.title).toBe('Select Mode');
    expect(headerEn.backLabel).toBe('Back');

    const vmsEn = buildModeRibbonViewModels(MODE_SELECT_DEFINITIONS, 0, null, i18n.t);
    expect(vmsEn).toHaveLength(3);
    expect(vmsEn[0]?.subtitle).toBe('Time · Words · Quote · Tech · Zen · Custom');
    expect(vmsEn[0]?.statusLabel).toBeNull();
    expect(vmsEn[1]?.subtitle).toBe('16 Chapters · 116 Lessons · Certificates');
    expect(vmsEn[1]?.description).not.toContain('weak-key clinics');
    expect(vmsEn[1]?.description).toContain('TypingMeter');
    expect(vmsEn[1]?.statusLabel).toBeNull();
    expect(vmsEn[2]?.available).toBe(false);
    expect(vmsEn[2]?.statusLabel).toBe('Coming soon');

    i18n.setLocale('id');
    const vmsId = buildModeRibbonViewModels(MODE_SELECT_DEFINITIONS, 1, 'games', i18n.t);
    expect(vmsId[0]?.subtitle).toBe('Waktu · Kata · Kutipan · Teknis · Zen · Kustom');
    expect(vmsId[1]?.subtitle).toBe('16 Bab · 116 Pelajaran · Sertifikat');
    expect(vmsId[1]?.focusState).toBe('focused');
    expect(vmsId[2]?.focusState).toBe('flash');
    expect(vmsId[2]?.statusLabel).toBe('Segera hadir');

    expect(resolveRibbonFocusState('classic', 0, 1, null)).toBe('idle');
  });

  it('navigates cyclically and suppresses keyboard hijack when overlays or Back button are active', () => {
    expect(resolveNextModeIndex(0, -1, 3)).toBe(2);
    expect(resolveNextModeIndex(2, 1, 3)).toBe(0);

    const baseInput = {
      defaultPrevented: false,
      isComposing: false,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      hasBlockingOverlay: false,
      isBackButtonFocused: false,
      isFormControlFocused: false,
    };

    expect(classifyModeSelectKeyEvent({ ...baseInput, key: 'ArrowDown' }, 3)).toEqual({
      type: 'move',
      delta: 1,
    });
    expect(classifyModeSelectKeyEvent({ ...baseInput, key: 'ArrowUp' }, 3)).toEqual({
      type: 'move',
      delta: -1,
    });
    expect(classifyModeSelectKeyEvent({ ...baseInput, key: 'Home' }, 3)).toEqual({
      type: 'jump',
      index: 0,
    });
    expect(classifyModeSelectKeyEvent({ ...baseInput, key: 'End' }, 3)).toEqual({
      type: 'jump',
      index: 2,
    });
    expect(classifyModeSelectKeyEvent({ ...baseInput, key: 'Enter' }, 3)).toEqual({
      type: 'activate_focused',
    });
    expect(classifyModeSelectKeyEvent({ ...baseInput, key: 'Escape' }, 3)).toEqual({
      type: 'back',
    });

    // Guard 1: Enter/Space while Back button is focused must NOT trigger activate_focused
    expect(
      classifyModeSelectKeyEvent(
        { ...baseInput, key: 'Enter', isBackButtonFocused: true },
        3,
      ),
    ).toEqual({ type: 'none' });

    // Guard 2: Blocking dialog or ThemeFab menu suppresses all background navigation
    expect(
      classifyModeSelectKeyEvent(
        { ...baseInput, key: 'ArrowDown', hasBlockingOverlay: true },
        3,
      ),
    ).toEqual({ type: 'none' });
    expect(
      classifyModeSelectKeyEvent(
        { ...baseInput, key: 'Escape', hasBlockingOverlay: true },
        3,
      ),
    ).toEqual({ type: 'none' });
  });

  it('renders ModeSelectHeader, ModeSelectFooter, ModeRibbon, and ModeSelectView cleanly without AI slop', async () => {
    i18n.setLocale('en');

    const { container: headerContainer, getByRole: getHeaderRole } = render(ModeSelectHeader, {
      props: {
        viewModel: { title: 'Select Mode', backLabel: 'Back' },
        onback: vi.fn(),
      },
    });
    expect(getHeaderRole('heading', { level: 1 }).textContent).toBe('Select Mode');
    expect(headerContainer.querySelector('.mode-header__badge')).toBeNull();
    expect(headerContainer.querySelector('[data-mode-select-back="true"]')).not.toBeNull();
    cleanup();

    const { container: footerContainer } = render(ModeSelectFooter, {
      props: { navHint: '↑↓ Navigate · Enter Select · Esc Back' },
    });
    expect(footerContainer.textContent).toContain('↑↓ Navigate');
    cleanup();

    const vms = buildModeRibbonViewModels(MODE_SELECT_DEFINITIONS, 0, null, i18n.t);
    const onselect = vi.fn();
    const { container: ribbonContainer } = render(ModeRibbon, {
      props: {
        viewModel: vms[1]!,
        onselect,
        onfocus: vi.fn(),
      },
    });
    expect(ribbonContainer.querySelector('.mode-ribbon__badge')).toBeNull();
    expect(ribbonContainer.querySelector('.mode-ribbon__frame')).not.toBeNull();
    expect(ribbonContainer.querySelector('.mode-ribbon__surface')).not.toBeNull();
    expect(ribbonContainer.textContent).toContain('16 Chapters · 116 Lessons · Certificates');
    cleanup();

    const { container: viewContainer } = render(ModeSelectView);
    expect(viewContainer.querySelectorAll('.mode-ribbon[role="button"]')).toHaveLength(3);
    expect(viewContainer.querySelector('.mode-orb')).toBeNull();
    expect(viewContainer.querySelector('.ascii-hud')).toBeNull();
    expect(viewContainer.querySelector('.ascii-dot')).toBeNull();

    // Verify ArrowDown shifts focus state to Learning ribbon
    await fireEvent.keyDown(window, { key: 'ArrowDown' });
    const ribbons = viewContainer.querySelectorAll('.mode-ribbon[role="button"]');
    expect(ribbons[1]?.className).toContain('mode-ribbon--focused');
  });

  it('enforces anti-AI-slop, edge-docking, semantic tokens, and >= 13px typography across Mode Select sources', () => {
    const modeSelectFiles = [
      'src/lib/modules/mode-select/types/mode-select.types.ts',
      'src/lib/modules/mode-select/logic/mode-select-registry.ts',
      'src/lib/modules/mode-select/logic/mode-select-presenter.ts',
      'src/lib/modules/mode-select/logic/mode-select-navigation.ts',
      'src/lib/modules/mode-select/controllers/mode-select.controller.svelte.ts',
      'src/lib/modules/mode-select/components/ModeSelectHeader.svelte',
      'src/lib/modules/mode-select/components/ModeSelectFooter.svelte',
      'src/lib/modules/mode-select/components/ModeRibbon.svelte',
      'src/lib/modules/mode-select/components/AsciiArtCanvas.svelte',
      'src/lib/modules/mode-select/components/ModeSelectView.svelte',
      'src/lib/modules/mode-select/components/ModeSelectView.css',
      'src/lib/modules/mode-select/components/ModeRibbon.css',
    ];

    for (const filePath of modeSelectFiles) {
      const src = readRepoFile(filePath);
      expect(src, `${filePath} must not contain legacy ios tokens`).not.toMatch(/--color-ios-|(?:bg|text|border)-ios-/);
      expect(src, `${filePath} must not use blur filters`).not.toContain('backdrop-filter');
      expect(src, `${filePath} must not use filter: blur`).not.toContain('filter: blur');
      expect(src, `${filePath} must not use transition: all or transition-all`).not.toMatch(/transition:\s*all|transition-all/);
      expect(src, `${filePath} must not use animate-pulse or animate-bounce`).not.toMatch(/animate-pulse|animate-bounce/);
      expect(src, `${filePath} must not use text-3xs or text-2xs`).not.toMatch(/\btext-(?:2xs|3xs)\b/);
      expect(src, `${filePath} must not contain hardcoded hex colors`).not.toMatch(/#[0-9a-fA-F]{6}\b/);
    }

    const viewCss = readRepoFile('src/lib/modules/mode-select/components/ModeSelectView.css');
    expect(viewCss).toContain('padding: 0;');
    expect(viewCss).toContain('max-width: none;');
    expect(viewCss).toContain('min-height: 44px;');
    expect(viewCss).not.toContain('mode-orb');

    const ribbonCss = readRepoFile('src/lib/modules/mode-select/components/ModeRibbon.css');
    expect(ribbonCss).not.toContain('font-size: 0.75rem');
    expect(ribbonCss).not.toContain('font-size: 0.6875rem');
    expect(ribbonCss).not.toContain('font-size: 0.625rem');
    expect(ribbonCss).not.toContain('font-size: 0.5625rem');
    expect(ribbonCss).toContain('text-align: left;');
    expect(ribbonCss).toContain('margin-left: -12px;');
    expect(ribbonCss).toContain('margin-right: -12px;');
    expect(ribbonCss).toContain('translate3d(12px, 0, 0)');
    expect(ribbonCss).toContain('translate3d(-12px, 0, 0)');
    expect(ribbonCss).toContain('outline: none;');
    expect(ribbonCss).toContain(":focus-visible:not(input):not(textarea):not(select)");

    const asciiCanvas = readRepoFile('src/lib/modules/mode-select/components/AsciiArtCanvas.svelte');
    expect(asciiCanvas).not.toContain('ascii-hud');
    expect(asciiCanvas).not.toContain('ascii-dot');
    expect(asciiCanvas).not.toContain('ascii-scanline-sweep');
    expect(asciiCanvas).not.toContain('ascii-cursor-blink');
  });
});

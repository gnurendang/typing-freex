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
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  resolveCardChromeHeightPx,
  resolveClassicArenaLayout,
  resolveClassicStagePlacement,
  type ArenaFontSizePreset,
  type ArenaVisualAssist,
} from '@/core/classic';
import {
  buildCardlessHeaderViewModel,
  resolveArenaSurfaceVariant,
} from '#lib/modules/modes/classic/logic/arena-surface-presenter.js';
import type { ArenaCardlessHeaderInput } from '#lib/modules/modes/classic/types/arena-ui.types.js';
import ArenaCardlessHeader from '#lib/modules/modes/classic/components/arena/ArenaCardlessHeader.svelte';
import ArenaSurfaceFrame from '#lib/modules/modes/classic/components/arena/ArenaSurfaceFrame.svelte';
import ModeBarCustomizeDrawer from '#lib/modules/modes/classic/components/ModeBarCustomizeDrawer.svelte';
import { DEFAULT_SETTINGS, SETTING_DB_KEYS } from '#lib/modules/settings/logic/settings-defaults.js';
import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
import { useTypingStore } from '#lib/modules/modes/classic/stores/typing.store.svelte.js';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

function makeHeaderInput(overrides: Partial<ArenaCardlessHeaderInput> = {}): ArenaCardlessHeaderInput {
  return {
    mode: 'time',
    difficulty: 'normal',
    isRunning: false,
    showLiveStats: true,
    speedDisplay: '68',
    accuracyDisplay: '98',
    speedUnit: 'wpm',
    timeRemainingSeconds: 30,
    remainingWordsCount: '0/25',
    quoteWordsCount: '0/20',
    zenSpacesCount: 0,
    customText: '',
    customTextTitle: '',
    customTimeLimit: null,
    isSelectingCustomText: false,
    wordlistLanguage: 'english',
    quoteLanguage: 'english',
    techLanguage: 'random',
    randomLabel: 'Random',
    zenLabel: 'Zen',
    customFallbackLabel: 'Custom',
    ...overrides,
  };
}

describe('Classic Arena Surface & Cardless 5-Stage UNIX Pipeline', () => {
  const settingsStore = useSettingsStore();
  const typingStore = useTypingStore();
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
    settingsStore.resetSettingsState();
    typingStore.resetTypingState();
  });

  it('preserves Card mode layout budget and computes bounded Cardless budgets across viewports', () => {
    const baseInput = {
      stageWidthPx: 1024,
      stageHeightPx: 620,
      fontSizePreset: 'md' as const,
      visibleLines: 3,
      tapeEnabled: false,
      showLiveStats: true,
      isCustomDrawerOpen: false,
      visualAssist: 'none' as const,
      keymapSize: 1.0,
      keymapStyle: 'staggered' as const,
      keymapShowKeys: 'full' as const,
      handGuideSize: 1.0,
      handGuideHands: 'both' as const,
    };

    const cardDefault = resolveClassicArenaLayout(baseInput);
    const cardExplicit = resolveClassicArenaLayout({ ...baseInput, arenaCardless: false });
    expect(cardExplicit).toEqual(cardDefault);

    const cardlessDesktop = resolveClassicArenaLayout({ ...baseInput, arenaCardless: true });
    expect(cardlessDesktop.estimatedTotalHeightPx).toBeLessThanOrEqual(620 - 8);
    expect(cardlessDesktop.effectiveVisibleLines).toBe(3);

    const cardlessTinyWithAssist = resolveClassicArenaLayout({
      ...baseInput,
      stageWidthPx: 360,
      stageHeightPx: 320,
      visibleLines: 5,
      arenaCardless: true,
      visualAssist: 'keymap',
    });
    expect(cardlessTinyWithAssist.estimatedTotalHeightPx).toBeLessThanOrEqual(320 - 8);
    expect(cardlessTinyWithAssist.fontSizePx).toBeGreaterThanOrEqual(10);

    const cardlessWithHandTape = resolveClassicArenaLayout({
      ...baseInput,
      stageWidthPx: 800,
      stageHeightPx: 480,
      tapeEnabled: true,
      arenaCardless: true,
      visualAssist: 'hand_guide',
    });
    expect(cardlessWithHandTape.effectiveVisibleLines).toBe(1);
    expect(cardlessWithHandTape.estimatedTotalHeightPx).toBeLessThanOrEqual(480 - 8);
  });

  it('maintains 0px visual-assist parity between Card and Cardless across modes, presets, lines, stats, and viewports', () => {
    const assists: readonly ArenaVisualAssist[] = ['keymap', 'hand_guide'];
    const statsFlags: readonly boolean[] = [true, false];
    const presets: readonly ArenaFontSizePreset[] = ['xs', 'sm', 'md', 'lg', 'xl'];
    const linesList: readonly number[] = [1, 2, 3, 4, 5];
    const tapeFlags: readonly boolean[] = [false, true];
    const stages = [
      { width: 1440, height: 900 },
      { width: 1024, height: 620 },
      { width: 800, height: 480 },
      { width: 360, height: 320 },
    ];

    for (const stage of stages) {
      for (const visualAssist of assists) {
        for (const showLiveStats of statsFlags) {
          for (const fontSizePreset of presets) {
            for (const visibleLines of linesList) {
              for (const tapeEnabled of tapeFlags) {
                const input = {
                  stageWidthPx: stage.width,
                  stageHeightPx: stage.height,
                  fontSizePreset,
                  visibleLines,
                  tapeEnabled,
                  showLiveStats,
                  isCustomDrawerOpen: false,
                  visualAssist,
                  keymapSize: 1.0,
                  keymapStyle: 'staggered' as const,
                  keymapShowKeys: 'full' as const,
                  handGuideSize: 1.0,
                  handGuideHands: 'both' as const,
                };

                const cardSpec = resolveClassicArenaLayout({ ...input, arenaCardless: false });
                const cardlessSpec = resolveClassicArenaLayout({ ...input, arenaCardless: true });

                expect(cardlessSpec.density).toBe(cardSpec.density);
                expect(cardlessSpec.assistMarginTopPx).toBe(cardSpec.assistMarginTopPx);
                expect(cardlessSpec.effectiveKeymapScale).toBe(cardSpec.effectiveKeymapScale);
                expect(cardlessSpec.effectiveHandGuideScale).toBe(cardSpec.effectiveHandGuideScale);
                expect(cardlessSpec.fontSizePx).toBe(cardSpec.fontSizePx);
                expect(cardlessSpec.lineHeightPx).toBe(cardSpec.lineHeightPx);
                expect(cardlessSpec.rowGapPx).toBe(cardSpec.rowGapPx);
                expect(cardlessSpec.effectiveVisibleLines).toBe(cardSpec.effectiveVisibleLines);
                expect(cardlessSpec.estimatedTotalHeightPx).toBeLessThanOrEqual(stage.height - 8);

                const placement = resolveClassicStagePlacement(
                  { arenaCardless: true, showLiveStats, visualAssist },
                  cardSpec,
                  cardlessSpec,
                );
                const expectedSurfaceHeight =
                  resolveCardChromeHeightPx(cardSpec.density, showLiveStats) +
                  cardSpec.estimatedWordStreamHeightPx;
                expect(placement.surfaceSlotMinHeightPx).toBe(expectedSurfaceHeight);
                expect(placement.cardlessRestartPlacement).toBe(
                  showLiveStats ? 'below' : 'header_right',
                );
                expect(placement.restartOverlapSafePx).toBeGreaterThanOrEqual(0);
              }
            }
          }
        }
      }
    }
  });

  it('resolves surface variant and header view-model cleanly across all 6 modes', () => {
    expect(resolveArenaSurfaceVariant(false, false)).toBe('card');
    expect(resolveArenaSurfaceVariant(true, true)).toBe('card');
    expect(resolveArenaSurfaceVariant(true, false)).toBe('cardless');

    const idleTime = buildCardlessHeaderViewModel(makeHeaderInput());
    expect(idleTime.showPrimaryCounter).toBe(false);
    expect(idleTime.showInlineLiveStats).toBe(false);
    expect(idleTime.showGlobeIcon).toBe(true);
    expect(idleTime.contextLabel).toBe('English');
    expect(idleTime.showRestartButton).toBe(true);

    const runningWords = buildCardlessHeaderViewModel(
      makeHeaderInput({
        mode: 'words',
        isRunning: true,
        remainingWordsCount: '12/25',
        speedUnit: 'cpm',
        speedDisplay: '340',
        difficulty: 'expert',
      }),
    );
    expect(runningWords.showPrimaryCounter).toBe(true);
    expect(runningWords.primaryCounterText).toBe('12/25');
    expect(runningWords.showInlineLiveStats).toBe(true);
    expect(runningWords.speedUnitLabel).toBe('CPM');
    expect(runningWords.difficultyAccent).toBe('expert');

    const zenIdle = buildCardlessHeaderViewModel(
      makeHeaderInput({ mode: 'zen', difficulty: 'master' }),
    );
    expect(zenIdle.showGlobeIcon).toBe(false);
    expect(zenIdle.contextLabel).toBe('Zen');
    expect(zenIdle.difficultyAccent).toBeNull();

    const customSelecting = buildCardlessHeaderViewModel(
      makeHeaderInput({ mode: 'custom', customText: '', isSelectingCustomText: true }),
    );
    expect(customSelecting.isCustomPassageActionable).toBe(false);
    expect(customSelecting.showRestartButton).toBe(false);

    const customActive = buildCardlessHeaderViewModel(
      makeHeaderInput({
        mode: 'custom',
        customText: 'hello world',
        customTextTitle: 'My Drill',
        isRunning: true,
        showLiveStats: false,
      }),
    );
    expect(customActive.isCustomPassageActionable).toBe(true);
    expect(customActive.contextLabel).toBe('My Drill');
    expect(customActive.showPrimaryCounter).toBe(true);
    expect(customActive.showInlineLiveStats).toBe(false);
    expect(customActive.restartPlacement).toBe('below');

    const assistNoStats = buildCardlessHeaderViewModel(
      makeHeaderInput({ visualAssist: 'keymap', showLiveStats: false }),
    );
    expect(assistNoStats.restartPlacement).toBe('header_right');

    const handNoStats = buildCardlessHeaderViewModel(
      makeHeaderInput({ visualAssist: 'hand_guide', showLiveStats: false }),
    );
    expect(handNoStats.restartPlacement).toBe('header_right');

    const assistWithStats = buildCardlessHeaderViewModel(
      makeHeaderInput({ visualAssist: 'keymap', showLiveStats: true }),
    );
    expect(assistWithStats.restartPlacement).toBe('below');
  });

  it('defaults test.arena_cardless to false and toggles/resets cleanly in stores', () => {
    expect(DEFAULT_SETTINGS.arenaCardless).toBe(false);
    expect(SETTING_DB_KEYS).toContain('test.arena_cardless');
    expect(settingsStore.arenaCardless).toBe(false);
    expect(typingStore.arenaCardless).toBe(false);

    typingStore.toggleArenaCardless();
    expect(settingsStore.arenaCardless).toBe(true);
    expect(typingStore.arenaCardless).toBe(true);

    settingsStore.resetSettingsState();
    expect(settingsStore.arenaCardless).toBe(false);
  });

  it('renders ArenaCardlessHeader without pills, dots, or backdrop-blur', () => {
    const onOpenCustomTextSelector = vi.fn();
    const vm = buildCardlessHeaderViewModel(
      makeHeaderInput({ mode: 'time', isRunning: true, timeRemainingSeconds: 24 }),
    );

    const { container, getByText } = render(ArenaCardlessHeader, {
      vm,
      density: 'spacious',
      changeTextLabel: 'Change Text',
      difficultyLabel: null,
      onOpenCustomTextSelector,
    });

    expect(getByText('24s')).toBeTruthy();
    expect(getByText('68 WPM · 98%')).toBeTruthy();
    const contextLabel = getByText('English');
    expect(contextLabel).toBeTruthy();
    expect(contextLabel.closest('[class*="opacity-20"]')).not.toBeNull();

    const html = container.innerHTML;
    expect(html).not.toContain('backdrop-blur');
    expect(html).not.toContain('transition-all');
    expect(html).not.toContain('LIVE');
    expect(html).not.toContain('READY');
    cleanup();

    const idleVm = buildCardlessHeaderViewModel(makeHeaderInput({ mode: 'time', isRunning: false }));
    const idleView = render(ArenaCardlessHeader, {
      vm: idleVm,
      density: 'spacious',
      changeTextLabel: 'Change Text',
      difficultyLabel: null,
      onOpenCustomTextSelector,
    });
    expect(idleView.getByText('English').closest('[class*="opacity-20"]')).toBeNull();
  });

  it('renders ArenaSurfaceFrame with AppCard in card mode and flat canvas + Restart in cardless mode', () => {
    const onOpenCustomTextSelector = vi.fn();
    const onRefocus = vi.fn();
    const onRestart = vi.fn();

    const cardVm = buildCardlessHeaderViewModel(makeHeaderInput());
    const cardView = render(ArenaSurfaceFrame, {
      variant: 'card',
      density: 'spacious',
      mode: 'time',
      difficulty: 'normal',
      customText: '',
      customTextTitle: '',
      customTimeLimit: null,
      isSelectingCustomText: false,
      isRunning: false,
      showLiveStats: true,
      showFocusOverlay: false,
      capsLockVisible: false,
      remainingWordsCount: undefined,
      quoteWordsCount: undefined,
      zenSpacesCount: 0,
      timeRemainingSeconds: 30,
      speedDisplay: '0',
      accuracyDisplay: '100',
      cardlessHeaderVm: cardVm,
      changeTextLabel: 'Change Text',
      restartLabel: 'Restart (Tab / Esc)',
      difficultyLabel: null,
      onOpenCustomTextSelector,
      onRefocus,
      onRestart,
    });

    expect(cardView.container.querySelector('.card')).not.toBeNull();
    expect(cardView.container.querySelector('[data-arena-surface="cardless"]')).toBeNull();
    cleanup();

    const cardlessView = render(ArenaSurfaceFrame, {
      variant: 'cardless',
      density: 'spacious',
      mode: 'time',
      difficulty: 'normal',
      customText: '',
      customTextTitle: '',
      customTimeLimit: null,
      isSelectingCustomText: false,
      isRunning: false,
      showLiveStats: true,
      showFocusOverlay: false,
      capsLockVisible: false,
      remainingWordsCount: undefined,
      quoteWordsCount: undefined,
      zenSpacesCount: 0,
      timeRemainingSeconds: 30,
      speedDisplay: '0',
      accuracyDisplay: '100',
      cardlessHeaderVm: cardVm,
      changeTextLabel: 'Change Text',
      restartLabel: 'Restart (Tab / Esc)',
      difficultyLabel: null,
      onOpenCustomTextSelector,
      onRefocus,
      onRestart,
    });

    expect(cardlessView.container.querySelector('.card')).toBeNull();
    expect(cardlessView.container.querySelector('[data-arena-surface="cardless"]')).not.toBeNull();

    const restartBtn = cardlessView.getByRole('button', { name: 'Restart (Tab / Esc)' });
    expect(restartBtn.getAttribute('tabindex')).toBe('-1');
    expect(restartBtn.className).toContain('min-h-[44px]');
    expect(restartBtn.className).toContain('opacity-100');
    fireEvent.click(restartBtn);
    expect(onRestart).toHaveBeenCalledTimes(1);
    cleanup();

    const runningCardlessView = render(ArenaSurfaceFrame, {
      variant: 'cardless',
      density: 'spacious',
      mode: 'time',
      difficulty: 'normal',
      customText: '',
      customTextTitle: '',
      customTimeLimit: null,
      isSelectingCustomText: false,
      isRunning: true,
      showLiveStats: true,
      showFocusOverlay: false,
      capsLockVisible: false,
      remainingWordsCount: undefined,
      quoteWordsCount: undefined,
      zenSpacesCount: 0,
      timeRemainingSeconds: 24,
      speedDisplay: '68',
      accuracyDisplay: '98',
      cardlessHeaderVm: buildCardlessHeaderViewModel(
        makeHeaderInput({ isRunning: true, timeRemainingSeconds: 24 }),
      ),
      changeTextLabel: 'Change Text',
      restartLabel: 'Restart (Tab / Esc)',
      difficultyLabel: null,
      onOpenCustomTextSelector,
      onRefocus,
      onRestart,
    });
    const runningRestartBtn = runningCardlessView.getByRole('button', {
      name: 'Restart (Tab / Esc)',
    });
    expect(runningRestartBtn.className).toContain('opacity-20');
    cleanup();

    const headerRightVm = buildCardlessHeaderViewModel(
      makeHeaderInput({ visualAssist: 'hand_guide', showLiveStats: false }),
    );
    const headerRightView = render(ArenaSurfaceFrame, {
      variant: 'cardless',
      density: 'spacious',
      surfaceSlotMinHeightPx: 220,
      mode: 'time',
      difficulty: 'normal',
      customText: '',
      customTextTitle: '',
      customTimeLimit: null,
      isSelectingCustomText: false,
      isRunning: false,
      showLiveStats: false,
      showFocusOverlay: false,
      capsLockVisible: false,
      remainingWordsCount: undefined,
      quoteWordsCount: undefined,
      zenSpacesCount: 0,
      timeRemainingSeconds: 30,
      speedDisplay: '0',
      accuracyDisplay: '100',
      cardlessHeaderVm: headerRightVm,
      changeTextLabel: 'Change Text',
      restartLabel: 'Restart (Tab / Esc)',
      difficultyLabel: null,
      onOpenCustomTextSelector,
      onRefocus,
      onRestart,
    });
    const surfaceEl = headerRightView.container.querySelector(
      '[data-arena-surface="cardless"]',
    ) as HTMLElement | null;
    expect(surfaceEl?.style.minHeight).toBe('220px');
    const headerRestartBtns = headerRightView.getAllByRole('button', {
      name: 'Restart (Tab / Esc)',
    });
    expect(headerRestartBtns).toHaveLength(1);
    expect(headerRestartBtns[0]?.getAttribute('tabindex')).toBe('-1');
    expect(headerRestartBtns[0]?.className).toContain('min-h-[44px]');
    expect(headerRestartBtns[0]?.className).toContain('min-w-[44px]');
  });

  it('renders and triggers the Cardless toggle in ModeBarCustomizeDrawer', () => {
    const ontogglearenacardless = vi.fn();
    const { getByRole } = render(ModeBarCustomizeDrawer, {
      isOpen: true,
      onselectfontsize: vi.fn(),
      onselectarenawidth: vi.fn(),
      onselectvisiblelines: vi.fn(),
      onselectdifficulty: vi.fn(),
      ontoggletape: vi.fn(),
      ontogglearenacardless,
      ontogglelivestats: vi.fn(),
      ontogglesmoothcaret: vi.fn(),
      ontogglehighlightword: vi.fn(),
      oncyclecaretstyle: vi.fn(),
    });

    const toggleBtn = getByRole('button', { name: 'Cardless' });
    expect(toggleBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(toggleBtn);
    expect(ontogglearenacardless).toHaveBeenCalledTimes(1);
  });

  it('keeps WordStream single-sourced inside TypingArena.svelte without duplication', () => {
    const arenaPath = path.resolve(
      process.cwd(),
      'src/lib/modules/modes/classic/components/TypingArena.svelte',
    );
    const source = fs.readFileSync(arenaPath, 'utf8');
    const occurrences = source.match(/<WordStream\b/g) ?? [];
    expect(occurrences).toHaveLength(1);
    expect(source).toContain('<ArenaSurfaceFrame');
  });
});

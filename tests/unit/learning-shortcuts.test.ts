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
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { typingActivity } from '#lib/shared/stores/typing-activity.svelte.js';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import { ensureLearningLocalesRegistered } from '#lib/modules/modes/learning/logic/learning-locales.js';
import { isClassicRoute } from '#lib/modules/modes/classic/keyboard-shortcuts/classic-shortcuts.controller.svelte.js';
import {
  LEARNING_ACTIONABLE_IDS,
  LEARNING_SHORTCUTS,
} from '#lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-registry.js';
import {
  formatLearningShortcutTokens,
  isLearningHelpTrigger,
  isLearningRoute,
  matchLearningShortcut,
  resolveLearningShortcutContext,
  type MinimalLearningKeyboardEvent,
} from '#lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-matcher.js';
import { buildLearningShortcutsPopupViewModel } from '#lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-presenter.js';
import { createLearningShortcutsController } from '#lib/modules/modes/learning/keyboard-shortcuts/learning-shortcuts.controller.svelte.js';
import type {
  LearningShortcutActions,
  LearningShortcutContext,
  LearningShortcutStateSnapshot,
} from '#lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-types.js';
import LearningShortcutsHelpPopup from '#lib/modules/modes/learning/keyboard-shortcuts/components/LearningShortcutsHelpPopup.svelte';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function assertAntiSlopSource(source: string, filePath: string) {
  expect(source, `${filePath} must not contain text-3xs`).not.toContain('text-3xs');
  expect(source, `${filePath} must not contain text-2xs`).not.toContain('text-2xs');
  expect(source, `${filePath} must not contain text-[10px]`).not.toContain('text-[10px]');
  expect(source, `${filePath} must not contain text-[11px]`).not.toContain('text-[11px]');
  expect(source, `${filePath} must not contain uppercase tracking-wider`).not.toContain(
    'uppercase tracking-wider',
  );
  expect(source, `${filePath} must not contain uppercase tracking-widest`).not.toContain(
    'uppercase tracking-widest',
  );
  expect(source, `${filePath} must not contain transition-all`).not.toContain('transition-all');
  expect(source, `${filePath} must not contain backdrop-blur-`).not.toContain('backdrop-blur-');
  expect(source, `${filePath} must not contain bg-gradient-to-`).not.toContain('bg-gradient-to-');
  expect(source, `${filePath} must not contain hardcoded hex colors`).not.toMatch(
    /#[0-9a-fA-F]{6}\b/,
  );
  expect(source, `${filePath} must not contain bg-ios- or text-ios-`).not.toMatch(
    /(bg|text|border)-ios-/,
  );

  const templatePart = source.includes('</script>')
    ? source.slice(source.indexOf('</script>'))
    : source;
  expect(templatePart, `${filePath} template must not contain em-dash`).not.toContain('—');
}

function makeKeyEvent(
  overrides: Partial<MinimalLearningKeyboardEvent> = {},
): MinimalLearningKeyboardEvent {
  return {
    key: '',
    code: '',
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    metaKey: false,
    altGraphKey: false,
    ...overrides,
  };
}

function createActionsMock(): LearningShortcutActions {
  return {
    switchTab: vi.fn(),
    exitToModes: vi.fn(),
    stepChapter: vi.fn(),
    toggleFreeExplore: vi.fn(),
    startRecommendedInSelectedChapter: vi.fn(),
    stepUnlockedSubLevel: vi.fn(),
    restartStage: vi.fn(),
    toggleHandGuide: vi.fn(),
    toggleKeymap: vi.fn(),
    toggleSound: vi.fn(),
    toggleLiveTargets: vi.fn(),
    toggleFingerLabels: vi.fn(),
    toggleTipGlow: vi.fn(),
    cycleCoachMode: vi.fn(),
  };
}

describe('Learning Mode Keyboard-Driven Shortcuts (6-Stage UNIX Pipeline)', () => {
  const i18n = useI18n();

  beforeAll(async () => {
    await ensureLearningLocalesRegistered();
  });

  afterEach(() => {
    cleanup();
    typingActivity.set(false);
    document.body.innerHTML = '';
    i18n.setLocale('en');
  });

  it('keeps strict route isolation from Classic Mode', () => {
    expect(isLearningRoute('/learning')).toBe(true);
    expect(isLearningRoute('/learning/session')).toBe(true);
    expect(isLearningRoute('/')).toBe(false);
    expect(isLearningRoute('/settings')).toBe(false);
    expect(isClassicRoute('/learning')).toBe(false);
  });

  it('resolves all Learning contexts deterministically', () => {
    expect(
      resolveLearningShortcutContext({
        pathname: '/learning',
        isInArena: false,
        activeTab: 'curriculum',
        engineState: 'Idle',
        introPhase: 'none',
        isTyping: false,
      }),
    ).toBe('curriculum');

    expect(
      resolveLearningShortcutContext({
        pathname: '/learning',
        isInArena: false,
        activeTab: 'mastery',
        engineState: 'Idle',
        introPhase: 'none',
        isTyping: false,
      }),
    ).toBe('browse');

    expect(
      resolveLearningShortcutContext({
        pathname: '/learning',
        isInArena: true,
        activeTab: 'curriculum',
        engineState: 'Idle',
        introPhase: 'discover_key',
        isTyping: false,
      }),
    ).toBe('arena-intro');

    expect(
      resolveLearningShortcutContext({
        pathname: '/learning',
        isInArena: true,
        activeTab: 'curriculum',
        engineState: 'Running',
        introPhase: 'none',
        isTyping: true,
      }),
    ).toBe('arena-typing');

    expect(
      resolveLearningShortcutContext({
        pathname: '/learning',
        isInArena: true,
        activeTab: 'curriculum',
        engineState: 'Finished',
        introPhase: 'none',
        isTyping: false,
      }),
    ).toBe('result');
  });

  it('matches every actionable shortcut cleanly without collisions and ignores AltGraph/typing', () => {
    expect(LEARNING_ACTIONABLE_IDS.length).toBeGreaterThanOrEqual(18);

    for (const def of LEARNING_SHORTCUTS) {
      if (def.displayOnly) continue;
      const targetContext: LearningShortcutContext =
        def.context === 'global' ? 'curriculum' : def.context;
      const ev = makeKeyEvent({
        key: def.keys.key,
        code: def.keys.code ?? '',
        ctrlKey: Boolean(def.keys.ctrl),
        shiftKey: Boolean(def.keys.shift),
        altKey: Boolean(def.keys.alt),
        metaKey: Boolean(def.keys.meta),
      });
      const matched = matchLearningShortcut(ev, LEARNING_SHORTCUTS, targetContext);
      expect(matched?.id, `Shortcut ${def.id} failed to match in ${targetContext}`).toBe(def.id);

      // Must reject AltGraph so international typing never triggers shortcuts
      const altGrMatched = matchLearningShortcut(
        { ...ev, altGraphKey: true },
        LEARNING_SHORTCUTS,
        targetContext,
      );
      expect(altGrMatched).toBeNull();

      // Must suppress everything while actively typing
      const typingMatched = matchLearningShortcut(ev, LEARNING_SHORTCUTS, 'arena-typing');
      expect(typingMatched).toBeNull();
    }

    // Display-only keys (Tab, Enter, Escape, F11) never match as controller shortcuts
    for (const key of ['Tab', 'Enter', 'Escape', 'F11']) {
      expect(
        matchLearningShortcut(makeKeyEvent({ key }), LEARNING_SHORTCUTS, 'arena-idle'),
      ).toBeNull();
    }

    expect(
      isLearningHelpTrigger(makeKeyEvent({ key: '/', code: 'Slash', ctrlKey: true })),
    ).toBe(true);
    expect(
      isLearningHelpTrigger(makeKeyEvent({ key: 'F1', code: 'F1' })),
    ).toBe(true);
    expect(
      formatLearningShortcutTokens({ key: 'ArrowUp', alt: true }),
    ).toEqual(['Alt', '↑']);
  });

  it('consolidates help trigger aliases and highlights active context in presenter', () => {
    const vm = buildLearningShortcutsPopupViewModel('arena-idle');
    expect(vm.groups.length).toBe(6);
    expect(vm.activeContextLabelKey).toBe('learning.shortcuts.contexts.arenaIdle');

    const navGroup = vm.groups.find((g) => g.id === 'navigation');
    expect(navGroup?.isActiveContextGroup).toBe(false);
    expect(navGroup?.subtitleKey).toBe('learning.shortcuts.categorySubtitles.navigation');
    const helpRow = navGroup?.items.find((row) => row.id === 'help.toggle');
    expect(helpRow?.keyCombos).toEqual([['F1'], ['Ctrl', '/']]);

    const arenaGroup = vm.groups.find((g) => g.id === 'arena');
    expect(arenaGroup?.isActiveContextGroup).toBe(true);
    expect(arenaGroup?.subtitleKey).toBe('learning.shortcuts.categorySubtitles.arena');
  });

  it('enforces 5-Gate anti-conflict guards and modal Escape isolation in controller', () => {
    let snapshot: LearningShortcutStateSnapshot = {
      pathname: '/learning',
      isInArena: true,
      activeTab: 'curriculum',
      engineState: 'Idle',
      introPhase: 'none',
      isTyping: false,
    };
    const actions = createActionsMock();
    const controller = createLearningShortcutsController({
      getSnapshot: () => snapshot,
      getActions: () => actions,
    });

    // Attach real arena hidden input so refocus works deterministically
    const arenaInput = document.createElement('input');
    arenaInput.setAttribute('data-typing-arena-input', 'true');
    document.body.appendChild(arenaInput);

    // 1. Ctrl+/ opens Help Popup
    const openEvent = new KeyboardEvent('keydown', {
      key: '/',
      code: 'Slash',
      ctrlKey: true,
      cancelable: true,
    });
    controller.handleKeyDown(openEvent);
    expect(openEvent.defaultPrevented).toBe(true);
    expect(controller.isHelpOpen).toBe(true);

    // 2. While Help Popup is open, Escape intercepts in capture phase (stopPropagation + preventDefault)
    const escEvent = new KeyboardEvent('keydown', {
      key: 'Escape',
      code: 'Escape',
      cancelable: true,
    });
    const stopPropSpy = vi.spyOn(escEvent, 'stopPropagation');
    controller.handleKeyDown(escEvent);
    expect(escEvent.defaultPrevented).toBe(true);
    expect(stopPropSpy).toHaveBeenCalledTimes(1);
    expect(controller.isHelpOpen).toBe(false);
    expect(document.activeElement).toBe(arenaInput);

    // 3. Ctrl+Shift+H toggles Hand Guide and keeps arena focus
    arenaInput.blur();
    const handsEvent = new KeyboardEvent('keydown', {
      key: 'H',
      code: 'KeyH',
      ctrlKey: true,
      shiftKey: true,
      cancelable: true,
    });
    controller.handleKeyDown(handsEvent);
    expect(actions.toggleHandGuide).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(arenaInput);

    // 4. Typing Guard suppresses Ctrl+/ and Ctrl+2 while typingActivity is active
    typingActivity.set(true);
    snapshot = { ...snapshot, engineState: 'Running', isTyping: true };
    const whileTypingHelp = new KeyboardEvent('keydown', {
      key: '/',
      code: 'Slash',
      ctrlKey: true,
      cancelable: true,
    });
    controller.handleKeyDown(whileTypingHelp);
    expect(controller.isHelpOpen).toBe(false);
    expect(whileTypingHelp.defaultPrevented).toBe(false);
    typingActivity.set(false);
    snapshot = { ...snapshot, engineState: 'Idle', isTyping: false };

    // 5. Blocking Overlay Guard bypasses shortcuts when another dialog/menu is open
    const otherDialog = document.createElement('div');
    otherDialog.setAttribute('role', 'dialog');
    document.body.appendChild(otherDialog);
    const blockedHelp = new KeyboardEvent('keydown', {
      key: '/',
      code: 'Slash',
      ctrlKey: true,
      cancelable: true,
    });
    controller.handleKeyDown(blockedHelp);
    expect(controller.isHelpOpen).toBe(false);
    otherDialog.remove();

    // 6. Form Input Guard bypasses Ctrl+2 inside regular search input, while allowing F1
    const searchInput = document.createElement('input');
    document.body.appendChild(searchInput);
    searchInput.focus();
    const ctrl2InSearch = new KeyboardEvent('keydown', {
      key: '2',
      code: 'Digit2',
      ctrlKey: true,
      cancelable: true,
    });
    controller.handleKeyDown(ctrl2InSearch);
    expect(actions.switchTab).not.toHaveBeenCalled();

    // 7. Route Guard ignores non-learning routes
    snapshot = { ...snapshot, pathname: '/' };
    const classicRouteEvent = new KeyboardEvent('keydown', {
      key: 'F1',
      code: 'F1',
      cancelable: true,
    });
    controller.handleKeyDown(classicRouteEvent);
    expect(controller.isHelpOpen).toBe(false);
  });

  it('renders LearningShortcutsHelpPopup cleanly in EN & ID without AI slop', async () => {
    const onclose = vi.fn();
    const { getByText, getAllByText, getAllByRole } = render(LearningShortcutsHelpPopup, {
      props: {
        isOpen: true,
        activeContext: 'curriculum',
        onclose,
      },
    });

    expect(getByText('Learning Keyboard Shortcuts')).toBeTruthy();
    expect(getByText('Active screen:')).toBeTruthy();
    expect(getByText('Active')).toBeTruthy();
    expect(getAllByText('Curriculum').length).toBe(2);
    expect(getByText('Available while browsing the Curriculum tab')).toBeTruthy();
    expect(getByText('Arena Controls')).toBeTruthy();
    expect(getByText('Select next chapter')).toBeTruthy();

    const buttons = getAllByRole('button');
    const closeBtn = buttons.find((b) => b.textContent?.trim() === 'Close');
    expect(closeBtn).toBeTruthy();
    await fireEvent.click(closeBtn!);
    expect(onclose).toHaveBeenCalledTimes(1);

    cleanup();
    i18n.setLocale('id');
    const idRender = render(LearningShortcutsHelpPopup, {
      props: {
        isOpen: true,
        activeContext: 'arena-idle',
        onclose,
      },
    });
    expect(idRender.getByText('Pintasan Keyboard Mode Belajar')).toBeTruthy();
    expect(idRender.getByText('Layar aktif:')).toBeTruthy();
    expect(idRender.getByText('Arena Latihan (Siap)')).toBeTruthy();
    expect(idRender.getByText('Aktif')).toBeTruthy();
    expect(idRender.getByText('Kontrol Arena')).toBeTruthy();
  });

  it('enforces UNIX isolation, lazy popup loading, and zero blind focus timers', () => {
    const popupSource = readRepoFile(
      'src/lib/modules/modes/learning/keyboard-shortcuts/components/LearningShortcutsHelpPopup.svelte',
    );
    assertAntiSlopSource(popupSource, 'LearningShortcutsHelpPopup.svelte');
    expect(popupSource).not.toContain('<AppBadge');

    const providerSource = readRepoFile(
      'src/lib/modules/modes/learning/keyboard-shortcuts/LearningShortcutsProvider.svelte',
    );
    expect(providerSource).toContain("import('./components/LearningShortcutsHelpPopup.svelte')");
    expect(providerSource).toContain("window.addEventListener('keydown', handler, true)");

    const arenaSource = readRepoFile(
      'src/lib/modules/modes/learning/components/LearningArena.svelte',
    );
    expect(arenaSource).not.toContain('setTimeout(() => {\n        restartFocusTimer');
    expect(arenaSource).toContain('onkeydown={handleWindowKeydown}');
    assertAntiSlopSource(arenaSource, 'LearningArena.svelte');

    const learningShortcutFiles = [
      'src/lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-types.ts',
      'src/lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-registry.ts',
      'src/lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-matcher.ts',
      'src/lib/modules/modes/learning/keyboard-shortcuts/logic/learning-shortcut-presenter.ts',
      'src/lib/modules/modes/learning/keyboard-shortcuts/learning-shortcuts.controller.svelte.ts',
      'src/lib/modules/modes/learning/keyboard-shortcuts/LearningShortcutsProvider.svelte',
      'src/lib/modules/modes/learning/keyboard-shortcuts/components/LearningShortcutsHelpPopup.svelte',
    ];
    for (const rel of learningShortcutFiles) {
      const src = readRepoFile(rel);
      expect(src, `${rel} must never import classic mode`).not.toContain('modes/classic');
    }
  });
});

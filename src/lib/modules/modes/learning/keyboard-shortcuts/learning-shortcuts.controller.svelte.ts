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

/**
 * Stage 5 — Capture-phase orchestrator for Learning Mode Keyboard-Driven Shortcuts.
 * Enforces 5-Gate anti-conflict guards and synchronous zero-delay action dispatch
 * while remaining 100% isolated from Classic Mode (`mode-classic`).
 */

import { typingActivity } from '#lib/shared/stores/typing-activity.svelte.js';
import {
  isLearningHelpTrigger,
  isLearningRoute,
  matchLearningShortcut,
  resolveLearningShortcutContext,
  type MinimalLearningKeyboardEvent,
} from './logic/learning-shortcut-matcher.js';
import { LEARNING_SHORTCUTS } from './logic/learning-shortcut-registry.js';
import type {
  LearningShortcutActions,
  LearningShortcutContext,
  LearningShortcutStateSnapshot,
} from './logic/learning-shortcut-types.js';

function isRealFormInput(el: Element | null): boolean {
  if (!el) return false;
  if (el.hasAttribute('data-typing-arena-input')) {
    return false;
  }
  const tagName = el.tagName;
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') {
    return true;
  }
  return Boolean((el as HTMLElement).isContentEditable);
}

function hasBlockingOverlay(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector(
      '[role="dialog"], [aria-modal="true"], #window-header-menu, #fab-capsule-menu, [data-app-select-menu="true"]',
    ),
  );
}

function refocusArenaInputIfActive(snapshot: LearningShortcutStateSnapshot): void {
  if (!snapshot.isInArena || snapshot.engineState === 'Finished') return;
  if (typeof document === 'undefined') return;
  const arenaInput = document.querySelector<HTMLInputElement>(
    'input[data-typing-arena-input="true"]',
  );
  arenaInput?.focus({ preventScroll: true });
}

function toMinimalEvent(e: KeyboardEvent): MinimalLearningKeyboardEvent {
  const altGraphKey =
    typeof e.getModifierState === 'function' ? e.getModifierState('AltGraph') : false;
  return {
    key: e.key,
    code: e.code,
    ctrlKey: e.ctrlKey,
    shiftKey: e.shiftKey,
    altKey: e.altKey,
    metaKey: e.metaKey,
    altGraphKey,
  };
}

export interface CreateLearningShortcutsControllerOptions {
  readonly getSnapshot: () => LearningShortcutStateSnapshot;
  readonly getActions: () => LearningShortcutActions;
}

export function createLearningShortcutsController(
  options: CreateLearningShortcutsControllerOptions,
) {
  let isHelpOpen = $state(false);

  const activeContext = $derived<LearningShortcutContext>(
    resolveLearningShortcutContext(options.getSnapshot()),
  );

  function openHelp() {
    isHelpOpen = true;
  }

  function closeHelp() {
    if (!isHelpOpen) return;
    isHelpOpen = false;
    refocusArenaInputIfActive(options.getSnapshot());
  }

  function toggleHelp() {
    if (isHelpOpen) {
      closeHelp();
    } else {
      openHelp();
    }
  }

  function dispatch(actionId: string, snapshot: LearningShortcutStateSnapshot) {
    const actions = options.getActions();

    switch (actionId) {
      case 'help.toggle':
      case 'help.toggle.alt':
        toggleHelp();
        break;

      case 'nav.curriculum':
        isHelpOpen = false;
        actions.switchTab('curriculum');
        break;
      case 'nav.mastery':
        isHelpOpen = false;
        actions.switchTab('mastery');
        break;
      case 'nav.certificates':
        isHelpOpen = false;
        actions.switchTab('certificates');
        break;
      case 'nav.settings':
        isHelpOpen = false;
        actions.switchTab('settings');
        break;
      case 'nav.modes':
        isHelpOpen = false;
        actions.exitToModes();
        break;

      case 'curriculum.prevChapter':
        actions.stepChapter(-1);
        break;
      case 'curriculum.nextChapter':
        actions.stepChapter(1);
        break;
      case 'curriculum.startLesson':
        actions.startRecommendedInSelectedChapter();
        break;
      case 'curriculum.toggleFreeExplore':
        actions.toggleFreeExplore();
        break;

      case 'arena.toggleHandGuide':
      case 'arena.toggleKeymap':
      case 'arena.cycleCoachMode':
      case 'arena.toggleFingerLabels':
      case 'arena.toggleTipGlow':
      case 'arena.toggleSound':
      case 'arena.toggleLiveTargets':
        executeArenaToggle(actionId, actions);
        refocusArenaInputIfActive(snapshot);
        break;

      case 'arena.prevSubLevel':
        actions.stepUnlockedSubLevel(-1);
        refocusArenaInputIfActive(snapshot);
        break;
      case 'arena.nextSubLevel':
        actions.stepUnlockedSubLevel(1);
        refocusArenaInputIfActive(snapshot);
        break;
      case 'arena.restartAlt':
        actions.restartStage();
        refocusArenaInputIfActive(snapshot);
        break;
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.defaultPrevented || e.isComposing) return;

    const snapshot = options.getSnapshot();

    // Gate 1: Route Guard — strictly scoped to /learning routes
    if (!isLearningRoute(snapshot.pathname)) {
      if (isHelpOpen) isHelpOpen = false;
      return;
    }

    // Gate 2: Typing Guard — zero-latency passthrough while actively typing
    if (typingActivity.isTyping || snapshot.isTyping) {
      if (isHelpOpen) isHelpOpen = false;
      return;
    }

    const minimal = toMinimalEvent(e);

    // Gate 3: Help Modal Isolation — intercept Esc/F1/Ctrl+/ in capture phase so
    // Escape never leaks down to LearningArena or LessonResultPanel.
    if (isHelpOpen) {
      if (e.key === 'Escape' || isLearningHelpTrigger(minimal)) {
        e.preventDefault();
        e.stopPropagation();
        closeHelp();
        return;
      }

      const modalMatch = matchLearningShortcut(minimal, LEARNING_SHORTCUTS, 'global');
      if (modalMatch && modalMatch.id.startsWith('nav.')) {
        e.preventDefault();
        e.stopPropagation();
        dispatch(modalMatch.id, snapshot);
        return;
      }

      if (e.key !== 'Tab') {
        e.preventDefault();
        e.stopPropagation();
      }
      return;
    }

    // Gate 4: Blocking Overlay Guard — never hijack keys when another modal/menu is open
    if (hasBlockingOverlay()) {
      return;
    }

    // Gate 5: Form Input Guard — preserve real form inputs while allowing help trigger
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    if (isRealFormInput(activeEl) && !isLearningHelpTrigger(minimal)) {
      return;
    }

    const context = resolveLearningShortcutContext(snapshot);
    const match = matchLearningShortcut(minimal, LEARNING_SHORTCUTS, context);
    if (!match) return;

    e.preventDefault();
    e.stopPropagation();
    dispatch(match.id, snapshot);
  }

  return {
    get isHelpOpen() {
      return isHelpOpen;
    },
    get activeContext() {
      return activeContext;
    },
    handleKeyDown,
    openHelp,
    closeHelp,
    toggleHelp,
  };
}

function executeArenaToggle(actionId: string, actions: LearningShortcutActions): void {
  switch (actionId) {
    case 'arena.toggleHandGuide':
      actions.toggleHandGuide();
      break;
    case 'arena.toggleKeymap':
      actions.toggleKeymap();
      break;
    case 'arena.cycleCoachMode':
      actions.cycleCoachMode();
      break;
    case 'arena.toggleFingerLabels':
      actions.toggleFingerLabels();
      break;
    case 'arena.toggleTipGlow':
      actions.toggleTipGlow();
      break;
    case 'arena.toggleSound':
      actions.toggleSound();
      break;
    case 'arena.toggleLiveTargets':
      actions.toggleLiveTargets();
      break;
  }
}

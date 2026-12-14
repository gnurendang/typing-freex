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
 * Stage 2 — Static declarative registry of all Learning Mode keyboard shortcuts.
 * Pure data module — zero Svelte, DOM, or store imports.
 */

import type { LearningShortcutDefinition } from './learning-shortcut-types.js';

export const LEARNING_SHORTCUTS: readonly LearningShortcutDefinition[] = [
  // === Global Navigation (all /learning screens when not actively typing) ===
  {
    id: 'help.toggle',
    keys: { key: 'F1' },
    i18nKey: 'learning.shortcuts.items.help',
    category: 'navigation',
    context: 'global',
  },
  {
    id: 'help.toggle.alt',
    keys: { key: '/', code: 'Slash', ctrl: true },
    i18nKey: 'learning.shortcuts.items.help',
    category: 'navigation',
    context: 'global',
  },
  {
    id: 'nav.curriculum',
    keys: { key: '1', code: 'Digit1', ctrl: true },
    i18nKey: 'learning.shortcuts.items.navCurriculum',
    category: 'navigation',
    context: 'global',
  },
  {
    id: 'nav.mastery',
    keys: { key: '2', code: 'Digit2', ctrl: true },
    i18nKey: 'learning.shortcuts.items.navMastery',
    category: 'navigation',
    context: 'global',
  },
  {
    id: 'nav.certificates',
    keys: { key: '3', code: 'Digit3', ctrl: true },
    i18nKey: 'learning.shortcuts.items.navCertificates',
    category: 'navigation',
    context: 'global',
  },
  {
    id: 'nav.settings',
    keys: { key: '4', code: 'Digit4', ctrl: true },
    i18nKey: 'learning.shortcuts.items.navSettings',
    category: 'navigation',
    context: 'global',
  },
  {
    id: 'nav.modes',
    keys: { key: 'M', code: 'KeyM', alt: true },
    i18nKey: 'learning.shortcuts.items.navModes',
    category: 'navigation',
    context: 'global',
  },

  // === Curriculum Browse Controls ===
  {
    id: 'curriculum.prevChapter',
    keys: { key: 'ArrowUp', code: 'ArrowUp', alt: true },
    i18nKey: 'learning.shortcuts.items.prevChapter',
    category: 'curriculum',
    context: 'curriculum',
  },
  {
    id: 'curriculum.nextChapter',
    keys: { key: 'ArrowDown', code: 'ArrowDown', alt: true },
    i18nKey: 'learning.shortcuts.items.nextChapter',
    category: 'curriculum',
    context: 'curriculum',
  },
  {
    id: 'curriculum.startLesson',
    keys: { key: 'Enter', code: 'Enter', ctrl: true },
    i18nKey: 'learning.shortcuts.items.startLesson',
    category: 'curriculum',
    context: 'curriculum',
  },
  {
    id: 'curriculum.toggleFreeExplore',
    keys: { key: 'E', code: 'KeyE', alt: true },
    i18nKey: 'learning.shortcuts.items.toggleFreeExplore',
    category: 'curriculum',
    context: 'curriculum',
  },

  // === Learning Arena Controls (idle / intro gate) ===
  {
    id: 'arena.toggleHandGuide',
    keys: { key: 'H', code: 'KeyH', ctrl: true, shift: true },
    i18nKey: 'learning.shortcuts.items.toggleHandGuide',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.toggleKeymap',
    keys: { key: 'K', code: 'KeyK', ctrl: true, shift: true },
    i18nKey: 'learning.shortcuts.items.toggleKeymap',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.cycleCoachMode',
    keys: { key: 'C', code: 'KeyC', alt: true },
    i18nKey: 'learning.shortcuts.items.cycleCoachMode',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.toggleFingerLabels',
    keys: { key: 'L', code: 'KeyL', ctrl: true, shift: true },
    i18nKey: 'learning.shortcuts.items.toggleFingerLabels',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.toggleTipGlow',
    keys: { key: 'G', code: 'KeyG', ctrl: true, shift: true },
    i18nKey: 'learning.shortcuts.items.toggleTipGlow',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.toggleSound',
    keys: { key: 'S', code: 'KeyS', ctrl: true, shift: true },
    i18nKey: 'learning.shortcuts.items.toggleSound',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.toggleLiveTargets',
    keys: { key: 'T', code: 'KeyT', ctrl: true, shift: true },
    i18nKey: 'learning.shortcuts.items.toggleLiveTargets',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.prevSubLevel',
    keys: { key: '[', code: 'BracketLeft', ctrl: true },
    i18nKey: 'learning.shortcuts.items.prevSubLevel',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.nextSubLevel',
    keys: { key: ']', code: 'BracketRight', ctrl: true },
    i18nKey: 'learning.shortcuts.items.nextSubLevel',
    category: 'arena',
    context: 'arena-idle',
  },
  {
    id: 'arena.restartAlt',
    keys: { key: 'R', code: 'KeyR', alt: true },
    i18nKey: 'learning.shortcuts.items.restartStage',
    category: 'arena',
    context: 'arena-idle',
  },

  // === Display-Only Entries (handled by dedicated Arena / Result / Shell handlers) ===
  {
    id: 'typing.restart',
    keys: { key: 'Tab' },
    i18nKey: 'learning.shortcuts.items.restartStage',
    category: 'typing',
    context: 'arena-typing',
    displayOnly: true,
  },
  {
    id: 'typing.confirmIntro',
    keys: { key: 'Enter' },
    i18nKey: 'learning.shortcuts.items.confirmIntro',
    category: 'typing',
    context: 'arena-intro',
    displayOnly: true,
  },
  {
    id: 'typing.exitCurriculum',
    keys: { key: 'Escape' },
    i18nKey: 'learning.shortcuts.items.backToCurriculum',
    category: 'typing',
    context: 'arena-typing',
    displayOnly: true,
  },
  {
    id: 'result.nextStage',
    keys: { key: 'Enter' },
    i18nKey: 'learning.shortcuts.items.resultNextStage',
    category: 'result',
    context: 'result',
    displayOnly: true,
  },
  {
    id: 'result.retryStage',
    keys: { key: 'Tab' },
    i18nKey: 'learning.shortcuts.items.resultRetryStage',
    category: 'result',
    context: 'result',
    displayOnly: true,
  },
  {
    id: 'result.backToCurriculum',
    keys: { key: 'Escape' },
    i18nKey: 'learning.shortcuts.items.backToCurriculum',
    category: 'result',
    context: 'result',
    displayOnly: true,
  },
  {
    id: 'app.fullscreen',
    keys: { key: 'F11' },
    i18nKey: 'learning.shortcuts.items.fullscreen',
    category: 'app',
    context: 'app',
    displayOnly: true,
  },
] as const;

/** Actionable shortcut IDs handled directly by the Learning shortcuts controller */
export const LEARNING_ACTIONABLE_IDS: readonly string[] = LEARNING_SHORTCUTS
  .filter((item) => !item.displayOnly)
  .map((item) => item.id);

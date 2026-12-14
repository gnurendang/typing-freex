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
 * Stage 1 — Pure type contracts for the Learning Mode Keyboard-Driven Shortcuts system.
 * Zero runtime, DOM, Svelte, or store dependencies (UNIX Rule of Separation).
 */

export type LearningShortcutCategory =
  | 'navigation'
  | 'curriculum'
  | 'arena'
  | 'typing'
  | 'result'
  | 'app';

export type LearningShortcutContext =
  | 'global'
  | 'browse'
  | 'curriculum'
  | 'arena-idle'
  | 'arena-intro'
  | 'arena-typing'
  | 'result'
  | 'app';

export interface LearningShortcutKeys {
  readonly key: string;
  readonly code?: string;
  readonly ctrl?: boolean;
  readonly shift?: boolean;
  readonly alt?: boolean;
  readonly meta?: boolean;
  readonly sequenceKeys?: readonly string[];
}

export interface LearningShortcutDefinition {
  readonly id: string;
  readonly keys: LearningShortcutKeys;
  readonly i18nKey: string;
  readonly category: LearningShortcutCategory;
  readonly context: LearningShortcutContext;
  readonly displayOnly?: boolean;
}

export interface LearningShortcutMatch {
  readonly id: string;
  readonly definition: LearningShortcutDefinition;
}

export type LearningSubTabId = 'curriculum' | 'mastery' | 'certificates' | 'settings';

export interface LearningShortcutStateSnapshot {
  readonly pathname: string;
  readonly isInArena: boolean;
  readonly activeTab: LearningSubTabId;
  readonly engineState: string;
  readonly introPhase: string;
  readonly isTyping: boolean;
}

export interface LearningShortcutActions {
  switchTab: (tab: LearningSubTabId) => void;
  exitToModes: () => void;
  stepChapter: (delta: -1 | 1) => void;
  toggleFreeExplore: () => void;
  startRecommendedInSelectedChapter: () => void;
  stepUnlockedSubLevel: (delta: -1 | 1) => void;
  restartStage: () => void;
  toggleHandGuide: () => void;
  toggleKeymap: () => void;
  toggleSound: () => void;
  toggleLiveTargets: () => void;
  toggleFingerLabels: () => void;
  toggleTipGlow: () => void;
  cycleCoachMode: () => void;
}

export interface LearningShortcutPopupRowViewModel {
  readonly id: string;
  readonly i18nKey: string;
  readonly keyCombos: readonly (readonly string[])[];
}

export interface LearningShortcutPopupGroupViewModel {
  readonly id: LearningShortcutCategory;
  readonly titleKey: string;
  readonly subtitleKey: string;
  readonly isActiveContextGroup: boolean;
  readonly items: readonly LearningShortcutPopupRowViewModel[];
}

export interface LearningShortcutsPopupViewModel {
  readonly activeContext: LearningShortcutContext;
  readonly activeContextLabelKey: string;
  readonly groups: readonly LearningShortcutPopupGroupViewModel[];
}

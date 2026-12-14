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
 * Stage 4 — Pure presenter for Learning Shortcuts Help Popup.
 * Groups definitions, consolidates alias combos (e.g. F1 / Ctrl + /),
 * and marks the active context section without DOM or Svelte dependencies.
 */

import { formatLearningShortcutTokens } from './learning-shortcut-matcher.js';
import { LEARNING_SHORTCUTS } from './learning-shortcut-registry.js';
import type {
  LearningShortcutCategory,
  LearningShortcutContext,
  LearningShortcutDefinition,
  LearningShortcutPopupGroupViewModel,
  LearningShortcutPopupRowViewModel,
  LearningShortcutsPopupViewModel,
} from './learning-shortcut-types.js';

const CATEGORY_ORDER: readonly {
  readonly id: LearningShortcutCategory;
  readonly titleKey: string;
  readonly subtitleKey: string;
}[] = [
  {
    id: 'navigation',
    titleKey: 'learning.shortcuts.categories.navigation',
    subtitleKey: 'learning.shortcuts.categorySubtitles.navigation',
  },
  {
    id: 'curriculum',
    titleKey: 'learning.shortcuts.categories.curriculum',
    subtitleKey: 'learning.shortcuts.categorySubtitles.curriculum',
  },
  {
    id: 'arena',
    titleKey: 'learning.shortcuts.categories.arena',
    subtitleKey: 'learning.shortcuts.categorySubtitles.arena',
  },
  {
    id: 'typing',
    titleKey: 'learning.shortcuts.categories.typing',
    subtitleKey: 'learning.shortcuts.categorySubtitles.typing',
  },
  {
    id: 'result',
    titleKey: 'learning.shortcuts.categories.result',
    subtitleKey: 'learning.shortcuts.categorySubtitles.result',
  },
  {
    id: 'app',
    titleKey: 'learning.shortcuts.categories.app',
    subtitleKey: 'learning.shortcuts.categorySubtitles.app',
  },
];

function resolveActiveContextLabelKey(activeContext: LearningShortcutContext): string {
  switch (activeContext) {
    case 'curriculum':
      return 'learning.shortcuts.contexts.curriculum';
    case 'browse':
      return 'learning.shortcuts.contexts.browse';
    case 'arena-idle':
      return 'learning.shortcuts.contexts.arenaIdle';
    case 'arena-intro':
      return 'learning.shortcuts.contexts.arenaIntro';
    case 'arena-typing':
      return 'learning.shortcuts.contexts.arenaTyping';
    case 'result':
      return 'learning.shortcuts.contexts.result';
    case 'app':
    case 'global':
    default:
      return 'learning.shortcuts.contexts.global';
  }
}

function isCategoryActiveForContext(
  category: LearningShortcutCategory,
  activeContext: LearningShortcutContext,
): boolean {
  switch (category) {
    case 'navigation':
      return activeContext === 'browse' || activeContext === 'global';
    case 'curriculum':
      return activeContext === 'curriculum';
    case 'arena':
      return activeContext === 'arena-idle' || activeContext === 'arena-intro';
    case 'typing':
      return activeContext === 'arena-typing' || activeContext === 'arena-intro';
    case 'result':
      return activeContext === 'result';
    case 'app':
    default:
      return false;
  }
}

function consolidateCategoryItems(
  items: readonly LearningShortcutDefinition[],
): LearningShortcutPopupRowViewModel[] {
  const rows: LearningShortcutPopupRowViewModel[] = [];
  const byI18nKey = new Map<string, number>();

  for (const def of items) {
    const tokens = formatLearningShortcutTokens(def.keys);
    const existingIdx = byI18nKey.get(def.i18nKey);
    if (existingIdx !== undefined) {
      const existing = rows[existingIdx]!;
      rows[existingIdx] = {
        ...existing,
        keyCombos: [...existing.keyCombos, tokens],
      };
      continue;
    }

    byI18nKey.set(def.i18nKey, rows.length);
    rows.push({
      id: def.id,
      i18nKey: def.i18nKey,
      keyCombos: [tokens],
    });
  }

  return rows;
}

export function buildLearningShortcutsPopupViewModel(
  activeContext: LearningShortcutContext,
): LearningShortcutsPopupViewModel {
  const groups: LearningShortcutPopupGroupViewModel[] = [];

  for (const meta of CATEGORY_ORDER) {
    const matching = LEARNING_SHORTCUTS.filter((item) => item.category === meta.id);
    if (matching.length === 0) continue;
    groups.push({
      id: meta.id,
      titleKey: meta.titleKey,
      subtitleKey: meta.subtitleKey,
      isActiveContextGroup: isCategoryActiveForContext(meta.id, activeContext),
      items: consolidateCategoryItems(matching),
    });
  }

  return {
    activeContext,
    activeContextLabelKey: resolveActiveContextLabelKey(activeContext),
    groups,
  };
}

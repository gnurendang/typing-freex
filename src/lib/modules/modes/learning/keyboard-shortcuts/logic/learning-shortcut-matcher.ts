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
 * Stage 3 — Pure-function route policy, context resolver, and keyboard matcher
 * for Learning Mode shortcuts. Zero DOM, Svelte, or store imports.
 */

import type {
  LearningShortcutContext,
  LearningShortcutDefinition,
  LearningShortcutKeys,
  LearningShortcutMatch,
  LearningShortcutStateSnapshot,
} from './learning-shortcut-types.js';

export interface MinimalLearningKeyboardEvent {
  readonly key: string;
  readonly code: string;
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
  readonly metaKey: boolean;
  readonly altGraphKey?: boolean;
}

export function isLearningRoute(pathname: string): boolean {
  return pathname === '/learning' || pathname.startsWith('/learning/');
}

export function resolveLearningShortcutContext(
  snapshot: LearningShortcutStateSnapshot,
): LearningShortcutContext {
  if (snapshot.isInArena) {
    if (snapshot.isTyping) return 'arena-typing';
    if (snapshot.engineState === 'Finished') return 'result';
    if (snapshot.introPhase !== 'none') return 'arena-intro';
    return 'arena-idle';
  }
  if (snapshot.activeTab === 'curriculum') return 'curriculum';
  return 'browse';
}

export function isLearningHelpTrigger(event: MinimalLearningKeyboardEvent): boolean {
  if (event.altGraphKey) return false;
  if (
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    !event.altKey &&
    (event.key === 'F1' || event.code === 'F1')
  ) {
    return true;
  }
  return (
    (event.ctrlKey || event.metaKey) &&
    !event.shiftKey &&
    !event.altKey &&
    (event.key === '/' || event.code === 'Slash')
  );
}

export function matchLearningShortcut(
  event: MinimalLearningKeyboardEvent,
  registry: readonly LearningShortcutDefinition[],
  activeContext: LearningShortcutContext,
): LearningShortcutMatch | null {
  if (event.altGraphKey) return null;

  for (const def of registry) {
    if (def.displayOnly) continue;
    if (!isLearningContextActive(def.context, activeContext)) continue;
    if (learningKeysMatch(event, def.keys)) {
      return { id: def.id, definition: def };
    }
  }
  return null;
}

function isLearningContextActive(
  required: LearningShortcutContext,
  current: LearningShortcutContext,
): boolean {
  if (current === 'arena-typing') return false;
  if (required === 'global') return true;
  if (required === 'browse') {
    return current === 'browse' || current === 'curriculum';
  }
  if (required === 'arena-idle') {
    return current === 'arena-idle' || current === 'arena-intro';
  }
  return required === current;
}

function learningKeysMatch(
  event: MinimalLearningKeyboardEvent,
  keys: LearningShortcutKeys,
): boolean {
  if (Boolean(keys.ctrl) !== (event.ctrlKey || event.metaKey)) return false;
  if (Boolean(keys.shift) !== event.shiftKey) return false;
  if (Boolean(keys.alt) !== event.altKey) return false;

  const eventKey = event.key.length === 1 ? event.key.toUpperCase() : event.key;
  const defKey = keys.key.length === 1 ? keys.key.toUpperCase() : keys.key;

  if (eventKey === defKey) return true;
  if (keys.code && event.code === keys.code) return true;

  return false;
}

export function formatLearningShortcutTokens(keys: LearningShortcutKeys): string[] {
  if (keys.sequenceKeys && keys.sequenceKeys.length > 0) {
    return [...keys.sequenceKeys];
  }

  const tokens: string[] = [];
  if (keys.ctrl) tokens.push('Ctrl');
  if (keys.alt) tokens.push('Alt');
  if (keys.shift) tokens.push('Shift');
  if (keys.meta) tokens.push('Meta');

  if (keys.key === 'Escape') {
    tokens.push('Esc');
  } else if (keys.key === ' ') {
    tokens.push('Space');
  } else if (keys.key === 'ArrowUp') {
    tokens.push('↑');
  } else if (keys.key === 'ArrowDown') {
    tokens.push('↓');
  } else if (keys.key === 'ArrowLeft') {
    tokens.push('←');
  } else if (keys.key === 'ArrowRight') {
    tokens.push('→');
  } else if (keys.key.length === 1) {
    tokens.push(keys.key.toUpperCase());
  } else {
    tokens.push(keys.key);
  }

  return tokens;
}

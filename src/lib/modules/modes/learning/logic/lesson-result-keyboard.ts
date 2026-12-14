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
 * Pure headless keyboard shortcut classifier for the Lesson Result Panel.
 * Zero DOM/Svelte imports (UNIX Rule of Separation).
 */
import type { LessonResultKeyIntent } from '../types/learning-ui.types.js';

export interface LessonResultKeyInput {
  readonly key: string;
  readonly defaultPrevented: boolean;
  readonly isComposing?: boolean;
  readonly ctrlKey?: boolean;
  readonly metaKey?: boolean;
  readonly altKey?: boolean;
  readonly shiftKey?: boolean;
  readonly canAdvance: boolean;
  readonly isDialogOpen?: boolean;
  readonly targetTagName?: string | null;
}

const INTERACTIVE_ENTER_TAGS = new Set(['BUTTON', 'A', 'INPUT', 'SELECT', 'TEXTAREA']);

/**
 * Maps global keydown events on the Lesson Result screen into deterministic navigation intents.
 * Respects open dialogs and focused interactive elements for Enter so sub-level buttons and
 * certificate buttons remain keyboard-operable without interference.
 */
export function classifyLessonResultKey(input: LessonResultKeyInput): LessonResultKeyIntent {
  if (input.defaultPrevented || input.isComposing || input.isDialogOpen) {
    return 'none';
  }
  if (input.ctrlKey || input.metaKey || input.altKey) {
    return 'none';
  }

  if (input.key === 'Tab') {
    if (input.shiftKey) return 'none';
    return 'retry';
  }

  if (input.key === 'Enter') {
    const tag = input.targetTagName ? input.targetTagName.toUpperCase() : '';
    if (INTERACTIVE_ENTER_TAGS.has(tag)) {
      return 'none';
    }
    return input.canAdvance ? 'advance' : 'retry';
  }

  if (input.key === 'Escape') {
    return 'curriculum';
  }

  return 'none';
}

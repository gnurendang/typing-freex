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
 * Pure type definitions for the Classic Mode Keyboard Shortcuts system.
 * Zero runtime dependencies, zero DOM/Svelte imports.
 */

/** Shortcut category for grouping in the help popup */
export type ShortcutCategory = 'navigation' | 'arena' | 'typing' | 'result' | 'app';

/** Context in which a shortcut is active */
export type ShortcutContext =
  | 'global'        // All Classic Mode routes when not typing
  | 'arena-idle'    // Arena route when not typing
  | 'arena-typing'  // Arena route while typing (existing, display-only)
  | 'result'        // Result page (existing, display-only)
  | 'app';          // Entire app (existing, display-only)

/** Key combination representation */
export interface ShortcutKeys {
  readonly key: string;
  readonly code?: string;
  readonly ctrl?: boolean;
  readonly shift?: boolean;
  readonly alt?: boolean;
  readonly meta?: boolean;
  readonly sequenceKeys?: readonly string[];
}

/** Single shortcut definition */
export interface ShortcutDefinition {
  readonly id: string;
  readonly keys: ShortcutKeys;
  readonly i18nKey: string;
  readonly category: ShortcutCategory;
  readonly context: ShortcutContext;
  readonly displayOnly?: boolean;
}

/** Result returned when a keyboard event matches a shortcut definition */
export interface ShortcutMatch {
  readonly id: string;
  readonly definition: ShortcutDefinition;
}

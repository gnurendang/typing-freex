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
 * mode-select-types.ts
 * Pure type definitions for Mode Select module.
 * Zero runtime. Zero framework dependencies.
 */

import type { AsciiMode } from './ascii-art-data';

/** Static configuration for a single game mode ribbon */
export interface ModeConfig {
  /** Unique mode key used for routing & i18n lookup */
  readonly key: string;
  /** AsciiArtCanvas mode identifier */
  readonly asciiMode: AsciiMode;
  /** i18n namespace prefix (e.g. 'modeSelect.classic') */
  readonly i18nPrefix: string;
  /** Whether mode is currently playable */
  readonly available: boolean;
  /** CSS accent color value (CSS variable reference) */
  readonly accentVar: string;
  /** Horizontal stagger alignment & chevron direction: 'left' (docked left, points right) or 'right' (docked right, points left) */
  readonly stagger: 'left' | 'right';
}

/** Visual focus state for a ribbon */
export type RibbonFocusState = 'idle' | 'focused' | 'flash';


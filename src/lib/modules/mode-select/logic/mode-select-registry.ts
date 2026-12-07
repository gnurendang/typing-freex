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
 * Stage 2a — Static Declarative Mode Select Registry (`mode-select-registry.ts`).
 * Pure data catalog using semantic design tokens. Zero Svelte, DOM, or store dependencies.
 */

import type { ModeDefinition, ModeId } from '../types/mode-select.types';

export const MODE_SELECT_DEFINITIONS: readonly ModeDefinition[] = Object.freeze([
  Object.freeze({
    key: 'classic',
    asciiMode: 'classic',
    route: '/',
    i18nPrefix: 'modeSelect.classic',
    available: true,
    accentVar: 'var(--tt-primary)',
    stagger: 'left',
  }),
  Object.freeze({
    key: 'learning',
    asciiMode: 'learning',
    route: '/learning',
    i18nPrefix: 'modeSelect.learning',
    available: true,
    accentVar: 'var(--color-status-indigo)',
    stagger: 'right',
  }),
  Object.freeze({
    key: 'games',
    asciiMode: 'games',
    route: null,
    i18nPrefix: 'modeSelect.games',
    available: false,
    accentVar: 'var(--color-status-green)',
    stagger: 'left',
  }),
]);

export function findModeDefinition(key: ModeId | string): ModeDefinition | undefined {
  const normalized = key === 'arena' ? 'classic' : key;
  return MODE_SELECT_DEFINITIONS.find((mode) => mode.key === normalized);
}

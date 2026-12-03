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
 * Canonical TypeScript Contracts for the Typing Sound System.
 * Pure Data Layer — zero Svelte, DOM, or reactive state dependencies.
 */

export type SoundSourceType = 'sample' | 'synthesized' | 'sequence';

export type SoundCategory = 'click' | 'error' | 'warning';

export type TimeWarningSeconds = 0 | 1 | 3 | 5 | 10;

export interface SoundPackDef {
  /** Canonical pack identifier */
  readonly id: string;
  /** Localization key for display label */
  readonly label: string;
  /** Sound category */
  readonly category: SoundCategory;
  /** Playback mechanism ('sample' uses random pool, 'synthesized' single tone, 'sequence' scale notes) */
  readonly sourceType: SoundSourceType;
  /** Number of distinct variations in the pack */
  readonly variants: number;
  /** Optional static asset base path (falls back to 32-bit physical synthesis if offline/absent) */
  readonly basePath?: string;
}

export interface SoundSettings {
  readonly enabled: boolean;
  readonly clickPack: string;
  readonly errorPack: string;
  readonly warningSeconds: TimeWarningSeconds;
  readonly volume: number;
}

export const DEFAULT_SOUND_SETTINGS: SoundSettings = {
  enabled: false,
  clickPack: 'nk-creams',
  errorPack: 'error-damage',
  warningSeconds: 0,
  volume: 0.5,
} as const;


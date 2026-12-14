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
 * Pure validation, clamping, and mutual-exclusion helpers for Learning Mode settings.
 * Zero Svelte, DOM, or reactive state dependencies (UNIX Rule of Separation).
 */
import type { HandGuideStyle } from '@/core/hand-guide';
import { normalizeSmoothCaretSpeed, type SmoothCaretSpeed } from '@/core/caret';
import {
  DEFAULT_LEARNING_SETTINGS,
  LEARNING_SCALE_MAX,
  LEARNING_SCALE_MIN,
  LEARNING_SOUND_VOLUME_MAX,
  LEARNING_SOUND_VOLUME_MIN,
  SINGLE_LEARNING_HAND_STYLE,
} from './learning-settings-defaults.js';

/** Learning Mode uses 1 canonical sprite-based hand guide style; legacy values normalize cleanly. */
export function normalizeLearningHandStyle(_raw: string | undefined | null): HandGuideStyle {
  return SINGLE_LEARNING_HAND_STYLE;
}

export function clampLearningScaleSize(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_LEARNING_SETTINGS.keymapSize;
  const clamped = Math.max(LEARNING_SCALE_MIN, Math.min(LEARNING_SCALE_MAX, value));
  return Math.round(clamped * 10) / 10;
}

export function clampLearningSoundVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_LEARNING_SETTINGS.soundVolume;
  const clamped = Math.max(LEARNING_SOUND_VOLUME_MIN, Math.min(LEARNING_SOUND_VOLUME_MAX, value));
  return Math.round(clamped * 100) / 100;
}

export function parseLearningSoundVolume(raw: string | undefined | null): number | null {
  if (raw === undefined || raw === null) return null;
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return null;
  return clampLearningSoundVolume(parsed);
}

export function parseLearningPackId(
  raw: string | undefined | null,
  validator: (id: string) => boolean,
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  return validator(trimmed) ? trimmed : null;
}

export function parseLearningOneOf<T extends string>(
  raw: string | undefined | null,
  allowed: readonly T[],
): T | null {
  if (!raw) return null;
  return allowed.includes(raw as T) ? (raw as T) : null;
}

export function parseLearningBoolean(raw: string | undefined | null): boolean | null {
  if (raw === 'true') return true;
  if (raw === 'false') return false;
  return null;
}

export function parseLearningSmoothCaretSpeed(
  raw: string | undefined | null,
): SmoothCaretSpeed | null {
  if (raw === undefined || raw === null) return null;
  const trimmed = raw.trim().toLowerCase();
  if (
    trimmed === 'off' ||
    trimmed === 'slow' ||
    trimmed === 'medium' ||
    trimmed === 'fast' ||
    trimmed === 'true' ||
    trimmed === 'false'
  ) {
    return normalizeSmoothCaretSpeed(trimmed);
  }
  return null;
}

export function parseLearningClampedScale(raw: string | undefined | null): number | null {
  if (raw === undefined || raw === null) return null;
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed)) return null;
  return clampLearningScaleSize(parsed);
}

export type CoachDisplayState = 'both' | 'keymap' | 'hands' | 'off';

export function resolveCoachDisplayState(
  keymapEnabled: boolean,
  handGuideEnabled: boolean,
): CoachDisplayState {
  if (keymapEnabled && handGuideEnabled) return 'both';
  if (keymapEnabled && !handGuideEnabled) return 'keymap';
  if (!keymapEnabled && handGuideEnabled) return 'hands';
  return 'off';
}

export function coachFlagsFromDisplayState(
  state: CoachDisplayState,
): { readonly keymapEnabled: boolean; readonly handGuideEnabled: boolean } {
  switch (state) {
    case 'both':
      return { keymapEnabled: true, handGuideEnabled: true };
    case 'keymap':
      return { keymapEnabled: true, handGuideEnabled: false };
    case 'hands':
      return { keymapEnabled: false, handGuideEnabled: true };
    case 'off':
    default:
      return { keymapEnabled: false, handGuideEnabled: false };
  }
}

/**
 * Resolves independent Keymap and Hand Overlay visibility flags for Learning Mode.
 * Supports all 4 orthogonal combinations cleanly (`both`, `keymap`, `hands`, `off`).
 */
export function resolveMutuallyExclusiveCoachFlags(
  rawKeymapEnabled: string | undefined | null,
  rawHandGuideEnabled: string | undefined | null,
  legacyCoachDisplay: string | undefined | null,
): { readonly keymapEnabled: boolean; readonly handGuideEnabled: boolean } {
  const parsedKeymap = parseLearningBoolean(rawKeymapEnabled);
  const parsedHand = parseLearningBoolean(rawHandGuideEnabled);

  if (parsedKeymap !== null || parsedHand !== null) {
    const km = parsedKeymap ?? DEFAULT_LEARNING_SETTINGS.keymapEnabled;
    const hg = parsedHand ?? DEFAULT_LEARNING_SETTINGS.handGuideEnabled;
    return { keymapEnabled: km, handGuideEnabled: hg };
  }

  switch (legacyCoachDisplay) {
    case 'hands_only':
      return { keymapEnabled: false, handGuideEnabled: true };
    case 'off':
      return { keymapEnabled: false, handGuideEnabled: false };
    case 'keymap_only':
      return { keymapEnabled: true, handGuideEnabled: false };
    case 'keymap_and_hands':
      return { keymapEnabled: true, handGuideEnabled: true };
    default:
      return {
        keymapEnabled: DEFAULT_LEARNING_SETTINGS.keymapEnabled,
        handGuideEnabled: DEFAULT_LEARNING_SETTINGS.handGuideEnabled,
      };
  }
}

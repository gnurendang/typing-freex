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
 * Pure schema, defaults, and validation constants for Learning Mode's independent settings.
 * Isolated 100% from Classic Mode's `settingsStore` (UNIX Rule of Separation).
 */
import type {
  KeymapLegendStyle,
  KeymapShowKeys,
  KeymapStyle,
} from '@/core/keymap';
import type {
  HandGuideHands,
  HandGuideLegendStyle,
  HandGuideMode,
  HandGuideStyle,
} from '@/core/hand-guide';
import type { SpeedUnit } from '@/core/typing-engine';
import {
  DEFAULT_CLASSIC_SMOOTH_CARET,
  VALID_SMOOTH_CARET_SPEEDS,
  type CaretVisualStyle,
  type SmoothCaretSpeed,
} from '@/core/caret';

export type LearningCoachMode = 'static' | 'react' | 'next';
export type { CaretVisualStyle, SmoothCaretSpeed };

export const LEARNING_SCALE_MIN = 0.5;
export const LEARNING_SCALE_MAX = 2.0;
export const LEARNING_SCALE_STEP = 0.1;
export const LEARNING_SCALE_PRESETS: readonly number[] = [0.8, 1.0, 1.2, 1.5, 2.0];

export const LEARNING_SOUND_VOLUME_MIN = 0.0;
export const LEARNING_SOUND_VOLUME_MAX = 2.0;

export const LEARNING_SETTINGS_STORAGE_PREFIX = 'typing_freex.learning.pref.';

export const LEARNING_SETTING_DB_KEYS: readonly string[] = [
  'learning.pref.speed_unit',
  'learning.pref.caret_style',
  'learning.pref.smooth_caret',
  'learning.pref.show_live_targets',
  'learning.pref.keymap_enabled',
  'learning.pref.hand_guide_enabled',
  'learning.pref.coach_display',
  'learning.pref.keymap_mode',
  'learning.pref.keymap_style',
  'learning.pref.keymap_legend',
  'learning.pref.keymap_show_keys',
  'learning.pref.keymap_size',
  'learning.pref.hand_guide_mode',
  'learning.pref.hand_guide_style',
  'learning.pref.hand_guide_legend',
  'learning.pref.hand_guide_hands',
  'learning.pref.hand_guide_size',
  'learning.pref.hand_guide_tip_glow',
  'learning.pref.hand_guide_finger_labels',
  'learning.pref.sound_enabled',
  'learning.pref.sound_volume',
  'learning.pref.sound_click_pack',
  'learning.pref.sound_error_pack',
  'learning.pref.scale_v2_migrated',
];

export const VALID_LEARNING_SPEED_UNITS: readonly SpeedUnit[] = ['wpm', 'cpm'];

export const VALID_LEARNING_CARET_STYLES: readonly CaretVisualStyle[] = [
  'line',
  'block',
  'underline',
  'outline',
];

export const VALID_LEARNING_SMOOTH_CARET_SPEEDS: readonly SmoothCaretSpeed[] =
  VALID_SMOOTH_CARET_SPEEDS;

export const DEFAULT_LEARNING_SMOOTH_CARET: SmoothCaretSpeed = DEFAULT_CLASSIC_SMOOTH_CARET;

export const VALID_LEARNING_KEYMAP_MODES: readonly LearningCoachMode[] = [
  'static',
  'react',
  'next',
];

export const VALID_LEARNING_KEYMAP_STYLES: readonly KeymapStyle[] = [
  'staggered',
  'alice',
  'matrix',
  'split',
  'split_matrix',
  'steno',
  'steno_matrix',
];

export const VALID_LEARNING_KEYMAP_LEGENDS: readonly KeymapLegendStyle[] = [
  'lowercase',
  'uppercase',
  'blank',
  'dynamic',
];

export const VALID_LEARNING_KEYMAP_SHOW_KEYS: readonly KeymapShowKeys[] = [
  'minimal',
  'minimal_numrow',
  'full',
];

export const VALID_LEARNING_HAND_MODES: readonly HandGuideMode[] = [
  'static',
  'react',
  'next',
];

export const SINGLE_LEARNING_HAND_STYLE: HandGuideStyle = 'robot';

export const VALID_LEARNING_HAND_STYLES: readonly HandGuideStyle[] = [
  SINGLE_LEARNING_HAND_STYLE,
];

export const VALID_LEARNING_HAND_LEGENDS: readonly HandGuideLegendStyle[] = [
  'keys',
  'finger_name',
  'blank',
  'dynamic',
];

export const VALID_LEARNING_HAND_VISIBILITY: readonly HandGuideHands[] = [
  'both',
  'left',
  'right',
];

export const DEFAULT_LEARNING_SETTINGS = {
  speedUnit: 'wpm' as SpeedUnit,
  caretStyle: 'line' as CaretVisualStyle,
  smoothCaret: DEFAULT_LEARNING_SMOOTH_CARET as SmoothCaretSpeed,
  showLiveTargets: true,
  keymapEnabled: true,
  handGuideEnabled: true,
  keymapMode: 'next' as LearningCoachMode,
  keymapStyle: 'staggered' as KeymapStyle,
  keymapLegendStyle: 'dynamic' as KeymapLegendStyle,
  keymapShowKeys: 'full' as KeymapShowKeys,
  keymapSize: 1.5,
  handGuideMode: 'next' as HandGuideMode,
  handGuideStyle: 'robot' as HandGuideStyle,
  handGuideLegendStyle: 'dynamic' as HandGuideLegendStyle,
  handGuideHands: 'both' as HandGuideHands,
  handGuideSize: 1.5,
  handGuideTipGlow: true,
  handGuideFingerLabels: true,
  soundEnabled: true,
  soundVolume: 1.0,
  soundClickPack: 'click',
  soundErrorPack: 'error-damage',
} as const;

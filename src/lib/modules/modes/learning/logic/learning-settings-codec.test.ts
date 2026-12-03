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

import { describe, expect, it } from 'vitest';
import {
  LEARNING_SETTING_DB_KEYS,
  SINGLE_LEARNING_HAND_STYLE,
  VALID_LEARNING_HAND_STYLES,
} from './learning-settings-defaults.js';
import { normalizeLearningHandStyle } from './learning-settings-codec.js';
import { LEARNING_SETTINGS_ITEMS } from './learning-settings-registry.js';
import {
  updateLearningSetting,
  useLearningSettingsStore,
} from '../stores/learning-settings.store.svelte.js';

describe('learning-settings single hand style & unified scale sync', () => {
  it('enforces exactly 1 canonical hand guide style in Learning Mode', () => {
    expect(VALID_LEARNING_HAND_STYLES).toHaveLength(1);
    expect(VALID_LEARNING_HAND_STYLES[0]).toBe(SINGLE_LEARNING_HAND_STYLE);

    expect(normalizeLearningHandStyle('robot')).toBe(SINGLE_LEARNING_HAND_STYLE);
    expect(normalizeLearningHandStyle('minimal')).toBe(SINGLE_LEARNING_HAND_STYLE);
    expect(normalizeLearningHandStyle('cyber')).toBe(SINGLE_LEARNING_HAND_STYLE);
    expect(normalizeLearningHandStyle(null)).toBe(SINGLE_LEARNING_HAND_STYLE);
    expect(normalizeLearningHandStyle(undefined)).toBe(SINGLE_LEARNING_HAND_STYLE);
    expect(normalizeLearningHandStyle('unknown')).toBe(SINGLE_LEARNING_HAND_STYLE);
  });

  it('excludes legacy style, legend, and font_size items from Learning Settings registry and DB keys', () => {
    const ids = LEARNING_SETTINGS_ITEMS.map((item) => item.id);
    expect(ids).not.toContain('learning_hand_guide_style');
    expect(ids).not.toContain('learning_hand_guide_legend');
    expect(ids).not.toContain('learning_font_size');
    expect(LEARNING_SETTING_DB_KEYS).not.toContain('learning.pref.font_size');
    expect(ids).toContain('learning_hand_guide_mode');
    expect(ids).toContain('learning_hand_guide_hands');
    expect(ids).toContain('learning_hand_guide_tip_glow');
    expect(ids).toContain('learning_hand_guide_finger_labels');
    expect(ids).toContain('learning_hand_guide_size');
    expect(ids).toContain('learning_keymap_size');
    expect(LEARNING_SETTING_DB_KEYS).toContain('learning.pref.hand_guide_finger_labels');
  });

  it('defaults interactive fingertip target glow to enabled (true) and toggles persistently', async () => {
    const store = useLearningSettingsStore();
    expect(store.handGuideTipGlow).toBe(true);

    await updateLearningSetting('learning.pref.hand_guide_tip_glow', 'false');
    expect(store.handGuideTipGlow).toBe(false);

    await updateLearningSetting('learning.pref.hand_guide_tip_glow', 'true');
    expect(store.handGuideTipGlow).toBe(true);
  });

  it('defaults knuckle-base finger labels to enabled (true) and toggles persistently', async () => {
    const store = useLearningSettingsStore();
    expect(store.handGuideFingerLabels).toBe(true);

    await updateLearningSetting('learning.pref.hand_guide_finger_labels', 'false');
    expect(store.handGuideFingerLabels).toBe(false);

    await updateLearningSetting('learning.pref.hand_guide_finger_labels', 'true');
    expect(store.handGuideFingerLabels).toBe(true);
  });

  it('locks keymapSize and handGuideSize in 1:1 sync regardless of which key is updated', async () => {
    const store = useLearningSettingsStore();
    await updateLearningSetting('learning.pref.keymap_size', '1.8');
    expect(store.keymapSize).toBe(1.8);
    expect(store.handGuideSize).toBe(1.8);

    await updateLearningSetting('learning.pref.hand_guide_size', '1.2');
    expect(store.keymapSize).toBe(1.2);
    expect(store.handGuideSize).toBe(1.2);
  });
});

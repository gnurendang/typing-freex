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
import { filterSettings } from '#lib/shared/settings/settings-search.js';
import {
  LEARNING_SETTINGS_ITEMS,
  LEARNING_SETTINGS_SECTIONS,
} from './learning-settings-registry.js';

const mockTranslations: Record<string, string> = {
  'learning.settings.sections.languageMode': 'Default Language & Curriculum Mode',
  'learning.settings.sections.arena': 'Arena & Caret',
  'learning.settings.sections.keymap': 'Visual Keymap',
  'learning.settings.sections.handGuide': 'Hand Guide',
  'learning.settings.sections.sound': 'Typing Sound',
  'learning.settings.sections.data': 'Preferences & Progress',
  'learning.settings.curriculumLanguage': 'Default Word Drill Language',
  'learning.settings.curriculumLanguageDesc': 'Default human language for word and sentence lessons.',
  'learning.settings.freeExploreMode': 'Free Explore Mode',
  'learning.settings.freeExploreModeDesc': 'Unlock every chapter for ungraded practice.',
  'learning.settings.speedUnit': 'Primary Speed Unit',
  'learning.settings.speedUnitDesc': 'Display speed and target benchmarks in WPM or CPM.',
  'learning.settings.fontSize': 'Lesson Text Size',
  'learning.settings.fontSizeDesc': 'Adjust typing stream typography inside Learning Arena.',
  'learning.settings.caretStyle': 'Caret Style',
  'learning.settings.caretStyleDesc': 'Visual cursor shape inside lesson drills.',
  'learning.settings.smoothCaret': 'Smooth Caret Motion',
  'learning.settings.smoothCaretDesc': 'Animate cursor transitions smoothly.',
  'learning.settings.showLiveTargets': 'Show Live Target Gauges',
  'learning.settings.showLiveTargetsDesc': 'Display speed, accuracy targets, and progress bar.',
  'learning.settings.keymapMode': 'Keymap Behavior Mode',
  'learning.settings.keymapModeDesc': 'Choose how keys illuminate.',
  'learning.settings.keymapStyle': 'Keyboard Geometry',
  'learning.settings.keymapStyleDesc': 'Physical layout shape used by the Learning Keymap.',
  'learning.settings.keymapLegend': 'Keycap Labels',
  'learning.settings.keymapLegendDesc': 'Character casing or hint style.',
  'learning.settings.keymapShowKeys': 'Visible Key Scope',
  'learning.settings.keymapShowKeysDesc': 'Compact alpha keys or full modifiers.',
  'learning.settings.keymapSize': 'Keymap Scale',
  'learning.settings.keymapSizeDesc': 'Adjust the size of the on-screen keyboard.',
  'learning.settings.handGuideMode': 'Hand Guide Mode',
  'learning.settings.handGuideModeDesc': 'Control how fingers respond.',
  'learning.settings.handGuideStyle': 'Hand Guide Style',
  'learning.settings.handGuideStyleDesc': 'Visual sprite aesthetic.',
  'learning.settings.handGuideLegend': 'Finger Callouts',
  'learning.settings.handGuideLegendDesc': 'Label displayed above the active finger.',
  'learning.settings.handGuideHands': 'Visible Hands',
  'learning.settings.handGuideHandsDesc': 'Display both hands or focus on one.',
  'learning.settings.handGuideSize': 'Hand Guide Scale',
  'learning.settings.handGuideSizeDesc': 'Adjust the scale of the hand guide overlay.',
  'learning.settings.soundEnabled': 'Learning Keystroke Audio',
  'learning.settings.soundEnabledDesc': 'Play mechanical click and error sounds independently.',
  'settings.sound.volume': 'Sound Volume',
  'settings.sound.volumeDesc': 'Change the volume of the sound effects.',
  'settings.sound.clickPack': 'Play Sound on Click',
  'settings.sound.clickPackDesc': 'Plays a short sound when you press a key.',
  'settings.sound.errorPack': 'Play Sound on Error',
  'settings.sound.errorPackDesc': 'Plays a short sound on error.',
  'learning.settings.resetPreferences': 'Reset Learning Preferences',
  'learning.settings.resetPreferencesDesc': 'Restore all Learning Mode settings to defaults.',
  'learning.settings.resetProgress': 'Reset Curriculum Progress',
  'learning.settings.resetProgressDesc': 'Clear stars, history, and certificates.',
};

const mockT = (key: string): string => mockTranslations[key] ?? key;

describe('learning-settings-registry & filterSettings pipeline', () => {
  it('ensures unique item IDs and valid sectionId references', () => {
    const sectionIds = new Set(LEARNING_SETTINGS_SECTIONS.map((s) => s.id));
    const itemIds = new Set<string>();

    for (const item of LEARNING_SETTINGS_ITEMS) {
      expect(sectionIds.has(item.sectionId)).toBe(true);
      expect(itemIds.has(item.id)).toBe(false);
      itemIds.add(item.id);
    }
  });

  it('returns all Learning items and sections when query is empty', () => {
    const res = filterSettings('', LEARNING_SETTINGS_ITEMS, LEARNING_SETTINGS_SECTIONS, mockT);
    expect(res.isEmpty).toBe(false);
    expect(res.visibleSectionIds.size).toBe(LEARNING_SETTINGS_SECTIONS.length);
    expect(res.matchedItemIds.size).toBe(LEARNING_SETTINGS_ITEMS.length);
  });

  it('isolates speed unit items when searching for CPM or WPM', () => {
    const cpmRes = filterSettings('cpm', LEARNING_SETTINGS_ITEMS, LEARNING_SETTINGS_SECTIONS, mockT);
    expect(cpmRes.isEmpty).toBe(false);
    expect(cpmRes.matchedItemIds.has('learning_speed_unit')).toBe(true);
    expect(cpmRes.visibleSectionIds.has('arena')).toBe(true);
    expect(cpmRes.visibleSectionIds.has('keymap')).toBe(false);

    const wpmRes = filterSettings('primary speed unit', LEARNING_SETTINGS_ITEMS, LEARNING_SETTINGS_SECTIONS, mockT);
    expect(wpmRes.matchedItemIds.has('learning_speed_unit')).toBe(true);
    expect(wpmRes.matchedItemIds.size).toBe(1);
  });

  it('filters individual items inside multi-item sections (e.g., alice geometry, reset progress)', () => {
    const aliceRes = filterSettings('alice', LEARNING_SETTINGS_ITEMS, LEARNING_SETTINGS_SECTIONS, mockT);
    expect(aliceRes.matchedItemIds.has('learning_keymap_style')).toBe(true);
    expect(aliceRes.matchedItemIds.size).toBe(1);
    expect(aliceRes.visibleSectionIds.has('keymap')).toBe(true);

    const resetRes = filterSettings('clear stars', LEARNING_SETTINGS_ITEMS, LEARNING_SETTINGS_SECTIONS, mockT);
    expect(resetRes.matchedItemIds.has('learning_reset_progress')).toBe(true);
    expect(resetRes.matchedItemIds.has('learning_reset_preferences')).toBe(false);
    expect(resetRes.visibleSectionIds.has('data')).toBe(true);
  });

  it('returns isEmpty = true for unmatched queries', () => {
    const emptyRes = filterSettings('zz_nonexistent_learning_999', LEARNING_SETTINGS_ITEMS, LEARNING_SETTINGS_SECTIONS, mockT);
    expect(emptyRes.isEmpty).toBe(true);
    expect(emptyRes.matchedItemIds.size).toBe(0);
    expect(emptyRes.visibleSectionIds.size).toBe(0);
  });
});


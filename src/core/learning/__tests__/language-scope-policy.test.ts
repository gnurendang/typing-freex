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
import { getCurriculumChapters } from '../curriculum-loader';
import {
  doesSubLevelKindUseLanguage,
  getChapterLanguageScopeSummary,
  getLevelLanguageScopeSummary,
  resolveEffectiveSubLevelStorageLanguage,
  resolveSubLevelSupportsLanguage,
} from '../language-scope-policy';
import { UNIVERSAL_LEARNING_LANGUAGE } from '../learning-language';
import type { SubLevelKind } from '../sublevel-blueprint';

describe('language-scope-policy', () => {
  it('classifies mechanical tile-box kinds as universal and word/sentence kinds as language-scoped', () => {
    const universalKinds: SubLevelKind[] = [
      'key_discovery',
      'alternation_cadence',
      'bigram_trigram',
      'clinic_isolation',
    ];
    const languageKinds: SubLevelKind[] = [
      'word_foundation',
      'word_fluency',
      'phrase_rhythm',
      'sentence_precision',
      'speed_stamina',
      'mastery_check',
    ];

    for (const kind of universalKinds) {
      expect(doesSubLevelKindUseLanguage(kind)).toBe(false);
      expect(resolveSubLevelSupportsLanguage(true, kind, true)).toBe(false);
      expect(resolveSubLevelSupportsLanguage(true, kind, false)).toBe(false);
    }

    for (const kind of languageKinds) {
      expect(doesSubLevelKindUseLanguage(kind)).toBe(true);
      expect(resolveSubLevelSupportsLanguage(true, kind, true)).toBe(true);
      expect(resolveSubLevelSupportsLanguage(true, kind, false)).toBe(false);
      expect(resolveSubLevelSupportsLanguage(false, kind, true)).toBe(false);
    }
  });

  it('stores universal sub-levels under universal language even inside language-supporting levels', () => {
    expect(
      resolveEffectiveSubLevelStorageLanguage(
        { supportsLanguage: true },
        { supportsLanguage: false },
        'id',
      ),
    ).toBe(UNIVERSAL_LEARNING_LANGUAGE);

    expect(
      resolveEffectiveSubLevelStorageLanguage(
        { supportsLanguage: true },
        { supportsLanguage: true },
        'id',
      ),
    ).toBe('id');

    expect(
      resolveEffectiveSubLevelStorageLanguage(
        { supportsLanguage: false },
        { supportsLanguage: false },
        'spanish',
      ),
    ).toBe(UNIVERSAL_LEARNING_LANGUAGE);
  });

  it('produces accurate hybrid vs universal vs language-only summaries across all 16 chapters', () => {
    const chapters = getCurriculumChapters();
    expect(chapters.length).toBe(16);

    const ch01 = chapters.find((c) => c.id === 'ch01_home_row');
    expect(ch01).toBeDefined();
    if (!ch01) return;

    const ch01Summary = getChapterLanguageScopeSummary(ch01);
    expect(ch01Summary.supportsLanguage).toBe(true);
    // ch01 lv01..lv04 use anchor_pairs (universal); lv05..lv07 support natural languages
    expect(ch01Summary.universalLevelCount).toBe(4);
    expect(ch01Summary.languageLevelCount).toBe(3);
    expect(ch01Summary.totalLevelCount).toBe(7);

    // ch01_lv05 is a key_intro level with supportsLanguage: true -> hybrid (mechanical intros + word stages)
    const lv05 = ch01.levels.find((l) => l.id === 'ch01_lv05_gh_center_reach');
    expect(lv05).toBeDefined();
    if (lv05) {
      const lv05Summary = getLevelLanguageScopeSummary(lv05);
      expect(lv05Summary.mode).toBe('hybrid');
      expect(lv05Summary.universalSubLevelCount).toBeGreaterThan(0);
      expect(lv05Summary.languageSubLevelCount).toBeGreaterThan(0);
      expect(lv05Summary.universalSubLevelCount + lv05Summary.languageSubLevelCount).toBe(
        lv05.subLevels.length,
      );
    }

    // ch01_lv07 is chapter_exam -> language_only
    const lv07 = ch01.levels.find((l) => l.id === 'ch01_lv07_home_row_exam');
    expect(lv07).toBeDefined();
    if (lv07) {
      const lv07Summary = getLevelLanguageScopeSummary(lv07);
      expect(lv07Summary.mode).toBe('language_only');
      expect(lv07Summary.universalSubLevelCount).toBe(0);
      expect(lv07Summary.languageSubLevelCount).toBe(lv07.subLevels.length);
    }
  });
});

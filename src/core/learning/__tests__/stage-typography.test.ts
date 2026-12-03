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
import type { LearningLevelDef } from '../curriculum-schema';
import type { LearningSubLevelDef } from '../sublevel-blueprint';
import {
  EMPTY_DRILL_DENSITY,
  LEARNING_CARDLESS_WCAG_FLOOR_REM,
  LEARNING_MAX_CEILING_REM,
  LEARNING_WCAG_MIN_FLOOR_REM,
  measureDrillDensity,
  resolveStageTypography,
} from '../stage-typography';

function makeLevel(overrides: Partial<LearningLevelDef> = {}): LearningLevelDef {
  return {
    id: 'ch01_lv01',
    chapterId: 'ch01_home_row',
    order: 1,
    archetype: 'key_intro',
    supportsLanguage: true,
    titleKey: 't',
    objectiveKey: 'o',
    tipKey: 'tip',
    focusKeys: ['f', 'j'],
    unlockedKeys: ['f', 'j'],
    prerequisiteLevelId: null,
    criteria: {
      minAccuracy: 94,
      minWpm: 20,
      starWpm: [20, 30, 45],
      starAccuracy: [94, 97, 99],
      targetWordCount: 16,
    },
    drills: {
      pattern: 'standard',
      en: ['fff jjj'],
      id: ['fff jjj'],
    },
    subLevels: [],
    ...overrides,
  };
}

function makeSubLevel(overrides: Partial<LearningSubLevelDef> = {}): LearningSubLevelDef {
  return {
    id: 'ch01_lv01__sub01',
    levelId: 'ch01_lv01',
    chapterId: 'ch01_home_row',
    order: 1,
    totalSubLevels: 11,
    kind: 'key_discovery',
    screenCategory: 'intro',
    introducedKey: 'f',
    requiresSpace: false,
    isolateIntroducedKeyOnly: true,
    targetCharCountOverride: 8,
    supportsLanguage: false,
    titleKey: 't',
    objectiveKey: 'o',
    focusKeys: ['f'],
    unlockedKeys: ['f'],
    prerequisiteSubLevelId: null,
    criteria: {
      minAccuracy: 94,
      minWpm: 15,
      starWpm: [15, 22, 32],
      starAccuracy: [94, 97, 99],
      targetWordCount: 8,
    },
    ...overrides,
  };
}

describe('stage-typography UNIX pure engine', () => {
  it('measures drill density accurately in a single pass and handles empty drills', () => {
    expect(measureDrillDensity([])).toEqual(EMPTY_DRILL_DENSITY);

    const shortDensity = measureDrillDensity(['sad', 'lad', 'fad', 'ask']);
    expect(shortDensity.wordCount).toBe(4);
    expect(shortDensity.totalChars).toBe(12);
    expect(shortDensity.avgTokenLength).toBe(3);
    expect(shortDensity.maxTokenLength).toBe(3);
    expect(shortDensity.hasLongTokens).toBe(false);
    expect(shortDensity.hasComplexChars).toBe(false);

    const codeDensity = measureDrillDensity(['const_value', 'array[0]', 'return;']);
    expect(codeDensity.wordCount).toBe(3);
    expect(codeDensity.maxTokenLength).toBe(11);
    expect(codeDensity.hasLongTokens).toBe(true);
    expect(codeDensity.hasComplexChars).toBe(true);
  });

  it('maintains WCAG 2.2 AA minimum floor (>= 1.25rem) and relative rem+clamp units across all sub-level kinds', () => {
    const kinds: LearningSubLevelDef['kind'][] = [
      'key_discovery',
      'alternation_cadence',
      'bigram_trigram',
      'clinic_isolation',
      'word_foundation',
      'word_fluency',
      'phrase_rhythm',
      'sentence_precision',
      'speed_stamina',
      'mastery_check',
    ];

    const codingLevel = makeLevel({ chapterId: 'ch08_symbols_developer_syntax' });
    const heavyDensity = measureDrillDensity([
      'configuration_manager',
      'async_handler(0)',
      'status!==200',
    ]);

    for (const kind of kinds) {
      const displayMode =
        kind === 'key_discovery' ||
        kind === 'alternation_cadence' ||
        kind === 'bigram_trigram' ||
        kind === 'clinic_isolation'
          ? 'tile_boxes'
          : kind === 'word_foundation' || kind === 'word_fluency'
            ? 'word_strip'
            : 'sentence_stage';

      const spec = resolveStageTypography({
        level: codingLevel,
        subLevel: makeSubLevel({ kind, chapterId: codingLevel.chapterId }),
        displayMode,
          density: heavyDensity,
        hasVisualGuide: true,
      });

      expect(spec.minFloorRem).toBeGreaterThanOrEqual(LEARNING_WCAG_MIN_FLOOR_REM);
      expect(spec.maxCeilingRem).toBeGreaterThan(spec.minFloorRem);
      expect(spec.arenaFontSizeCss).toContain('clamp(');
      expect(spec.arenaFontSizeCss).toContain('rem');
      expect(spec.arenaFontSizeCss).toContain('dvh');
      expect(spec.arenaFontSizeCss).not.toContain('px');
      expect(spec.tileSizeCss).toContain('clamp(');
      expect(spec.introTitleSizeCss).toContain('rem');
    }
  });

  it('scales typography hierarchically by sub-level kind (isolation > pattern, foundation > fluency, phrase > stamina)', () => {
    const level = makeLevel();
    const normalDensity = measureDrillDensity(['fall', 'jask', 'flask', 'salad']);

    const discovery = resolveStageTypography({
      level,
      subLevel: makeSubLevel({ kind: 'key_discovery' }),
      displayMode: 'tile_boxes',
      density: normalDensity,
      hasVisualGuide: true,
    });
    const pattern = resolveStageTypography({
      level,
      subLevel: makeSubLevel({ kind: 'alternation_cadence' }),
      displayMode: 'tile_boxes',
      density: normalDensity,
      hasVisualGuide: true,
    });
    const wordFoundation = resolveStageTypography({
      level,
      subLevel: makeSubLevel({ kind: 'word_foundation' }),
      displayMode: 'word_strip',
      density: normalDensity,
      hasVisualGuide: true,
    });
    const wordFluency = resolveStageTypography({
      level,
      subLevel: makeSubLevel({ kind: 'word_fluency' }),
      displayMode: 'word_strip',
      density: normalDensity,
      hasVisualGuide: true,
    });
    const phrase = resolveStageTypography({
      level,
      subLevel: makeSubLevel({ kind: 'phrase_rhythm' }),
      displayMode: 'sentence_stage',
      density: normalDensity,
      hasVisualGuide: true,
    });
    const stamina = resolveStageTypography({
      level,
      subLevel: makeSubLevel({ kind: 'speed_stamina' }),
      displayMode: 'sentence_stage',
      density: normalDensity,
      hasVisualGuide: true,
    });

    expect(discovery.minFloorRem).toBeGreaterThan(pattern.minFloorRem);
    expect(discovery.maxCeilingRem).toBeGreaterThan(pattern.maxCeilingRem);
    expect(wordFoundation.minFloorRem).toBeGreaterThan(wordFluency.minFloorRem);
    expect(wordFoundation.maxCeilingRem).toBeGreaterThan(wordFluency.maxCeilingRem);
    expect(phrase.minFloorRem).toBeGreaterThan(stamina.minFloorRem);
    expect(phrase.maxCeilingRem).toBeGreaterThan(stamina.maxCeilingRem);
  });

  it('reduces wordStripPageSize to 5 for long tokens and grants comfort boost when visual guide is hidden', () => {
    const level = makeLevel({ chapterId: 'ch15_coding_essentials_web_software' });
    const subLevel = makeSubLevel({ kind: 'word_fluency', chapterId: level.chapterId });
    const longDensity = measureDrillDensity(['configuration', 'authorization', 'implementation']);
    const shortDensity = measureDrillDensity(['ask', 'sad', 'lad', 'all']);

    const longGuideOn = resolveStageTypography({
      level,
      subLevel,
      displayMode: 'word_strip',
      density: longDensity,
      hasVisualGuide: true,
    });
    const shortGuideOff = resolveStageTypography({
      level: makeLevel(),
      subLevel: makeSubLevel({ kind: 'word_fluency' }),
      displayMode: 'word_strip',
      density: shortDensity,
      hasVisualGuide: false,
    });
    const shortGuideOn = resolveStageTypography({
      level: makeLevel(),
      subLevel: makeSubLevel({ kind: 'word_fluency' }),
      displayMode: 'word_strip',
      density: shortDensity,
      hasVisualGuide: true,
    });

    expect(longGuideOn.wordStripPageSize).toBe(5);
    expect(shortGuideOn.wordStripPageSize).toBe(6);
    expect(shortGuideOff.maxCeilingRem).toBeGreaterThan(shortGuideOn.maxCeilingRem);
    expect(longGuideOn.cacheKey).not.toBe(shortGuideOn.cacheKey);
  });

  it('elevates cardless sentence_stage tiers to >= 1.5rem comfortable floor while staying within safe 100dvh ceiling', () => {
    const level = makeLevel({ chapterId: 'ch04_full_alpha_fluency' });
    const normalDensity = measureDrillDensity(['the', 'quick', 'brown', 'fox', 'jumps', 'over']);
    const cardlessKinds: LearningSubLevelDef['kind'][] = [
      'phrase_rhythm',
      'sentence_precision',
      'speed_stamina',
      'mastery_check',
    ];

    for (const kind of cardlessKinds) {
      const spec = resolveStageTypography({
        level,
        subLevel: makeSubLevel({ kind, chapterId: level.chapterId }),
        displayMode: 'sentence_stage',
          density: normalDensity,
        hasVisualGuide: true,
      });
      expect(spec.minFloorRem).toBeGreaterThanOrEqual(LEARNING_CARDLESS_WCAG_FLOOR_REM);
      expect(spec.maxCeilingRem).toBeGreaterThanOrEqual(2.25);
      expect(spec.maxCeilingRem).toBeLessThanOrEqual(LEARNING_MAX_CEILING_REM);
    }
  });
});


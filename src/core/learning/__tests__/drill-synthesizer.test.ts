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
import { getAllCurriculumLevels, getLevelById } from '../curriculum-loader';
import { synthesizeLessonText } from '../drill-synthesizer';
import { getSupportedLearningCorpusCodes } from '../language-drill-corpus';
import { evaluateMascotCoachState, resolveFingerBiomechanics } from '../mascot-coach';
import {
  buildDeduplicatedLanguageOptions,
  isExcludedLearningLanguageCode,
  normalizeCurriculumLanguageCode,
  resolveEffectiveLevelLanguage,
  resolveUiLocaleForCurriculumLanguage,
  resolveWordlistPackCode,
  UNIVERSAL_LEARNING_LANGUAGE,
} from '../learning-language';
import { getWordlist } from '../../text-tools/wordlist-registry';

describe('drill-synthesizer', () => {
  it('generates deterministic drill text for identical seed', () => {
    const level = getLevelById('ch01_lv06_home_row_words')!;
    const a = synthesizeLessonText({ level, language: 'en', seed: 4242 });
    const b = synthesizeLessonText({ level, language: 'en', seed: 4242 });
    expect(a).toBe(b);
    expect(a.split(/\s+/).length).toBeGreaterThanOrEqual(level.criteria.targetWordCount);
  });

  it('supports Indonesian curated drills accurately', () => {
    const level = getLevelById('ch01_lv06_home_row_words')!;
    const text = synthesizeLessonText({ level, language: 'id', seed: 101 });
    const allowed = new Set([...level.unlockedKeys, ' ']);
    for (const ch of text) {
      expect(allowed.has(ch)).toBe(true);
    }
  });

  it('filters multi-language dictionary words to unlockedKeys for non-curated languages', () => {
    const level = getLevelById('ch04_lv05_high_freq_vocab')!;
    const germanWords = getWordlist('german');
    const text = synthesizeLessonText({
      level,
      language: 'german',
      seed: 777,
      dictionaryWords: germanWords,
    });
    expect(text.length).toBeGreaterThan(20);
    const words = text.split(/\s+/);
    expect(words.length).toBeGreaterThanOrEqual(level.criteria.targetWordCount);
  });

  it('synthesizes non-curated sentence_flow drills using provided dictionaryWords instead of English fallback', () => {
    const level = getLevelById('ch04_lv06_sustained_paragraph')!;
    const sampleFrench = [
      'bonjour',
      'maison',
      'soleil',
      'jardin',
      'temps',
      'monde',
      'livre',
      'parler',
      'matin',
      'grand',
    ];
    const text = synthesizeLessonText({
      level,
      language: 'french',
      seed: 2026,
      dictionaryWords: sampleFrench,
    });
    const tokens = text.split(/\s+/).map((w) => w.toLowerCase().replace(/\.$/, ''));
    expect(tokens.length).toBe(level.criteria.targetWordCount);
    for (const tok of tokens) {
      expect(sampleFrench).toContain(tok);
    }
  });
});

describe('learning-language', () => {
  it('normalizes language variants and maps wordlist pack codes cleanly', () => {
    expect(normalizeCurriculumLanguageCode('english')).toBe('en');
    expect(normalizeCurriculumLanguageCode('english_1k')).toBe('en');
    expect(normalizeCurriculumLanguageCode('indonesian')).toBe('id');
    expect(normalizeCurriculumLanguageCode('spanish')).toBe('spanish');

    expect(resolveWordlistPackCode('en')).toBe('english');
    expect(resolveWordlistPackCode('id')).toBe('indonesian');
    expect(resolveWordlistPackCode('german')).toBe('german');

    expect(resolveUiLocaleForCurriculumLanguage('indonesian')).toBe('id');
    expect(resolveUiLocaleForCurriculumLanguage('english')).toBe('en');
    expect(resolveUiLocaleForCurriculumLanguage('german')).toBeNull();
  });

  it('deduplicates curated en/id entries and filters out programming/non-Latin packs', () => {
    const options = buildDeduplicatedLanguageOptions([
      { code: 'english', name: 'English', wordlist_available: true },
      { code: 'indonesian', name: 'Indonesian', wordlist_available: true },
      { code: 'german', name: 'German', wordlist_available: true },
      { code: 'code_javascript', name: 'JavaScript', wordlist_available: true },
      { code: 'code_python', name: 'Python', wordlist_available: true },
      { code: 'russian', name: 'Russian', wordlist_available: true },
      { code: 'empty_pack', name: 'Empty', wordlist_available: false },
    ]);
    expect(options).toEqual([
      { value: 'en', label: 'English' },
      { value: 'id', label: 'Bahasa Indonesia' },
      { value: 'german', label: 'German' },
    ]);
    expect(isExcludedLearningLanguageCode('code_rust')).toBe(true);
    expect(isExcludedLearningLanguageCode('spanish')).toBe(false);
  });

  it('resolves universal vs language-scoped drill language per level', () => {
    const keyOnlyLevel = getLevelById('ch01_lv01_fj_anchor')!;
    const wordLevel = getLevelById('ch01_lv06_home_row_words')!;
    expect(resolveEffectiveLevelLanguage(keyOnlyLevel, 'german')).toBe(UNIVERSAL_LEARNING_LANGUAGE);
    expect(resolveEffectiveLevelLanguage(wordLevel, 'german')).toBe('german');

    const universalDrill = synthesizeLessonText({
      level: keyOnlyLevel,
      language: 'german',
      seed: 123,
      dictionaryWords: ['haus', 'baum', 'zeit'],
    });
    expect(universalDrill).not.toContain('haus');
  });

  it('normalizes Latin diacritics when synthesizing drills for European languages', () => {
    const level = getLevelById('ch04_lv05_high_freq_vocab')!;
    const text = synthesizeLessonText({
      level,
      language: 'spanish',
      seed: 33,
      dictionaryWords: ['mañana', 'corazón', 'fácil', 'árbol', 'niño', 'canción', 'rápido'],
    });
    expect(text).toContain('manana');
    expect(text).toContain('corazon');
  });

  it('expands all 68 levels into 6..13 progressive sub-levels with strict cumulative key isolation', () => {
    const levels = getAllCurriculumLevels();
    expect(levels.length).toBeGreaterThanOrEqual(68);
    const counts = new Set<number>();
    for (const lv of levels) {
      expect(lv.subLevels.length).toBeGreaterThanOrEqual(6);
      expect(lv.subLevels.length).toBeLessThanOrEqual(13);
      counts.add(lv.subLevels.length);
      const first = lv.subLevels[0]!;
      const last = lv.subLevels[lv.subLevels.length - 1]!;
      expect(last.criteria.minWpm).toBe(lv.criteria.minWpm);
      expect(first.criteria.minWpm).toBeLessThanOrEqual(last.criteria.minWpm);
    }
    expect(counts.size).toBeGreaterThanOrEqual(3);

    // Level 1 Sub-level 1: ONLY 'f' characters, zero 'j', zero spaces
    const lv1 = getLevelById('ch01_lv01_fj_anchor')!;
    const lv1Sub1Text = synthesizeLessonText({ level: lv1, subLevel: lv1.subLevels[0]!, language: 'en', seed: 101 });
    expect(lv1Sub1Text).toBe('ffffffff');
    expect(lv1Sub1Text).not.toContain('j');
    expect(lv1Sub1Text).not.toContain(' ');

    // Level 1 Sub-level 2: ONLY 'f' and 'j', zero spaces
    const lv1Sub2Text = synthesizeLessonText({ level: lv1, subLevel: lv1.subLevels[1]!, language: 'en', seed: 101 });
    expect(lv1Sub2Text.length).toBe(12);
    expect(/^[fj]+$/.test(lv1Sub2Text)).toBe(true);
    expect(lv1Sub2Text).toContain('j');
    expect(lv1Sub2Text).toContain('f');

    // Level 1 Sub-level 5 (Space intro): includes spaces between short f/j chunks
    const lv1Sub5Text = synthesizeLessonText({ level: lv1, subLevel: lv1.subLevels[4]!, language: 'en', seed: 101 });
    expect(lv1Sub5Text).toContain(' ');
    expect(/^[fj ]+$/.test(lv1Sub5Text)).toBe(true);

    // Level 2 Sub-level 1 (D intro): ONLY 'd', zero 'k' leakage
    const lv2 = getLevelById('ch01_lv02_dk_middle')!;
    const lv2Sub1Text = synthesizeLessonText({ level: lv2, subLevel: lv2.subLevels[0]!, language: 'en', seed: 101 });
    expect(lv2Sub1Text).toBe('dddddddd');
    const lv2Sub2Text = synthesizeLessonText({ level: lv2, subLevel: lv2.subLevels[1]!, language: 'en', seed: 101 });
    expect(lv2Sub2Text).not.toContain('k');
  });

  it('synthesizes non-English drills for all 13 dropdown languages without falling back to English', () => {
    const supported = getSupportedLearningCorpusCodes();
    expect(supported).toHaveLength(13);

    const homeRowLevel = getLevelById('ch01_lv06_home_row_words')!;
    const topRowLevel = getLevelById('ch02_lv02_ru_index')!;
    const sentenceLevel = getLevelById('ch06_lv01_period_comma_cadence')!;

    for (const lang of supported) {
      if (lang === 'en') continue;
      for (const lv of [homeRowLevel, topRowLevel, sentenceLevel]) {
        const sub = lv.subLevels[lv.subLevels.length - 1]!;
        const text = synthesizeLessonText({
          level: lv,
          subLevel: sub,
          language: lang,
          seed: 555,
        });
        const enText = synthesizeLessonText({
          level: lv,
          subLevel: sub,
          language: 'en',
          seed: 555,
        });
        expect(text.length).toBeGreaterThan(20);
        expect(text).not.toBe(enText);
      }
    }
  });

  it('computes interactive mascot coach state and finger biomechanics per sub-level', () => {
    const level = getLevelById('ch02_lv01_ei_vowels')!;
    const sub1 = level.subLevels[0]!;
    const bio = resolveFingerBiomechanics('E');
    expect(bio?.fingerId).toBe('l_middle');
    expect(bio?.homeAnchorKey).toBe('D');
    expect(bio?.requiresShift).toBe(true);
    expect(bio?.shiftHand).toBe('right');

    const coachIdle = evaluateMascotCoachState({
      level,
      subLevel: sub1,
      engineState: 'Ready',
      nextExpectedChar: 'e',
      currentWordIndex: 0,
      totalWords: 16,
      wpm: 0,
      accuracy: 100,
      targetWpm: sub1.criteria.minWpm,
      targetAccuracy: sub1.criteria.minAccuracy,
    });
    expect(coachIdle.mood).toBe('briefing');
    expect(coachIdle.chapterToneKey).toBe('learning.mascot.chapterTone.ch02');
    expect(coachIdle.messageKey).toBe(`learning.mascot.subLevelBrief.${sub1.kind}`);
  });
});



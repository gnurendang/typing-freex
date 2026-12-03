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
  getAllCurriculumLevels,
  getChapterById,
  getCurriculumChapters,
  getCurriculumManifest,
  getLevelById,
  getNextLevel,
} from '../curriculum-loader';
import {
  chapterSupportsLanguage,
  validateChapterPack,
  validateCurriculumManifest,
} from '../curriculum-schema';
import learningEn from '../../../locales/en/modes/learning.json';
import learningId from '../../../locales/id/modes/learning.json';

function hasNestedKey(obj: unknown, path: string): boolean {
  const parts = path.split('.');
  let cur: unknown = obj;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return false;
    cur = (cur as Record<string, unknown>)[part];
  }
  return typeof cur === 'string' && cur.trim().length > 0;
}

describe('curriculum-loader', () => {
  it('loads valid manifest with 16 chapters and 116 levels', () => {
    const manifest = getCurriculumManifest();
    expect(manifest).not.toBeNull();
    expect(manifest?.chapters).toHaveLength(16);

    const chapters = getCurriculumChapters();
    expect(chapters).toHaveLength(16);

    const levels = getAllCurriculumLevels();
    expect(levels).toHaveLength(116);
  });

  it('provides complete EN and ID localization keys for every chapter and level', () => {
    const chapters = getCurriculumChapters();
    for (const ch of chapters) {
      expect(hasNestedKey(learningEn, ch.titleKey), `Missing EN ${ch.titleKey}`).toBe(true);
      expect(hasNestedKey(learningId, ch.titleKey), `Missing ID ${ch.titleKey}`).toBe(true);
      expect(hasNestedKey(learningEn, ch.descriptionKey), `Missing EN ${ch.descriptionKey}`).toBe(true);
      expect(hasNestedKey(learningId, ch.descriptionKey), `Missing ID ${ch.descriptionKey}`).toBe(true);
      expect(hasNestedKey(learningEn, ch.postureTipKey), `Missing EN ${ch.postureTipKey}`).toBe(true);
      expect(hasNestedKey(learningId, ch.postureTipKey), `Missing ID ${ch.postureTipKey}`).toBe(true);

      for (const lv of ch.levels) {
        expect(hasNestedKey(learningEn, lv.titleKey), `Missing EN ${lv.titleKey}`).toBe(true);
        expect(hasNestedKey(learningId, lv.titleKey), `Missing ID ${lv.titleKey}`).toBe(true);
        expect(hasNestedKey(learningEn, lv.objectiveKey), `Missing EN ${lv.objectiveKey}`).toBe(true);
        expect(hasNestedKey(learningId, lv.objectiveKey), `Missing ID ${lv.objectiveKey}`).toBe(true);
        expect(hasNestedKey(learningEn, lv.tipKey), `Missing EN ${lv.tipKey}`).toBe(true);
        expect(hasNestedKey(learningId, lv.tipKey), `Missing ID ${lv.tipKey}`).toBe(true);
      }
    }
  });

  it('ensures chapter 1-3 curated drills only contain unlocked keys for that level', () => {
    const chapters = getCurriculumChapters().slice(0, 3);
    for (const ch of chapters) {
      for (const lv of ch.levels) {
        const allowed = new Set([...lv.unlockedKeys, ' ']);
        for (const text of [...lv.drills.en, ...lv.drills.id]) {
          for (const char of text) {
            expect(
              allowed.has(char),
              `Level ${lv.id} contains locked char '${char}' in drill`,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('resolves lookup helpers and sequential next level chain', () => {
    const ch1 = getChapterById('ch01_home_row');
    expect(ch1?.levels).toHaveLength(7);

    const first = getLevelById('ch01_lv01_fj_anchor');
    expect(first?.order).toBe(1);

    const second = getNextLevel('ch01_lv01_fj_anchor');
    expect(second?.id).toBe('ch01_lv02_dk_middle');

    const crossChapter = getNextLevel('ch01_lv07_home_row_exam');
    expect(crossChapter?.id).toBe('ch02_lv01_ei_vowels');

    const ch10ToCh11 = getNextLevel('ch10_lv06_grandmaster_final_exam');
    expect(ch10ToCh11?.id).toBe('ch11_lv01_double_letter_locks');

    const last = getNextLevel('ch16_lv08_apex_legend_final_exam');
    expect(last).toBeNull();
  });

  it('rejects null or malformed JSON structures cleanly', () => {
    expect(validateCurriculumManifest(null)).toBeNull();
    expect(validateCurriculumManifest({})).toBeNull();
    expect(validateChapterPack(null)).toBeNull();
    expect(validateChapterPack({ id: 'bad', levels: [] })).toBeNull();
  });

  it('classifies per-level and per-chapter language support accurately', () => {
    expect(getLevelById('ch01_lv01_fj_anchor')?.supportsLanguage).toBe(false);
    expect(getLevelById('ch01_lv02_dk_middle')?.supportsLanguage).toBe(false);
    expect(getLevelById('ch01_lv03_sl_ring')?.supportsLanguage).toBe(false);
    expect(getLevelById('ch01_lv06_home_row_words')?.supportsLanguage).toBe(true);
    expect(getLevelById('ch07_lv01_left_numbers_1_to_5')?.supportsLanguage).toBe(false);
    expect(getLevelById('ch07_lv06_data_entry_flow')?.supportsLanguage).toBe(true);
    expect(getLevelById('ch10_lv05_technical_cert_exam')?.supportsLanguage).toBe(false);
    expect(getLevelById('ch10_lv06_grandmaster_final_exam')?.supportsLanguage).toBe(true);

    const ch01 = getChapterById('ch01_home_row')!;
    const ch08 = getChapterById('ch08_symbols_developer_syntax')!;
    const ch15 = getChapterById('ch15_coding_essentials_web_software')!;
    expect(chapterSupportsLanguage(ch01)).toBe(true);
    expect(chapterSupportsLanguage(ch08)).toBe(false);
    expect(chapterSupportsLanguage(ch15)).toBe(false);
    for (const lv of [...ch08.levels, ...ch15.levels]) {
      expect(lv.supportsLanguage).toBe(false);
    }
  });
});


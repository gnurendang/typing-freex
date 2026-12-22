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

import { learningApi } from '@/core/ipc/client';
import type {
  LearningCertificateDto,
  LearningKeyMasteryDto,
  LearningProgressDto,
} from '@/core/ipc/contracts';
import {
  isExcludedLearningLanguageCode,
  normalizeCurriculumLanguageCode,
  resolveUiLocaleForCurriculumLanguage,
  UNIVERSAL_LEARNING_LANGUAGE,
} from '@/core/learning/learning-language';
import {
  buildLearningProgressIndex,
  computeLanguageChapterSnapshot,
  computeLanguageLevelSnapshot,
  evaluateChapterCertificateEligibility,
  getRecommendedNextLevelId,
  getRecommendedNextSubLevelId,
  listCompletedLanguagesForLevel,
  resolveEffectiveCertificateMap,
  resolveEffectiveProgressMap,
  resolveEffectiveSubLevelProgressMap,
  resolveLevelUnlockMap,
  resolveSubLevelUnlockMap,
  selectWeakestKeys,
  summarizeChapterProgress,
  summarizeLevelSubLevels,
  type ChapterCertificateEvaluation,
  type ChapterProgressSummary,
  type LanguageChapterProgressSnapshot,
  type LanguageLevelProgressSnapshot,
  type LearningProgressIndex,
  type LessonEvaluationResult,
  type LevelSubLevelSummary,
} from '@/core/learning/learning-evaluator';
import { resolveEffectiveSubLevelStorageLanguage } from '@/core/learning/language-scope-policy';
import {
  chapterSupportsLanguage,
  type CertificateTier,
  type LearningChapterDef,
  type LearningLevelDef,
} from '@/core/learning/curriculum-schema';
import type { LearningSubLevelDef } from '@/core/learning/sublevel-blueprint';
import { i18n } from '#lib/shared/stores/i18n.svelte.js';
import {
  loadLearningSettings,
  setLearningSettingsProfileScope,
} from './learning-settings.store.svelte.js';

const STORAGE_LANG_KEY = 'typing_freex.learning.language';
const STORAGE_FREE_EXPLORE_KEY = 'typing_freex.learning.free_explore';
const STORAGE_CHAPTER_LANGS_KEY = 'typing_freex.learning.chapter_langs';
const STORAGE_LEVEL_LANGS_KEY = 'typing_freex.learning.level_langs';

let activeProfileUuid = $state<string | null>(null);
let curriculumLanguage = $state<string>('en');
let freeExploreEnabled = $state<boolean>(false);
let isLoading = $state<boolean>(false);
let loadedProfileUuid = $state<string | null>(null);

let chapterLanguages = $state.raw<Record<string, string>>({});
let levelLanguages = $state.raw<Record<string, string>>({});

let allProgressList = $state.raw<LearningProgressDto[]>([]);
let keyMasteryList = $state.raw<LearningKeyMasteryDto[]>([]);
let allCertificates = $state.raw<LearningCertificateDto[]>([]);
let chapters = $state.raw<readonly LearningChapterDef[]>([]);
let allLevels = $state.raw<readonly LearningLevelDef[]>([]);
let allSubLevels = $state.raw<readonly LearningSubLevelDef[]>([]);

async function ensureCurriculumLoaded(): Promise<void> {
  if (chapters.length > 0 && allLevels.length > 0 && allSubLevels.length > 0) return;
  const loader = await import('@/core/learning/curriculum-loader');
  chapters = loader.getCurriculumChapters();
  allLevels = loader.getAllCurriculumLevels();
  allSubLevels = loader.getAllCurriculumSubLevels();
}

function readScopedStorage(baseKey: string): string | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    if (activeProfileUuid) {
      const scoped = window.localStorage.getItem(`${baseKey}_${activeProfileUuid}`);
      if (scoped !== null) return scoped;
    }
    return window.localStorage.getItem(baseKey);
  } catch {
    return null;
  }
}

function writeScopedStorage(baseKey: string, value: string): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    if (activeProfileUuid) {
      window.localStorage.setItem(`${baseKey}_${activeProfileUuid}`, value);
    } else {
      window.localStorage.setItem(baseKey, value);
    }
  } catch {
    // Ignore storage quota errors
  }
}

function readScopedLanguageRecord(baseKey: string): Record<string, string> {
  const raw = readScopedStorage(baseKey);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const sanitized: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (typeof v !== 'string' || !v.trim()) continue;
      if (isExcludedLearningLanguageCode(v)) continue;
      sanitized[k] = normalizeCurriculumLanguageCode(v);
    }
    return sanitized;
  } catch {
    return {};
  }
}

function writeScopedLanguageRecord(baseKey: string, record: Record<string, string>): void {
  writeScopedStorage(baseKey, JSON.stringify(record));
}

function applyCurriculumUiLocale(langCode: string): void {
  const uiLocale = resolveUiLocaleForCurriculumLanguage(langCode);
  if (uiLocale && i18n.locale !== uiLocale) {
    i18n.setLocale(uiLocale);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = uiLocale;
    }
  }
}

export function setLearningProfileScope(uuid: string | null): void {
  setLearningSettingsProfileScope(uuid);
  if (activeProfileUuid !== uuid) {
    activeProfileUuid = uuid;
    loadedProfileUuid = null;
    allProgressList = [];
    keyMasteryList = [];
    allCertificates = [];

    const savedLang = readScopedStorage(STORAGE_LANG_KEY);
    const rawResolved =
      savedLang && savedLang.trim().length > 0 && !isExcludedLearningLanguageCode(savedLang)
        ? normalizeCurriculumLanguageCode(savedLang)
        : normalizeCurriculumLanguageCode(i18n.locale);
    curriculumLanguage = rawResolved;
    applyCurriculumUiLocale(rawResolved);

    const savedExplore = readScopedStorage(STORAGE_FREE_EXPLORE_KEY);
    freeExploreEnabled = savedExplore === 'true';

    chapterLanguages = readScopedLanguageRecord(STORAGE_CHAPTER_LANGS_KEY);
    levelLanguages = readScopedLanguageRecord(STORAGE_LEVEL_LANGS_KEY);
  }
}

export async function loadLearningState(force = false): Promise<void> {
  if (!force && loadedProfileUuid !== null && loadedProfileUuid === activeProfileUuid) {
    return;
  }

  isLoading = true;
  try {
    const [, prog, mastery, certs] = await Promise.all([
      ensureCurriculumLoaded(),
      learningApi.listProgress(),
      learningApi.listKeyMastery(curriculumLanguage),
      learningApi.listCertificates(),
      loadLearningSettings(force),
    ]);
    allProgressList = prog;
    keyMasteryList = mastery;
    allCertificates = certs;
    loadedProfileUuid = activeProfileUuid ?? '__default__';
  } finally {
    isLoading = false;
  }
}

export async function syncLearningProfileScope(
  uuid: string | null,
  reload = false,
): Promise<void> {
  setLearningProfileScope(uuid);
  if (reload) {
    await loadLearningState(true);
  }
}

export async function setCurriculumLanguage(lang: string): Promise<void> {
  if (isExcludedLearningLanguageCode(lang)) return;
  const normalized = normalizeCurriculumLanguageCode(lang);
  if (!normalized || isExcludedLearningLanguageCode(normalized)) return;
  applyCurriculumUiLocale(normalized);
  if (normalized === curriculumLanguage) return;
  curriculumLanguage = normalized;
  writeScopedStorage(STORAGE_LANG_KEY, normalized);
  keyMasteryList = await learningApi.listKeyMastery(normalized).catch(() => []);
}

export function getEffectiveChapterLanguage(chapterId: string): string {
  const ch = chapters.find((c) => c.id === chapterId);
  if (ch && !chapterSupportsLanguage(ch)) {
    return UNIVERSAL_LEARNING_LANGUAGE;
  }
  return chapterLanguages[chapterId] ?? curriculumLanguage;
}

export function getEffectiveLevelLanguage(level: LearningLevelDef): string {
  if (!level.supportsLanguage) {
    return UNIVERSAL_LEARNING_LANGUAGE;
  }
  return (
    levelLanguages[level.id] ??
    chapterLanguages[level.chapterId] ??
    curriculumLanguage
  );
}

export function getEffectiveSubLevelLanguage(
  level: LearningLevelDef,
  subLevel?: LearningSubLevelDef | null,
): string {
  return resolveEffectiveSubLevelStorageLanguage(
    level,
    subLevel,
    getEffectiveLevelLanguage(level),
  );
}

export function setChapterLanguage(chapterId: string, lang: string): void {
  if (isExcludedLearningLanguageCode(lang)) return;
  const normalized = normalizeCurriculumLanguageCode(lang);
  if (!normalized || isExcludedLearningLanguageCode(normalized)) return;

  const ch = chapters.find((c) => c.id === chapterId);
  if (ch && !chapterSupportsLanguage(ch)) return;

  const nextChapters = { ...chapterLanguages, [chapterId]: normalized };
  chapterLanguages = nextChapters;
  writeScopedLanguageRecord(STORAGE_CHAPTER_LANGS_KEY, nextChapters);

  if (ch) {
    const nextLevels = { ...levelLanguages };
    let changedLevels = false;
    for (const lv of ch.levels) {
      if (lv.id in nextLevels) {
        delete nextLevels[lv.id];
        changedLevels = true;
      }
    }
    if (changedLevels) {
      levelLanguages = nextLevels;
      writeScopedLanguageRecord(STORAGE_LEVEL_LANGS_KEY, nextLevels);
    }
  }
}

export function setLevelLanguage(levelId: string, lang: string): void {
  if (isExcludedLearningLanguageCode(lang)) return;
  const normalized = normalizeCurriculumLanguageCode(lang);
  if (!normalized || isExcludedLearningLanguageCode(normalized)) return;

  const lv = allLevels.find((item) => item.id === levelId);
  if (lv && !lv.supportsLanguage) return;

  const nextLevels = { ...levelLanguages, [levelId]: normalized };
  levelLanguages = nextLevels;
  writeScopedLanguageRecord(STORAGE_LEVEL_LANGS_KEY, nextLevels);
}

export function setFreeExploreEnabled(enabled: boolean): void {
  freeExploreEnabled = enabled;
  writeScopedStorage(STORAGE_FREE_EXPLORE_KEY, enabled ? 'true' : 'false');
}

export async function recordLessonCompletion(
  level: LearningLevelDef,
  evaluation: LessonEvaluationResult,
  subLevel?: LearningSubLevelDef | null,
): Promise<LearningCertificateDto | null> {
  const levelLang = getEffectiveLevelLanguage(level);
  const recordLang = resolveEffectiveSubLevelStorageLanguage(level, subLevel, levelLang);
  const recordId = subLevel ? subLevel.id : level.id;

  const savedProgress = await learningApi.saveProgress({
    language: recordLang,
    chapter_id: level.chapterId,
    level_id: recordId,
    stars: evaluation.stars,
    wpm: evaluation.wpm,
    accuracy: evaluation.accuracy,
    consistency: evaluation.consistency,
    duration_seconds: evaluation.durationSeconds,
    passed: evaluation.passed,
  });

  let nextProg = allProgressList.filter(
    (p) => !(p.language === savedProgress.language && p.level_id === savedProgress.level_id),
  );
  nextProg.push(savedProgress);

  let nextIndex = buildLearningProgressIndex(nextProg);

  // When recording a sub-level, roll up parent level progress across both universal
  // mechanical stages and language-scoped stages so level unlocks stay 100% accurate.
  if (subLevel) {
    const levelSnap = computeLanguageLevelSnapshot(level, levelLang, nextIndex);
    if (levelSnap.isCompleted) {
      const savedParent = await learningApi.saveProgress({
        language: levelLang,
        chapter_id: level.chapterId,
        level_id: level.id,
        stars: levelSnap.rollupStars,
        wpm: levelSnap.bestWpm > 0 ? levelSnap.bestWpm : evaluation.wpm,
        accuracy: levelSnap.bestAccuracy > 0 ? levelSnap.bestAccuracy : evaluation.accuracy,
        consistency: levelSnap.bestConsistency ?? evaluation.consistency,
        duration_seconds: 0,
        passed: true,
      });
      nextProg = nextProg.filter(
        (p) => !(p.language === savedParent.language && p.level_id === savedParent.level_id),
      );
      nextProg.push(savedParent);
      nextIndex = buildLearningProgressIndex(nextProg);
    }
  }

  allProgressList = nextProg;

  if (evaluation.keyMasteryUpdates.length > 0) {
    await learningApi.saveKeyMastery(curriculumLanguage, [...evaluation.keyMasteryUpdates]);
    keyMasteryList = await learningApi.listKeyMastery(curriculumLanguage);
  }

  // Evaluate full chapter-wide 3-tier certificate eligibility & auto-upgrade
  // (Silver: 100% stages >= 1★, Gold: >= 50% chapter stars, Distinction: 100% 3★ everywhere).
  let issuedCert: LearningCertificateDto | null = null;
  if (evaluation.passed) {
    const chapter = chapters.find((ch) => ch.id === level.chapterId);
    if (chapter) {
      const certLang = chapterSupportsLanguage(chapter)
        ? (level.supportsLanguage ? levelLang : getEffectiveChapterLanguage(chapter.id))
        : UNIVERSAL_LEARNING_LANGUAGE;
      const certEval = evaluateChapterCertificateEligibility(chapter, certLang, nextIndex);

      if (certEval.eligible && certEval.tier) {
        const targetTier = certEval.tier as CertificateTier;
        const sameTierCert = allCertificates.find(
          (c) =>
            c.language === certLang &&
            c.chapter_id === chapter.id &&
            c.tier === targetTier,
        );
        const incomingWpm = certEval.avgWpm > 0 ? certEval.avgWpm : evaluation.wpm;
        const incomingAcc = certEval.avgAccuracy > 0 ? certEval.avgAccuracy : evaluation.accuracy;
        const incomingCons = certEval.avgConsistency ?? evaluation.consistency;
        const incomingStars = certEval.earnedStars;
        const incomingMaxStars = certEval.maxStars;
        const shouldSave =
          !sameTierCert ||
          incomingWpm > sameTierCert.wpm ||
          incomingStars > (sameTierCert.earned_stars ?? -1);

        if (shouldSave) {
          const savedCert = await learningApi.saveCertificate({
            language: certLang,
            chapter_id: chapter.id,
            tier: targetTier,
            wpm: incomingWpm,
            accuracy: incomingAcc,
            consistency: incomingCons,
            earned_stars: incomingStars,
            max_stars: incomingMaxStars,
          });
          // Non-destructive merge per (language, chapter_id, tier) preserving Tier I/II history.
          const nextCerts = allCertificates.filter(
            (c) =>
              !(
                c.language === savedCert.language &&
                c.chapter_id === savedCert.chapter_id &&
                c.tier === savedCert.tier
              ),
          );
          nextCerts.push(savedCert);
          allCertificates = nextCerts;

          if (!sameTierCert) {
            issuedCert = savedCert;
          }
        }
      }
    }
  }

  return issuedCert;
}

export async function resetCurrentLanguageProgress(): Promise<void> {
  await learningApi.resetProgress(curriculumLanguage);
  allProgressList = allProgressList.filter((p) => p.language !== curriculumLanguage);
  allCertificates = allCertificates.filter((c) => c.language !== curriculumLanguage);
  keyMasteryList = [];
}

const progressIndex = $derived.by<LearningProgressIndex>(() =>
  buildLearningProgressIndex(allProgressList),
);

const progressByLevelId = $derived.by<Record<string, LearningProgressDto>>(() =>
  resolveEffectiveProgressMap(chapters, allProgressList, getEffectiveLevelLanguage),
);

const subLevelProgressById = $derived.by<Record<string, LearningProgressDto>>(() =>
  resolveEffectiveSubLevelProgressMap(chapters, allProgressList, getEffectiveLevelLanguage),
);

const keyMasteryByChar = $derived.by<Record<string, LearningKeyMasteryDto>>(() => {
  const map: Record<string, LearningKeyMasteryDto> = {};
  for (const item of keyMasteryList) {
    map[item.key_char] = item;
  }
  return map;
});

const certificateByChapterId = $derived.by<Record<string, LearningCertificateDto>>(() =>
  resolveEffectiveCertificateMap(chapters, allCertificates, getEffectiveChapterLanguage),
);

const certifiedChapterCount = $derived.by<number>(() => {
  const seen: Record<string, true> = {};
  let count = 0;
  for (const cert of allCertificates) {
    const key = `${cert.language}::${cert.chapter_id}`;
    if (!seen[key]) {
      seen[key] = true;
      count++;
    }
  }
  return count;
});

const levelUnlockMap = $derived.by<Record<string, boolean>>(() =>
  resolveLevelUnlockMap(
    chapters,
    progressByLevelId,
    freeExploreEnabled,
    subLevelProgressById,
    progressIndex,
  ),
);

const subLevelUnlockMap = $derived.by<Record<string, boolean>>(() =>
  resolveSubLevelUnlockMap(chapters, subLevelProgressById, levelUnlockMap, freeExploreEnabled),
);

const levelSubLevelSummaries = $derived.by<Record<string, LevelSubLevelSummary>>(() =>
  summarizeLevelSubLevels(
    chapters,
    subLevelProgressById,
    levelUnlockMap,
    freeExploreEnabled,
    subLevelUnlockMap,
  ),
);

const chapterSummaries = $derived.by<ChapterProgressSummary[]>(() =>
  summarizeChapterProgress(
    chapters,
    progressByLevelId,
    certificateByChapterId,
    freeExploreEnabled,
    subLevelProgressById,
    levelUnlockMap,
  ),
);

const weakestKeys = $derived.by<string[]>(() => selectWeakestKeys(keyMasteryList, 5));

const recommendedNextLevelId = $derived.by<string | null>(() =>
  getRecommendedNextLevelId(
    chapters,
    progressByLevelId,
    freeExploreEnabled,
    subLevelProgressById,
    levelUnlockMap,
  ),
);

export function getLevelLanguageProgress(
  level: LearningLevelDef,
  language: string,
): LanguageLevelProgressSnapshot {
  return computeLanguageLevelSnapshot(level, language, progressIndex);
}

export function getChapterLanguageProgress(
  chapter: LearningChapterDef,
  language: string,
): LanguageChapterProgressSnapshot {
  return computeLanguageChapterSnapshot(chapter, language, progressIndex);
}

export function getCompletedLanguagesForLevel(
  level: LearningLevelDef,
): readonly string[] {
  return listCompletedLanguagesForLevel(level, progressIndex);
}

export function getChapterCertificateEvaluation(
  chapter: LearningChapterDef,
  language?: string,
): ChapterCertificateEvaluation {
  const effectiveLang = language ?? getEffectiveChapterLanguage(chapter.id);
  return evaluateChapterCertificateEligibility(chapter, effectiveLang, progressIndex);
}

const recommendedNextSubLevelId = $derived.by<string | null>(() =>
  getRecommendedNextSubLevelId(chapters, subLevelProgressById, subLevelUnlockMap),
);

const courseStats = $derived.by(() => {
  const totalLevels = allLevels.length;
  const totalSubLevels = allSubLevels.length;
  const maxStars = totalSubLevels > 0 ? totalSubLevels * 3 : totalLevels * 3;
  let completedLevels = 0;
  let completedSubLevels = 0;
  let earnedStars = 0;
  let totalTimeSeconds = 0;

  for (const lv of allLevels) {
    const summary = levelSubLevelSummaries[lv.id];
    const p = progressByLevelId[lv.id];
    if (summary ? summary.isCompleted : Boolean(p && p.stars >= 1)) {
      completedLevels++;
    }
    for (const sub of lv.subLevels) {
      const sp = subLevelProgressById[sub.id];
      if (sp) {
        totalTimeSeconds += sp.total_time_seconds;
        if (sp.stars >= 1) {
          completedSubLevels++;
          earnedStars += sp.stars;
        }
      }
    }
  }

  const denominator = totalSubLevels > 0 ? totalSubLevels : totalLevels;
  const numerator = totalSubLevels > 0 ? completedSubLevels : completedLevels;

  return {
    totalLevels,
    completedLevels,
    totalSubLevels,
    completedSubLevels,
    earnedStars,
    maxStars,
    completionPct: denominator > 0 ? Math.round((numerator / denominator) * 100) : 0,
    totalTimeSeconds,
  };
});

export function useLearningStore() {
  return {
    get curriculumLanguage() {
      return curriculumLanguage;
    },
    get chapterLanguages() {
      return chapterLanguages;
    },
    get levelLanguages() {
      return levelLanguages;
    },
    get freeExploreEnabled() {
      return freeExploreEnabled;
    },
    get isLoading() {
      return isLoading;
    },
    get chapters() {
      return chapters;
    },
    get allLevels() {
      return allLevels;
    },
    get allSubLevels() {
      return allSubLevels;
    },
    get progressByLevelId() {
      return progressByLevelId;
    },
    get subLevelProgressById() {
      return subLevelProgressById;
    },
    get keyMasteryList() {
      return keyMasteryList;
    },
    get keyMasteryByChar() {
      return keyMasteryByChar;
    },
    get certificates() {
      return allCertificates;
    },
    get certificateByChapterId() {
      return certificateByChapterId;
    },
    get certifiedChapterCount() {
      return certifiedChapterCount;
    },
    get levelUnlockMap() {
      return levelUnlockMap;
    },
    get subLevelUnlockMap() {
      return subLevelUnlockMap;
    },
    get levelSubLevelSummaries() {
      return levelSubLevelSummaries;
    },
    get chapterSummaries() {
      return chapterSummaries;
    },
    get weakestKeys() {
      return weakestKeys;
    },
    get recommendedNextLevelId() {
      return recommendedNextLevelId;
    },
    get recommendedNextSubLevelId() {
      return recommendedNextSubLevelId;
    },
    get progressIndex() {
      return progressIndex;
    },
    get courseStats() {
      return courseStats;
    },
    getLevelLanguageProgress,
    getChapterLanguageProgress,
    getCompletedLanguagesForLevel,
    getChapterCertificateEvaluation,
    loadLearningState,
    setCurriculumLanguage,
    getEffectiveChapterLanguage,
    getEffectiveLevelLanguage,
    getEffectiveSubLevelLanguage,
    setChapterLanguage,
    setLevelLanguage,
    setFreeExploreEnabled,
    recordLessonCompletion,
    resetCurrentLanguageProgress,
  };
}

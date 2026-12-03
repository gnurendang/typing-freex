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
 * Stage 3 — Pure Mission Eligibility, Content Classification & Normalization
 * Single Source of Truth shared between evaluator runtime and UI card presenter.
 * Pure TypeScript — zero Svelte, DOM, or store dependencies.
 */

import type {
  AchievementDefinition,
  DifficultyScope,
  DifficultyScopeKind,
  EvaluationContext,
} from './achievement-types';

export const ALL_DIFFICULTIES: readonly DifficultyScope[] = [
  'normal',
  'expert',
  'master',
] as const;

export const STANDARD_COMPETITIVE_MODES: readonly string[] = [
  'time',
  'words',
  'quote',
  'tech',
] as const;

/**
 * Canonical INFRA / DevOps / CLI / Database packs present in `content-packs/tech/_list.json`.
 */
const TECH_INFRA_CODES = new Set<string>([
  'tech',
  'infra',
  'devops',
  'docker',
  'podman',
  'nginx',
  'gnu_linux',
  'linux',
  'cli',
  'git',
  'bash',
  'powershell',
  'kubernetes',
  'k8s',
  'sql_mariadb',
  'mariadb',
  'mysql',
  'sql_sqlite',
  'sqlite',
  'sql_postgresql',
  'postgres',
  'postgresql',
  'json_yaml',
  'neovim_vim',
]);

/**
 * Canonical alias map for natural languages across `wordlists/_list.json` and `quotes/_list.json`.
 */
const NATURAL_LANG_ALIASES: Record<string, string> = {
  en: 'english',
  eng: 'english',
  english: 'english',
  id: 'indonesian',
  ind: 'indonesian',
  indonesian: 'indonesian',
  es: 'spanish',
  espanol: 'spanish',
  spanish: 'spanish',
  fr: 'french',
  francais: 'french',
  french: 'french',
  de: 'german',
  deutsch: 'german',
  german: 'german',
  it: 'italian',
  italiano: 'italian',
  italian: 'italian',
  pt: 'portuguese',
  portugues: 'portuguese',
  portuguese: 'portuguese',
  nl: 'dutch',
  nederlands: 'dutch',
  dutch: 'dutch',
  ru: 'russian',
  russkiy: 'russian',
  russian: 'russian',
  ja: 'japanese_romaji',
  japanese: 'japanese_romaji',
  japanese_romaji: 'japanese_romaji',
  nihongo: 'japanese_romaji',
  pl: 'polish',
  polski: 'polish',
  polish: 'polish',
  tr: 'turkish',
  turkce: 'turkish',
  turkish: 'turkish',
  vi: 'vietnamese',
  vietnamese: 'vietnamese',
  af: 'afrikaans',
  afrikaans: 'afrikaans',
  la: 'latin',
  latina: 'latin',
  latin: 'latin',
  zh: 'chinese_pinyin',
  chinese: 'chinese_pinyin',
  chinese_pinyin: 'chinese_pinyin',
  pinyin: 'chinese_pinyin',
  ko: 'korean_romaja',
  korean: 'korean_romaja',
  korean_romaja: 'korean_romaja',
};

/**
 * Resolves the explicit list of difficulties eligible for a mission.
 */
export function getMissionEligibleDifficulties(
  def: Pick<AchievementDefinition, 'eligibleDifficulties'>,
): DifficultyScope[] {
  if (def.eligibleDifficulties && def.eligibleDifficulties.length > 0) {
    return [...def.eligibleDifficulties];
  }
  return [...ALL_DIFFICULTIES];
}

/**
 * Classifies a mission's difficulty scope for clear badges and filtering.
 */
export function getDifficultyScopeKind(
  difficulties: readonly DifficultyScope[],
): DifficultyScopeKind {
  const hasNormal = difficulties.includes('normal');
  const hasExpert = difficulties.includes('expert');
  const hasMaster = difficulties.includes('master');

  if (hasNormal && hasExpert && hasMaster) return 'all';
  if (hasNormal && !hasExpert && !hasMaster) return 'normal_only';
  if (!hasNormal && hasExpert && !hasMaster) return 'expert_only';
  if (!hasNormal && !hasExpert && hasMaster) return 'master_only';
  if (!hasNormal && hasExpert && hasMaster) return 'hardcore';
  return 'all';
}

/**
 * Checks whether a mission matches a UI difficulty filter selection.
 */
export function matchesDifficultyFilter(
  def: Pick<AchievementDefinition, 'eligibleDifficulties'>,
  filter: 'all' | 'normal' | 'expert' | 'master' | 'hardcore',
): boolean {
  if (filter === 'all') return true;
  const diffs = getMissionEligibleDifficulties(def);
  const scope = getDifficultyScopeKind(diffs);
  if (filter === 'hardcore') {
    return scope === 'expert_only' || scope === 'master_only' || scope === 'hardcore';
  }
  if (filter === 'normal') {
    return diffs.includes('normal');
  }
  if (filter === 'expert') {
    return diffs.includes('expert');
  }
  if (filter === 'master') {
    return diffs.includes('master');
  }
  return true;
}

/**
 * Centralized Single Gate enforcing mode, difficulty, duration, word count, and modifier constraints.
 */
export function isContextEligibleForMission(
  def: AchievementDefinition,
  ctx: EvaluationContext,
  effectiveWordCount: number,
): boolean {
  const difficulty: DifficultyScope = ctx.difficulty ?? 'normal';

  if (def.eligibleModes && !def.eligibleModes.includes(ctx.mode)) {
    return false;
  }
  if (def.eligibleDifficulties && !def.eligibleDifficulties.includes(difficulty)) {
    return false;
  }
  if (def.minDuration && ctx.durationSeconds < def.minDuration) {
    return false;
  }
  if (def.minWordCount && effectiveWordCount < def.minWordCount) {
    return false;
  }
  if (def.constraints?.requirePunctuation && !ctx.punctuation) {
    return false;
  }
  if (def.constraints?.requireNumbers && !ctx.numbers) {
    return false;
  }
  return true;
}

/**
 * Normalizes a language identifier into a canonical natural language key.
 * Returns null for non-natural packs (`code_*`), `custom`, `none`, or non-natural modes (`tech`, `zen`, `custom`).
 */
export function normalizeNaturalLanguageCode(language: string, mode: string): string | null {
  if (mode === 'custom' || mode === 'tech' || mode === 'zen') {
    return null;
  }
  const raw = language.trim().toLowerCase();
  if (!raw || raw === 'custom' || raw === 'none') {
    return null;
  }
  if (raw.startsWith('code_')) {
    return null;
  }
  // Strip vocabulary tier suffixes (_1k, _5k, _10k, _200) so english + english_1k count once
  const stripped = raw.replace(/_(200|1k|5k|10k|1000|5000)$/i, '');
  return NATURAL_LANG_ALIASES[stripped] ?? NATURAL_LANG_ALIASES[raw] ?? stripped;
}

/**
 * Classifies a Tech mode session into INFRA (DevOps/CLI/DB/Sysadmin) vs CODE (Languages/Algorithms).
 * Supports both real runtime (`ctx.language`) and legacy unit tests (`ctx.modeVariant`).
 */
export function classifyTechPackDomain(
  language: string,
  modeVariant: string,
): 'infra' | 'code' {
  const lang = language.trim().toLowerCase();
  const variant = modeVariant.trim().toLowerCase();

  // Explicit variant markers (unit tests & custom tags)
  if (variant.includes('infra')) return 'infra';
  if (variant.includes('code') && !variant.includes('infra')) return 'code';

  // Exact match against canonical INFRA codes
  if (TECH_INFRA_CODES.has(lang)) return 'infra';

  // Substring match for legacy variant formats like "docker-infra", "k8s-short", "linux"
  for (const token of ['docker', 'podman', 'nginx', 'git', 'k8s', 'kubernetes', 'linux', 'bash', 'sql_']) {
    if (variant.includes(token) || lang === token) {
      return 'infra';
    }
  }

  return 'code';
}

/**
 * Classifies a Words mode session's vocabulary tier across real on-disk wordlists
 * (Common base 200, Extended 1k, and Code lexicon) plus legacy 5k test inputs.
 */
export function classifyWordsVocabularyTier(
  language: string,
  modeVariant: string,
): { isCommon: boolean; is1k: boolean; isAdvanced: boolean } {
  const lang = language.trim().toLowerCase();
  const variant = modeVariant.trim().toLowerCase();

  const is1k =
    variant.includes('1000') ||
    variant.includes('1k') ||
    lang.endsWith('_1k') ||
    lang.endsWith('_1000');

  const isAdvanced =
    variant.includes('5000') ||
    variant.includes('5k') ||
    lang.endsWith('_5k') ||
    lang.endsWith('_5000') ||
    lang.startsWith('code_');

  const isCommon =
    variant.includes('200') ||
    variant.includes('common') ||
    (!is1k && !isAdvanced && lang.length > 0 && lang !== 'custom' && lang !== 'none');

  return { isCommon, is1k, isAdvanced };
}

/**
 * Helper to detect zero-mistake execution in Master or strict accuracy checks.
 */
export function hasZeroSessionMistakes(ctx: EvaluationContext): boolean {
  const noIncorrect = ctx.incorrectChars === undefined || ctx.incorrectChars === 0;
  const noExtra = ctx.extraChars === undefined || ctx.extraChars === 0;
  return ctx.accuracy === 100 && noIncorrect && noExtra;
}

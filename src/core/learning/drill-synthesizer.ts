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
 * Pure headless Multi-Language & Sub-Level Drill Synthesizer.
 * Generates deterministic, progressively challenging drills across all 13 Latin-script
 * natural languages and universal mechanical levels without English fallback leaks.
 */

import { Mulberry32 } from '../typing-engine/prng';
import type { LearningLevelDef } from './curriculum-schema';
import type { LearningSubLevelDef, SubLevelKind } from './sublevel-blueprint';
import { getCuratedLanguageCorpus, type LanguagePedagogicalCorpus } from './language-drill-corpus';
import {
  normalizeCurriculumLanguageCode,
  UNIVERSAL_LEARNING_LANGUAGE,
} from './learning-language';

export interface SynthesizeDrillOptions {
  readonly level: LearningLevelDef;
  readonly subLevel?: LearningSubLevelDef | null;
  readonly language: string;
  readonly seed?: number;
  readonly weakKeys?: readonly string[];
  readonly dictionaryWords?: readonly string[];
}

function buildAllowedCharSet(unlockedKeys: readonly string[]): Set<string> {
  const allowed = new Set<string>();
  for (const key of unlockedKeys) {
    allowed.add(key);
    allowed.add(key.toLowerCase());
  }
  return allowed;
}

function stripLatinDiacritics(word: string): string {
  // Strip combining diacritical marks so multi-language Latin packs map cleanly onto US QWERTY drills
  return word.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function isWordAllowed(word: string, allowedChars: ReadonlySet<string>): boolean {
  if (word.length === 0) return false;
  for (let i = 0; i < word.length; i++) {
    if (!allowedChars.has(word[i]!)) {
      return false;
    }
  }
  return true;
}

function resolveAllowedWordForm(word: string, allowedChars: ReadonlySet<string>): string | null {
  if (isWordAllowed(word, allowedChars)) return word;
  const ascii = stripLatinDiacritics(word);
  if (ascii.length >= 2 && isWordAllowed(ascii, allowedChars)) {
    return ascii;
  }
  return null;
}

function containsAnyKey(word: string, keys: readonly string[]): boolean {
  for (const k of keys) {
    const lower = k.toLowerCase();
    if (word.includes(k) || word.includes(lower)) {
      return true;
    }
  }
  return false;
}

function fitTokenStreamToTargetCount(
  tokens: readonly string[],
  targetWordCount: number,
  rng: Mulberry32,
  preserveSequentialOrder: boolean,
): string {
  if (tokens.length === 0) return '';
  const target = Math.max(8, targetWordCount);

  if (preserveSequentialOrder) {
    const out: string[] = [];
    while (out.length < target) {
      for (const tok of tokens) {
        out.push(tok);
        if (out.length >= target && /[.!?]$/.test(tok)) {
          break;
        }
      }
      if (out.length >= target) break;
    }
    return out.slice(0, Math.max(target, tokens.length)).join(' ');
  }

  const out: string[] = [];
  let prev = '';
  while (out.length < target) {
    const pool = [...tokens];
    rng.shuffle(pool);
    for (const tok of pool) {
      if (tok === prev && pool.length > 1) continue;
      out.push(tok);
      prev = tok;
      if (out.length >= target) break;
    }
  }
  return out.join(' ');
}

function filterDictionaryWords(
  words: readonly string[],
  unlockedKeys: readonly string[],
  focusKeys: readonly string[],
  weakKeys: readonly string[],
): { focused: string[]; general: string[]; weakMatched: string[] } {
  if (words.length === 0) {
    return { focused: [], general: [], weakMatched: [] };
  }
  const allowed = buildAllowedCharSet(unlockedKeys);

  const focused: string[] = [];
  const general: string[] = [];
  const weakMatched: string[] = [];

  for (const w of words) {
    if (w.length < 2 || w.length > 14) continue;
    const usable = resolveAllowedWordForm(w, allowed);
    if (!usable) continue;
    general.push(usable);
    if (weakKeys.length > 0 && containsAnyKey(usable, weakKeys)) {
      weakMatched.push(usable);
    }
    if (focusKeys.length > 0 && containsAnyKey(usable, focusKeys)) {
      focused.push(usable);
    }
  }

  return { focused, general, weakMatched };
}

function buildSyntheticKeyPairTokens(keys: readonly string[], anchorKeys: readonly string[]): string[] {
  const active = keys.filter((k) => k.length === 1);
  if (active.length === 0) return [];
  const anchors = anchorKeys.filter((k) => k.length === 1).slice(0, 4);
  const tokens: string[] = [];

  for (const k of active) {
    tokens.push(`${k}${k}${k}`);
    for (const a of anchors) {
      if (a === k) continue;
      tokens.push(`${k}${a}${k}`);
      tokens.push(`${a}${k}${a}${k}`);
    }
  }

  for (let i = 0; i < active.length; i++) {
    for (let j = i + 1; j < active.length; j++) {
      const a = active[i]!;
      const b = active[j]!;
      tokens.push(`${a}${b}`, `${b}${a}`, `${a}${a}${b}${b}`, `${a}${b}${a}${b}`);
    }
  }
  return tokens;
}

const HOME_ANCHOR_FOR_CHAR: Readonly<Record<string, string>> = {
  q: 'a', a: 'a', z: 'a', '1': 'a',
  w: 's', s: 's', x: 's', '2': 's',
  e: 'd', d: 'd', c: 'd', '3': 'd',
  r: 'f', f: 'f', v: 'f', t: 'f', g: 'f', b: 'f', '4': 'f', '5': 'f',
  y: 'j', u: 'j', h: 'j', j: 'j', n: 'j', m: 'j', '6': 'j', '7': 'j',
  i: 'k', k: 'k', ',': 'k', '8': 'k',
  o: 'l', l: 'l', '.': 'l', '9': 'l',
  p: ';', ';': ';', '/': ';', '0': ';', '-': ';', '[': ';', ']': ';', '\'': ';',
};

function buildAnchorReturnPairs(focusKeys: readonly string[], unlockedKeys: readonly string[]): string[] {
  const allowed = new Set(unlockedKeys.filter((k) => k.length === 1));
  const out: string[] = [];
  for (const raw of focusKeys) {
    if (raw.length !== 1) continue;
    const anchor = HOME_ANCHOR_FOR_CHAR[raw.toLowerCase()];
    if (anchor && anchor !== raw && allowed.has(anchor)) {
      out.push(`${anchor}${raw}${anchor}`, `${raw}${anchor}${raw}`, `${anchor}${anchor}${raw}`);
    }
  }
  return out;
}

function buildDiscoveryTokens(focusKeys: readonly string[], unlockedKeys: readonly string[]): string[] {
  const focusChars = focusKeys.filter((k) => k.length === 1);
  const anchorChars = unlockedKeys.filter((k) => k.length === 1 && !focusChars.includes(k)).slice(0, 4);
  if (focusChars.length === 0) {
    return unlockedKeys.filter((k) => k.length === 1).slice(0, 6).map((k) => `${k}${k}${k}`);
  }
  const tokens: string[] = [];
  const returnPairs = buildAnchorReturnPairs(focusChars, unlockedKeys);
  for (const k of focusChars) {
    tokens.push(`${k}${k}${k}`, `${k}${k}`, `${k}${k}${k}${k}`);
    for (const a of anchorChars.slice(0, 2)) {
      tokens.push(`${k}${a}${k}`, `${a}${k}${a}`);
    }
  }
  for (const rp of returnPairs) {
    if (!tokens.includes(rp)) tokens.push(rp);
  }
  return tokens;
}

function buildAlternationTokens(focusKeys: readonly string[], unlockedKeys: readonly string[]): string[] {
  const active = focusKeys.filter((k) => k.length === 1);
  const pool = unlockedKeys.filter((k) => k.length === 1);
  const leftChars = new Set('qwertasdfgzxcvb12345'.split(''));
  const left = (active.filter((k) => leftChars.has(k.toLowerCase())).length > 0
    ? active.filter((k) => leftChars.has(k.toLowerCase()))
    : pool.filter((k) => leftChars.has(k.toLowerCase()))
  ).slice(0, 4);
  const right = (active.filter((k) => !leftChars.has(k.toLowerCase())).length > 0
    ? active.filter((k) => !leftChars.has(k.toLowerCase()))
    : pool.filter((k) => !leftChars.has(k.toLowerCase()))
  ).slice(0, 4);

  const tokens: string[] = [...buildAnchorReturnPairs(active, unlockedKeys)];
  for (const l of left) {
    for (const r of right) {
      tokens.push(`${l}${r}`, `${r}${l}`, `${l}${r}${l}`, `${r}${l}${r}`, `${l}${r}${l}${r}`);
    }
  }
  if (tokens.length === 0) {
    return buildSyntheticKeyPairTokens(focusKeys, unlockedKeys);
  }
  return tokens;
}

function buildBigramTokens(
  focusKeys: readonly string[],
  unlockedKeys: readonly string[],
  allowedWords: readonly string[],
): string[] {
  const focus = focusKeys.filter((k) => k.length === 1);
  const allowed = buildAllowedCharSet(unlockedKeys);
  const bigrams = new Set<string>();

  // Extract authentic 2-3 char chunks containing focus keys from target language words
  for (const word of allowedWords) {
    const clean = word.toLowerCase();
    for (let i = 0; i < clean.length - 1; i++) {
      const bi = clean.slice(i, i + 2);
      if (isWordAllowed(bi, allowed) && (focus.length === 0 || containsAnyKey(bi, focus))) {
        bigrams.add(bi);
      }
      if (i < clean.length - 2) {
        const tri = clean.slice(i, i + 3);
        if (isWordAllowed(tri, allowed) && (focus.length === 0 || containsAnyKey(tri, focus))) {
          bigrams.add(tri);
        }
      }
    }
  }

  if (bigrams.size >= 8) {
    return Array.from(bigrams).slice(0, 28);
  }

  return [...Array.from(bigrams), ...buildSyntheticKeyPairTokens(focusKeys, unlockedKeys)];
}

function formatTokensAsSentences(
  words: readonly string[],
  targetWordCount: number,
  rng: Mulberry32,
  allowCapitalize: boolean,
  allowPunctuation: boolean,
): string {
  const pool = [...words];
  rng.shuffle(pool);
  const out: string[] = [];
  let sentenceLen = 0;
  let sentenceTarget = rng.nextInt(5, 8);
  let idx = 0;

  while (out.length < targetWordCount && pool.length > 0) {
    let tok = pool[idx % pool.length]!;
    idx++;
    if (allowCapitalize && sentenceLen === 0 && tok.length > 0) {
      tok = tok[0]!.toUpperCase() + tok.slice(1);
    }
    sentenceLen++;
    const isLast = out.length + 1 >= targetWordCount;
    if (allowPunctuation && (sentenceLen >= sentenceTarget || isLast)) {
      tok = `${tok}.`;
      sentenceLen = 0;
      sentenceTarget = rng.nextInt(5, 8);
    }
    out.push(tok);
  }
  return out.join(' ');
}

const THEMATIC_EXPANSION_CHAPTERS: ReadonlySet<string> = new Set([
  'ch11_word_patterns_compounds',
  'ch12_numeric_keypad_data_entry',
  'ch13_tech_readiness_digital',
  'ch14_career_prep_executive',
  'ch15_coding_essentials_web_software',
  'ch16_elite_rhythm_gauntlet',
]);

function sortProgressiveWordLadder(words: readonly string[]): string[] {
  return [...words].sort((a, b) => a.length - b.length);
}

function buildIsolatedContinuousDrill(
  subLevel: LearningSubLevelDef,
  rng: Mulberry32,
): string {
  const targetChars = Math.max(6, subLevel.targetCharCountOverride ?? subLevel.criteria.targetWordCount);
  const introChar =
    subLevel.introducedKey && subLevel.introducedKey.length === 1 && subLevel.introducedKey !== ' '
      ? subLevel.introducedKey
      : null;

  if (subLevel.isolateIntroducedKeyOnly && introChar) {
    return introChar.repeat(targetChars);
  }

  const pool = subLevel.unlockedKeys.filter((k) => k.length === 1 && k !== ' ');
  const focus = subLevel.focusKeys.filter((k) => k.length === 1 && k !== ' ');
  const activePool = pool.length > 0 ? pool : focus.length > 0 ? focus : ['f', 'j'];

  let out = '';
  if (introChar) {
    const leadCount = Math.min(4, Math.max(2, Math.floor(targetChars / 3)));
    out += introChar.repeat(leadCount);
    const others = activePool.filter((k) => k !== introChar);
    const anchor = others[0] ?? introChar;
    const altCount = Math.min(leadCount, targetChars - out.length);
    out += anchor.repeat(altCount);
    let idx = 0;
    while (out.length < targetChars) {
      out += idx % 2 === 0 ? introChar : anchor;
      idx++;
    }
    return out.slice(0, targetChars);
  }

  if (subLevel.kind === 'bigram_trigram' && activePool.length >= 2) {
    const a = activePool[0]!;
    const b = activePool[1]!;
    const chunks = [`${a}${a}`, `${b}${b}`, `${a}${b}`, `${b}${a}`];
    let idx = 0;
    while (out.length < targetChars) {
      out += chunks[idx % chunks.length]!;
      idx++;
    }
    return out.slice(0, targetChars);
  }

  const ordered = [...activePool];
  rng.shuffle(ordered);
  let idx = 0;
  while (out.length < targetChars) {
    out += ordered[idx % ordered.length]!;
    idx++;
  }
  return out.slice(0, targetChars);
}

function buildSpaceIntroTokens(
  focusKeys: readonly string[],
  unlockedKeys: readonly string[],
): string[] {
  const chars = [...focusKeys, ...unlockedKeys].filter((k) => k.length === 1 && k !== ' ');
  const unique = Array.from(new Set(chars));
  const a = unique[0] ?? 'f';
  const b = unique[1] ?? a;
  return [
    `${a}${a}`,
    `${b}${b}`,
    `${a}${b}`,
    `${b}${a}`,
    `${a}${a}${b}`,
    `${b}${b}${a}`,
  ];
}

function filterTokensByUnlocked(
  tokens: readonly string[],
  unlockedKeys: readonly string[],
): string[] {
  if (unlockedKeys.length === 0) return [...tokens];
  const allowed = buildAllowedCharSet(unlockedKeys);
  return tokens.filter((tok) => isWordAllowed(tok, allowed));
}

function collectCorpusWordsForLevel(
  corpus: LanguagePedagogicalCorpus,
  unlockedKeys: readonly string[],
  focusKeys: readonly string[],
  weakKeys: readonly string[],
): { focused: string[]; general: string[]; weakMatched: string[] } {
  const combinedPool = [
    ...corpus.homeRowWords,
    ...corpus.homeTopRowWords,
    ...corpus.fullAlphaWords,
  ];
  return filterDictionaryWords(combinedPool, unlockedKeys, focusKeys, weakKeys);
}

function collectCorpusSentenceTokens(
  corpus: LanguagePedagogicalCorpus,
  level: LearningLevelDef,
  unlockedKeys: readonly string[],
  kind: SubLevelKind | undefined,
): string[] {
  const hasDigits = unlockedKeys.some((k) => /^[0-9]$/.test(k));
  const hasPunct = unlockedKeys.some((k) => /[.,?!:;'"-]/.test(k));
  const hasShift = unlockedKeys.some((k) => k === 'ShiftLeft' || k === 'ShiftRight' || /[A-Z]/.test(k));

  let rawPassages: readonly string[];
  if (hasDigits && corpus.numericSentences.length > 0) {
    rawPassages = corpus.numericSentences;
  } else if (kind === 'phrase_rhythm' && hasShift && corpus.capitalizedPhrases.length > 0) {
    rawPassages = corpus.capitalizedPhrases;
  } else if (level.chapterId === 'ch05_capitalization_shift' && corpus.capitalizedPhrases.length > 0) {
    rawPassages = corpus.capitalizedPhrases;
  } else if (
    (level.chapterId === 'ch09_speed_endurance_rhythm' ||
      level.chapterId === 'ch10_grand_mastery_certification') &&
    corpus.endurancePassages.length > 0
  ) {
    rawPassages = [...corpus.endurancePassages, ...corpus.punctuatedSentences];
  } else if (hasPunct && corpus.punctuatedSentences.length > 0) {
    rawPassages = corpus.punctuatedSentences;
  } else {
    rawPassages = corpus.endurancePassages;
  }

  const allowed = buildAllowedCharSet(unlockedKeys);
  const validTokens: string[] = [];

  for (const passage of rawPassages) {
    const tokens = passage.split(/\s+/).filter(Boolean);
    for (const tok of tokens) {
      const normalized = stripLatinDiacritics(tok);
      if (isWordAllowed(normalized, allowed)) {
        validTokens.push(normalized);
      } else if (!hasPunct) {
        const stripped = normalized.replace(/[.,?!:;'"()-]/g, '');
        if (stripped.length > 0 && isWordAllowed(stripped, allowed)) {
          validTokens.push(stripped);
        }
      }
    }
  }

  return validTokens;
}

function synthesizeUniversalDrill(
  level: LearningLevelDef,
  subLevel: LearningSubLevelDef | null | undefined,
  targetCount: number,
  rng: Mulberry32,
): string {
  if (subLevel && !subLevel.requiresSpace) {
    return buildIsolatedContinuousDrill(subLevel, rng);
  }

  const focusKeys = subLevel?.focusKeys ?? level.focusKeys;
  const unlockedKeys = subLevel?.unlockedKeys ?? level.unlockedKeys;
  const subKind = subLevel?.kind;

  if (subLevel?.introducedKey === ' ') {
    const spaceTokens = buildSpaceIntroTokens(focusKeys, unlockedKeys);
    return fitTokenStreamToTargetCount(spaceTokens, targetCount, rng, true);
  }

  const baseArr = level.drills.en;
  const baseLine = baseArr[rng.nextInt(0, baseArr.length - 1)] ?? baseArr[0] ?? '';
  const rawBaseTokens = baseLine.split(/\s+/).filter(Boolean);
  const safeBaseTokens = filterTokensByUnlocked(rawBaseTokens, unlockedKeys);
  const baseTokens = safeBaseTokens.length >= 4
    ? safeBaseTokens
    : buildSyntheticKeyPairTokens(focusKeys, unlockedKeys);

  if (subKind === 'key_discovery') {
    const tokens = buildDiscoveryTokens(focusKeys, unlockedKeys);
    return fitTokenStreamToTargetCount(tokens.length >= 4 ? tokens : baseTokens, targetCount, rng, true);
  }
  if (subKind === 'alternation_cadence') {
    const tokens = buildAlternationTokens(focusKeys, unlockedKeys);
    return fitTokenStreamToTargetCount(tokens.length >= 4 ? tokens : baseTokens, targetCount, rng, false);
  }
  if (subKind === 'bigram_trigram') {
    const tokens = buildBigramTokens(focusKeys, unlockedKeys, baseTokens);
    return fitTokenStreamToTargetCount(tokens.length >= 4 ? tokens : baseTokens, targetCount, rng, false);
  }

  if (baseTokens.length >= targetCount && !subKind) {
    return baseTokens.slice(0, targetCount).join(' ');
  }
  return fitTokenStreamToTargetCount(baseTokens, targetCount, rng, subKind !== 'speed_stamina');
}

/**
 * Synthesizes deterministic, language-aware and sub-level-aware drill text for any learning level.
 * Pure headless function — supports all 13 dropdown human languages without falling back to English.
 */
export function synthesizeLessonText(options: SynthesizeDrillOptions): string {
  const { level, subLevel, language, seed = 1337, weakKeys = [], dictionaryWords = [] } = options;
  const rng = new Mulberry32(seed);
  const targetCount = subLevel?.criteria.targetWordCount ?? level.criteria.targetWordCount;
  const subKind = subLevel?.kind;

  // Non-spaced isolation stages (initial key discovery & pure mechanical drills)
  // bypass natural-language word selection so only unlocked keys appear.
  if (subLevel && !subLevel.requiresSpace) {
    return buildIsolatedContinuousDrill(subLevel, rng);
  }

  const effectiveSupportsLanguage = subLevel ? subLevel.supportsLanguage : level.supportsLanguage;
  const langKey = effectiveSupportsLanguage
    ? normalizeCurriculumLanguageCode(language)
    : UNIVERSAL_LEARNING_LANGUAGE;
  const isCuratedEnId = langKey === 'en' || langKey === 'id';

  if (!effectiveSupportsLanguage || langKey === UNIVERSAL_LEARNING_LANGUAGE) {
    return synthesizeUniversalDrill(level, subLevel, targetCount, rng);
  }

  const focusKeys = subLevel?.focusKeys ?? level.focusKeys;
  const unlockedKeys = subLevel?.unlockedKeys ?? level.unlockedKeys;

  const corpus = getCuratedLanguageCorpus(langKey);
  const corpusMatch = collectCorpusWordsForLevel(corpus, unlockedKeys, focusKeys, weakKeys);
  const dictMatch = filterDictionaryWords(
    dictionaryWords,
    unlockedKeys,
    focusKeys,
    weakKeys,
  );

  // Merge injected dictionary words with the language's own curated pedagogical corpus
  // while keeping explicitly injected wordlists primary when provided.
  const hasExplicitTestDict = !isCuratedEnId && dictionaryWords.length > 0 && dictionaryWords.length <= 32 && dictMatch.general.length >= 5;
  const hasRichInjectedDict = !isCuratedEnId && (hasExplicitTestDict || dictMatch.general.length >= 8);
  const focusedWords = hasExplicitTestDict
    ? (dictMatch.focused.length >= 4 ? dictMatch.focused : dictMatch.general)
    : hasRichInjectedDict && dictMatch.focused.length >= 6
      ? dictMatch.focused
      : dictMatch.focused.length >= 6
        ? Array.from(new Set([...corpusMatch.focused, ...dictMatch.focused]))
        : corpusMatch.focused.length > 0
          ? corpusMatch.focused
          : dictMatch.focused;
  const generalWords = hasExplicitTestDict
    ? dictMatch.general
    : hasRichInjectedDict
      ? Array.from(new Set([...dictMatch.general, ...corpusMatch.general]))
      : Array.from(new Set([...corpusMatch.general, ...dictMatch.general]));

  const curatedList = level.drills[langKey];
  const curatedBase =
    Array.isArray(curatedList) && curatedList.length > 0
      ? (curatedList[rng.nextInt(0, curatedList.length - 1)] ?? curatedList[0] ?? '')
      : '';
  const curatedTokens = filterTokensByUnlocked(curatedBase.split(/\s+/).filter(Boolean), unlockedKeys);

  // Stage-specific synthesis for sub-levels
  if (subKind === 'key_discovery') {
    const tokens = buildDiscoveryTokens(focusKeys, unlockedKeys);
    const warmup = tokens.slice(0, 8);
    const words = focusedWords.slice(0, 8);
    const combined = words.length > 0 ? [...warmup, ...words] : warmup;
    return fitTokenStreamToTargetCount(combined, targetCount, rng, true);
  }

  if (subKind === 'alternation_cadence') {
    const tokens = buildAlternationTokens(focusKeys, unlockedKeys);
    return fitTokenStreamToTargetCount(tokens, targetCount, rng, false);
  }

  if (subKind === 'bigram_trigram') {
    const wordSource = focusedWords.length > 0 ? focusedWords : generalWords;
    const tokens = buildBigramTokens(focusKeys, unlockedKeys, wordSource);
    return fitTokenStreamToTargetCount(tokens, targetCount, rng, false);
  }

  if (subKind === 'clinic_isolation') {
    const targetKeys = weakKeys.length > 0 ? weakKeys : focusKeys;
    const pairTokens = buildSyntheticKeyPairTokens(targetKeys, unlockedKeys);
    const matchedWords = dictMatch.weakMatched.length > 0
      ? dictMatch.weakMatched
      : corpusMatch.weakMatched;
    const pool = [...pairTokens.slice(0, 14), ...matchedWords.slice(0, 20), ...focusedWords.slice(0, 12)];
    return fitTokenStreamToTargetCount(
      pool.length > 0 ? pool : generalWords,
      targetCount,
      rng,
      false,
    );
  }

  if (subKind === 'phrase_rhythm' || subKind === 'sentence_precision') {
    if (
      isCuratedEnId &&
      curatedTokens.length >= 8 &&
      (level.archetype !== 'word_drill' || THEMATIC_EXPANSION_CHAPTERS.has(level.chapterId))
    ) {
      return fitTokenStreamToTargetCount(curatedTokens, targetCount, rng, true);
    }
    const sentenceTokens = collectCorpusSentenceTokens(corpus, level, unlockedKeys, subKind);
    if (sentenceTokens.length >= 8) {
      return fitTokenStreamToTargetCount(sentenceTokens, targetCount, rng, true);
    }
    const wordPool = focusedWords.length >= 6 ? focusedWords : generalWords;
    const allowCap = unlockedKeys.some((k) => k === 'ShiftLeft' || k === 'ShiftRight' || (k >= 'A' && k <= 'Z'));
    const allowPunct = unlockedKeys.includes('.');
    return formatTokensAsSentences(wordPool, targetCount, rng, allowCap, allowPunct);
  }

  if (subKind === 'word_foundation' || subKind === 'word_fluency') {
    if (
      isCuratedEnId &&
      THEMATIC_EXPANSION_CHAPTERS.has(level.chapterId) &&
      curatedTokens.length >= 6
    ) {
      const cleanCurated = curatedTokens.map((t) => t.replace(/^[("'[{]+|[.,?!:;"')\]}]+$/g, '')).filter((t) => t.length >= 2);
      const curatedPool = cleanCurated.length >= 6 ? cleanCurated : curatedTokens;
      const ordered = subKind === 'word_foundation'
        ? sortProgressiveWordLadder(curatedPool)
        : curatedPool;
      return fitTokenStreamToTargetCount(ordered, targetCount, rng, subKind === 'word_foundation');
    }

    const shortFilter = subKind === 'word_foundation'
      ? (w: string) => w.length <= 5
      : (w: string) => w.length >= 4;
    const primary = (focusedWords.length >= 6 ? focusedWords : generalWords).filter(shortFilter);
    const pool = primary.length >= 6
      ? primary
      : focusedWords.length >= 6
        ? focusedWords
        : generalWords.length > 0
          ? generalWords
          : curatedTokens.length > 0
            ? curatedTokens
            : buildSyntheticKeyPairTokens(focusKeys, unlockedKeys);
    const orderedPool = subKind === 'word_foundation' ? sortProgressiveWordLadder(pool) : pool;
    return fitTokenStreamToTargetCount(orderedPool, targetCount, rng, subKind === 'word_foundation');
  }

  // Fallback / default level synthesis & speed_stamina / mastery_check
  if (level.archetype === 'key_intro') {
    if (isCuratedEnId && curatedTokens.length > 0 && !subKind) {
      return curatedTokens.length >= targetCount
        ? curatedTokens.slice(0, targetCount).join(' ')
        : fitTokenStreamToTargetCount(curatedTokens, targetCount, rng, true);
    }
    const sourceWords = focusedWords.length >= 6 ? focusedWords : generalWords;
    if (sourceWords.length >= 6) {
      const warmup = buildAlternationTokens(focusKeys, unlockedKeys).slice(0, 4);
      const allowCap = unlockedKeys.some((k) => k === 'A' || k === 'Z' || k === 'ShiftLeft');
      const sampled = [...sourceWords.slice(0, 32)];
      rng.shuffle(sampled);
      const wordTokens = allowCap
        ? sampled.map((w, idx) => (idx % 2 === 0 && w.length > 0 ? w[0]!.toUpperCase() + w.slice(1) : w))
        : sampled;
      return fitTokenStreamToTargetCount([...warmup, ...wordTokens], targetCount, rng, true);
    }
  }

  if (level.archetype === 'sentence_flow' || level.archetype === 'chapter_exam') {
    if (isCuratedEnId && curatedTokens.length > 0) {
      return fitTokenStreamToTargetCount(curatedTokens, targetCount, rng, true);
    }
    // Preserve explicit caller-injected dictionaryWords when provided with >= 8 usable tokens
    const explicitDict = !isCuratedEnId
      ? (dictMatch.focused.length >= 8 ? dictMatch.focused : dictMatch.general)
      : [];
    if (explicitDict.length >= 8) {
      const allowCap = unlockedKeys.some((k) => k === 'ShiftLeft' || k === 'ShiftRight' || (k >= 'A' && k <= 'Z'));
      const allowPunct = unlockedKeys.includes('.');
      return formatTokensAsSentences(explicitDict, targetCount, rng, allowCap, allowPunct);
    }
    const sentenceTokens = collectCorpusSentenceTokens(corpus, level, unlockedKeys, subKind);
    if (sentenceTokens.length >= 8) {
      return fitTokenStreamToTargetCount(sentenceTokens, targetCount, rng, true);
    }
  }

  if (level.archetype === 'weak_spot_clinic') {
    const clinicPool: string[] = [];
    if (dictMatch.weakMatched.length > 0) {
      clinicPool.push(...dictMatch.weakMatched.slice(0, 40));
    } else if (corpusMatch.weakMatched.length > 0) {
      clinicPool.push(...corpusMatch.weakMatched.slice(0, 32));
    } else if (weakKeys.length > 0) {
      clinicPool.push(...buildSyntheticKeyPairTokens(weakKeys, unlockedKeys));
    }
    if (curatedTokens.length > 0) {
      clinicPool.push(...curatedTokens);
    }
    if (focusedWords.length > 0) {
      clinicPool.push(...focusedWords.slice(0, 24));
    }
    return fitTokenStreamToTargetCount(
      clinicPool.length > 0 ? clinicPool : generalWords,
      targetCount,
      rng,
      false,
    );
  }

  const combined: string[] = [];
  if (!isCuratedEnId && focusedWords.length >= 6) {
    combined.push(...focusedWords.slice(0, 48));
  } else if (!isCuratedEnId && generalWords.length >= 6) {
    combined.push(...generalWords.slice(0, 48));
  } else if (curatedTokens.length > 0 && focusedWords.length >= 8) {
    combined.push(...curatedTokens, ...focusedWords.slice(0, 24));
  } else if (curatedTokens.length > 0) {
    combined.push(...curatedTokens);
  } else if (generalWords.length > 0) {
    combined.push(...generalWords);
  } else {
    combined.push(...buildSyntheticKeyPairTokens(focusKeys, unlockedKeys));
  }

  return fitTokenStreamToTargetCount(combined, targetCount, rng, false);
}

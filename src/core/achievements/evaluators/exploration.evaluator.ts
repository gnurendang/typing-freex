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
 * Exploration Domain Evaluator (Stage 4 UNIX Pipeline)
 * Pure headless evaluator for natural languages, tech packs (INFRA vs CODE),
 * vocabulary tiers, quote/tech/custom exploration, and punctuation/numbers modifiers.
 */

import {
  classifyTechPackDomain,
  classifyWordsVocabularyTier,
  normalizeNaturalLanguageCode,
} from '../mission-eligibility';
import { hasRealTypingActivity } from '../policies/net-speed-policy';
import { MODE_BITS, type EvaluatorRuntime } from './evaluator-runtime';

const ALL_STD_MODES_MASK =
  (MODE_BITS.time ?? 1) |
  (MODE_BITS.words ?? 2) |
  (MODE_BITS.quote ?? 4) |
  (MODE_BITS.tech ?? 8);

export function evaluateExplorationDomain(rt: EvaluatorRuntime): void {
  const { ctx } = rt;

  if (rt.isLegitimateCompetitiveTest) {
    const modeBit = MODE_BITS[ctx.mode] ?? 0;
    const prevModeMask = rt.getRecord('_state_modes_mask')?.current_value ?? 0;
    const newModeMask = prevModeMask | modeBit;
    if (newModeMask !== prevModeMask) {
      rt.setState('_state_modes_mask', newModeMask);
    }

    // Natural languages explored (deduplicated across _1k/_5k suffixes, excludes custom/tech/zen/code_*)
    let currentLangCount = rt.getRecord('languages_explored')?.current_value ?? 0;
    const normalizedLang = normalizeNaturalLanguageCode(ctx.language, ctx.mode);
    if (normalizedLang) {
      const langKey = `_state_lang_${normalizedLang}`;
      if (!rt.getRecord(langKey)?.unlocked) {
        rt.setState(langKey, 1, true);
        currentLangCount += 1;
      }
    }
    rt.processMultiTier('languages_explored', currentLangCount);
    rt.processAdvancement('polyglot', currentLangCount >= 3);
    rt.processAdvancement('world_traveler', currentLangCount >= 5);
    rt.processAdvancement('grand_polyglot', currentLangCount >= 15);

    // Tech mode exploration: code_polyglot, INFRA vs CODE, and tech_sessions/tech_guru
    const cleanLang = ctx.language.trim().toLowerCase();
    if (ctx.mode === 'tech') {
      let currentTechLangCount = rt.getRecord('code_polyglot')?.current_value ?? 0;
      if (cleanLang && cleanLang !== 'custom' && cleanLang !== 'none') {
        const techLangKey = `_state_tech_lang_${cleanLang}`;
        if (!rt.getRecord(techLangKey)?.unlocked) {
          rt.setState(techLangKey, 1, true);
          currentTechLangCount += 1;
        }
      }
      rt.processMultiTier('code_polyglot', currentTechLangCount);

      const techDomain = classifyTechPackDomain(ctx.language, ctx.modeVariant);
      const isTechInfra = techDomain === 'infra';
      const isTechCode = techDomain === 'code';

      rt.processAdvancement('infra_explorer', isTechInfra, 5);
      rt.processAdvancement('code_warrior', isTechCode, 10);

      if (isTechInfra && !rt.getRecord('_state_tech_infra_done')?.unlocked) {
        rt.setState('_state_tech_infra_done', 1, true);
      }
      if (isTechCode && !rt.getRecord('_state_tech_code_done')?.unlocked) {
        rt.setState('_state_tech_code_done', 1, true);
      }
      const hasInfra = isTechInfra || (rt.getRecord('_state_tech_infra_done')?.unlocked ?? false);
      const hasCode = isTechCode || (rt.getRecord('_state_tech_code_done')?.unlocked ?? false);
      rt.processAdvancement('tech_completionist', hasInfra && hasCode);

      // Expert & Master Tech feats
      rt.processAdvancement('expert_tech_ops', rt.isExpert, 5);
      rt.processAdvancement(
        'master_tech_architect',
        rt.isMaster && ctx.durationSeconds >= 15 && rt.hasZeroMistakes,
      );

      const prevTechSessions = rt.getRecord('tech_sessions')?.current_value ?? 0;
      const nextTechSessions = prevTechSessions + 1;
      rt.processMultiTier('tech_sessions', nextTechSessions);

      if (
        nextTechSessions >= 10 &&
        !rt.getRecord('tech_guru')?.unlocked &&
        (rt.getRecord('_state_adv_count_tech_guru')?.current_value ?? 0) < 9
      ) {
        rt.setState('_state_adv_count_tech_guru', 9, false);
      }
      rt.processAdvancement('tech_guru', true, 10);
    }

    // Words mode vocabulary tier exploration (Common base 200, Extended 1k, Code/5k)
    if (ctx.mode === 'words') {
      const { isCommon, is1k, isAdvanced } = classifyWordsVocabularyTier(
        ctx.language,
        ctx.modeVariant,
      );
      if (isCommon && !rt.getRecord('_state_words_tier_200')?.unlocked) {
        rt.setState('_state_words_tier_200', 1, true);
      }
      if (is1k && !rt.getRecord('_state_words_tier_1k')?.unlocked) {
        rt.setState('_state_words_tier_1k', 1, true);
      }
      if (isAdvanced && !rt.getRecord('_state_words_tier_5k')?.unlocked) {
        rt.setState('_state_words_tier_5k', 1, true);
      }
      const has200 = isCommon || (rt.getRecord('_state_words_tier_200')?.unlocked ?? false);
      const has1k = is1k || (rt.getRecord('_state_words_tier_1k')?.unlocked ?? false);
      const hasAdv = isAdvanced || (rt.getRecord('_state_words_tier_5k')?.unlocked ?? false);
      rt.processAdvancement('tier_explorer', has200 && has1k && hasAdv);
    }

    if (ctx.mode === 'quote') {
      const prevQuoteSessions = rt.getRecord('quote_sessions')?.current_value ?? 0;
      const nextQuoteSessions = prevQuoteSessions + 1;
      rt.processMultiTier('quote_sessions', nextQuoteSessions);

      const variantLower = ctx.modeVariant.trim().toLowerCase();
      const isThiccQuote =
        variantLower === 'thicc' || (ctx.characterProducingKeystrokes ?? 0) >= 600;
      rt.processAdvancement('thicc_conqueror', isThiccQuote && ctx.accuracy >= 98);
      rt.processAdvancement('expert_quote_sage', rt.isExpert, 5);
      rt.processAdvancement(
        'master_quote_virtuoso',
        rt.isMaster && ctx.durationSeconds >= 15 && rt.hasZeroMistakes,
      );

      if (
        nextQuoteSessions >= 10 &&
        !rt.getRecord('quote_connoisseur')?.unlocked &&
        (rt.getRecord('_state_adv_count_quote_connoisseur')?.current_value ?? 0) < 9
      ) {
        rt.setState('_state_adv_count_quote_connoisseur', 9, false);
      }
      rt.processAdvancement('quote_connoisseur', true, 10);

      if (
        nextQuoteSessions >= 25 &&
        !rt.getRecord('quote_collector')?.unlocked &&
        (rt.getRecord('_state_adv_count_quote_collector')?.current_value ?? 0) < 24
      ) {
        rt.setState('_state_adv_count_quote_collector', 24, false);
      }
      rt.processAdvancement('quote_collector', true, 25);
    }

    // Punctuation & Numbers modifier progressions and feats (Time & Words)
    const isTimeOrWords = ctx.mode === 'time' || ctx.mode === 'words';
    if (isTimeOrWords) {
      if (ctx.punctuation) {
        const prevPunct = rt.getRecord('punctuation_sessions')?.current_value ?? 0;
        rt.processMultiTier('punctuation_sessions', prevPunct + 1);
        rt.processAdvancement('punctuation_pro', rt.netWpm >= 70 && ctx.accuracy >= 98);
      }
      if (ctx.numbers) {
        const prevNum = rt.getRecord('numbers_sessions')?.current_value ?? 0;
        rt.processMultiTier('numbers_sessions', prevNum + 1);
        rt.processAdvancement('numbers_cruncher', rt.netWpm >= 70 && ctx.accuracy >= 98);
      }
      if (ctx.punctuation && ctx.numbers) {
        rt.processAdvancement('full_arsenal', rt.netWpm >= 65 && ctx.accuracy >= 97);
      }
    }

    // Normal difficulty all-4-modes clear
    if (rt.isNormal && modeBit > 0) {
      const prevNormalModes = rt.getRecord('_state_normal_modes_mask')?.current_value ?? 0;
      const newNormalModes = prevNormalModes | modeBit;
      if (newNormalModes !== prevNormalModes) {
        rt.setState('_state_normal_modes_mask', newNormalModes);
      }
      rt.processAdvancement(
        'normal_all_modes',
        (newNormalModes & ALL_STD_MODES_MASK) === ALL_STD_MODES_MASK,
      );
    }

    // Mode Master tracking: 10 legitimate tests in each standard mode (Time, Words, Quote, Tech)
    const prevTimeCount = rt.getRecord('_state_mode_time_count')?.current_value ?? 0;
    const prevWordsCount = rt.getRecord('_state_mode_words_count')?.current_value ?? 0;
    const prevQuoteCount = rt.getRecord('_state_mode_quote_count')?.current_value ?? 0;
    const prevTechCount = rt.getRecord('_state_mode_tech_count')?.current_value ?? 0;

    const newTimeCount = ctx.mode === 'time' ? prevTimeCount + 1 : prevTimeCount;
    const newWordsCount = ctx.mode === 'words' ? prevWordsCount + 1 : prevWordsCount;
    const newQuoteCount = ctx.mode === 'quote' ? prevQuoteCount + 1 : prevQuoteCount;
    const newTechCount = ctx.mode === 'tech' ? prevTechCount + 1 : prevTechCount;

    if (ctx.mode === 'time') rt.setState('_state_mode_time_count', newTimeCount);
    if (ctx.mode === 'words') rt.setState('_state_mode_words_count', newWordsCount);
    if (ctx.mode === 'quote') rt.setState('_state_mode_quote_count', newQuoteCount);
    if (ctx.mode === 'tech') rt.setState('_state_mode_tech_count', newTechCount);

    rt.processAdvancement(
      'mode_master',
      newTimeCount >= 10 && newWordsCount >= 10 && newQuoteCount >= 10 && newTechCount >= 10,
    );
  }

  // Wordlist explorer (quote, tech >= 5s, or legitimate custom >= 30s with real typing output)
  const isLegitCustomWordlist =
    ctx.mode === 'custom' &&
    ctx.durationSeconds >= 30 &&
    hasRealTypingActivity(rt.netWpm, ctx.accuracy);
  if ((rt.isLegitimateCompetitiveTest && (ctx.mode === 'quote' || ctx.mode === 'tech')) || isLegitCustomWordlist) {
    const prevExplored = rt.getRecord('wordlist_explorer')?.current_value ?? 0;
    rt.processMultiTier('wordlist_explorer', prevExplored + 1);
  }

  // Custom exploration advancements (anti-mash guard on custom_crafter)
  rt.processAdvancement(
    'custom_crafter',
    rt.isCustomMode && ctx.durationSeconds >= 5 && hasRealTypingActivity(rt.netWpm, ctx.accuracy),
  );
  rt.processAdvancement(
    'custom_artisan',
    rt.isCustomMode && ctx.durationSeconds >= 20 && ctx.accuracy >= 98 && rt.netWpm >= 50,
  );
}

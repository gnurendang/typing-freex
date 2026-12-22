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
 * Pure headless presenter for Classic Arena surface mode (`card` vs `cardless`).
 * Zero Svelte, DOM, or reactive store dependencies (UNIX Rule of Separation).
 */

import { resolveCardlessRestartPlacement } from '@/core/classic';
import {
  getLanguageByCode,
  getQuoteLanguageDisplayName,
  resolveLanguageId,
} from '@/core/text-tools';
import type {
  ArenaCardlessHeaderInput,
  ArenaCardlessHeaderViewModel,
  ArenaSurfaceVariant,
} from '../types/arena-ui.types.js';

/**
 * Resolves the active Arena surface shell variant.
 * Custom text selection keeps the structured card surface for legibility,
 * then drops cleanly to `cardless` once typing begins.
 */
export function resolveArenaSurfaceVariant(
  arenaCardless: boolean,
  isCustomSelecting: boolean,
): ArenaSurfaceVariant {
  if (!arenaCardless || isCustomSelecting) {
    return 'card';
  }
  return 'cardless';
}

function resolveWordlistLabel(lang: string, randomLabel: string): string {
  if (!lang || lang.toLowerCase() === 'random') {
    return randomLabel;
  }
  const canonical = resolveLanguageId(lang);
  const entry = getLanguageByCode(lang);
  if (!entry) return lang;
  const variant = entry.variants.find((v) => v.id === canonical || v.id === lang);
  return variant ? variant.name : entry.name;
}

/**
 * Resolves the calm context label shown above the typing stream in cardless mode.
 */
export function resolveCardlessContextLabel(input: ArenaCardlessHeaderInput): string {
  if (input.mode === 'custom') {
    return input.customTextTitle.trim() || input.customFallbackLabel;
  }
  if (input.mode === 'zen') {
    return input.zenLabel;
  }
  if (input.mode === 'quote') {
    const lang = input.quoteLanguage;
    if (!lang || lang.toLowerCase() === 'random') return input.randomLabel;
    return getQuoteLanguageDisplayName(lang);
  }
  if (input.mode === 'tech') {
    const lang = input.techLanguage;
    if (!lang || lang.toLowerCase() === 'random' || lang.toLowerCase() === 'tech') {
      return input.randomLabel;
    }
    return getQuoteLanguageDisplayName(lang);
  }
  return resolveWordlistLabel(input.wordlistLanguage, input.randomLabel);
}

function resolvePrimaryCounterText(input: ArenaCardlessHeaderInput): string {
  if (input.mode === 'words') {
    return input.remainingWordsCount ?? '0/0';
  }
  if (input.mode === 'quote' || input.mode === 'tech') {
    return input.quoteWordsCount ?? '0/0';
  }
  if (input.mode === 'zen') {
    return `${input.zenSpacesCount} · ${input.timeRemainingSeconds}s`;
  }
  return `${input.timeRemainingSeconds}s`;
}

/**
 * Builds the pure view-model for the Monkeytype-style cardless arena header and footer action.
 */
export function buildCardlessHeaderViewModel(
  input: ArenaCardlessHeaderInput,
): ArenaCardlessHeaderViewModel {
  const isCustomEmptyOrSelecting =
    input.mode === 'custom' && (!input.customText || input.isSelectingCustomText);

  const difficultyAccent: 'expert' | 'master' | null =
    input.mode !== 'zen' && (input.difficulty === 'expert' || input.difficulty === 'master')
      ? input.difficulty
      : null;

  return {
    contextLabel: resolveCardlessContextLabel(input),
    showGlobeIcon:
      input.mode === 'time' ||
      input.mode === 'words' ||
      input.mode === 'quote' ||
      input.mode === 'tech',
    isCustomPassageActionable:
      input.mode === 'custom' && Boolean(input.customText) && !input.isSelectingCustomText,
    difficultyAccent,
    primaryCounterText: resolvePrimaryCounterText(input),
    showPrimaryCounter: input.isRunning && !isCustomEmptyOrSelecting,
    showInlineLiveStats: input.showLiveStats && input.isRunning && !isCustomEmptyOrSelecting,
    speedText: input.speedDisplay,
    speedUnitLabel: input.speedUnit === 'cpm' ? 'CPM' : 'WPM',
    accuracyText: `${input.accuracyDisplay}%`,
    showRestartButton: !isCustomEmptyOrSelecting,
    restartPlacement: resolveCardlessRestartPlacement(
      input.visualAssist ?? 'none',
      input.showLiveStats,
    ),
  };
}

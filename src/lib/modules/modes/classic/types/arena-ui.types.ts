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
 * Pure UI contracts for Classic Mode Arena Surface & Cardless presentation.
 * Zero Svelte, DOM, or store dependencies (UNIX Rule of Separation).
 */

import type { ArenaVisualAssist, CardlessRestartPlacement } from '@/core/classic';

export type ArenaSurfaceVariant = 'card' | 'cardless';

export interface ArenaCardlessHeaderInput {
  readonly mode: string;
  readonly difficulty: string;
  readonly isRunning: boolean;
  readonly showLiveStats: boolean;
  readonly visualAssist?: ArenaVisualAssist;
  readonly speedDisplay: string;
  readonly accuracyDisplay: string;
  readonly speedUnit: string;
  readonly timeRemainingSeconds: number;
  readonly remainingWordsCount: string | null | undefined;
  readonly quoteWordsCount: string | null | undefined;
  readonly zenSpacesCount: number;
  readonly customText: string;
  readonly customTextTitle: string;
  readonly customTimeLimit: number | null;
  readonly isSelectingCustomText: boolean;
  readonly wordlistLanguage: string;
  readonly quoteLanguage: string;
  readonly techLanguage: string;
  readonly randomLabel: string;
  readonly zenLabel: string;
  readonly customFallbackLabel: string;
}

export interface ArenaCardlessHeaderViewModel {
  readonly contextLabel: string;
  readonly showGlobeIcon: boolean;
  readonly isCustomPassageActionable: boolean;
  readonly difficultyAccent: 'expert' | 'master' | null;
  readonly primaryCounterText: string;
  readonly showPrimaryCounter: boolean;
  readonly showInlineLiveStats: boolean;
  readonly speedText: string;
  readonly speedUnitLabel: string;
  readonly accuracyText: string;
  readonly showRestartButton: boolean;
  readonly restartPlacement: CardlessRestartPlacement;
}

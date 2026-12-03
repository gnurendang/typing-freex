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
 * Classic Result Submission & Evaluation Context Builder (Pure UNIX Logic Module)
 * Zero Svelte, DOM, store, or IPC dependencies.
 */

import type { EvaluationContext } from "@/core/achievements";
import type { TestResultDto } from "@/core/ipc/contracts";
import type { EngineConfig, FinalResult } from "@/core/typing-engine";

export interface HistoryFilterPolicy {
  readonly enabled: boolean;
  readonly minSpeed: number;
  readonly minAccuracy: number;
}

/**
 * Resolves the canonical `mode_variant` string persisted with a Classic test result.
 */
export function resolveModeVariant(config: EngineConfig): string {
  switch (config.mode) {
    case "time":
      return config.timeLimit?.toString() ?? "15";
    case "words":
      return config.wordLimit?.toString() ?? "25";
    case "quote":
    case "tech":
      return config.quoteLengthFilter ?? "all";
    case "custom":
      return config.timeLimit ? `${config.timeLimit}` : "infinity";
    default:
      return config.mode;
  }
}

/**
 * Builds the serialized IPC `TestResultDto` from a finalized engine result.
 */
export function buildTestResultDto(result: FinalResult): TestResultDto {
  return {
    uuid: result.uuid,
    mode: result.config.mode,
    mode_variant: resolveModeVariant(result.config),
    language: result.config.language ?? "en",
    wpm: result.wpm,
    raw_wpm: result.rawWpm,
    accuracy: result.accuracy,
    consistency: result.consistency,
    duration_seconds: result.durationSeconds,
    character_count: result.liveMetrics.characterProducingKeystrokes,
    keystroke_count: result.liveMetrics.totalKeystrokes,
    correct_keystrokes: result.liveMetrics.correctChars,
    error_keystrokes: result.liveMetrics.incorrectChars + result.liveMetrics.extraChars,
    completed_at: result.completedAt,
    is_completed: !result.failedByDifficulty,
    payload_json: JSON.stringify(result),
  };
}

/**
 * Determines whether a completed Classic test should be saved to history/analytics.
 * Expert/Master failures and Zen sessions never enter competitive result history.
 */
export function shouldSaveResultToHistory(
  result: Pick<FinalResult, "config" | "failedByDifficulty" | "wpm" | "accuracy">,
  filter: HistoryFilterPolicy,
): boolean {
  if (result.failedByDifficulty || result.config.mode === "zen") {
    return false;
  }
  if (!filter.enabled) {
    return true;
  }
  return result.wpm >= filter.minSpeed && result.accuracy >= filter.minAccuracy;
}

/**
 * Builds the pure achievement evaluation context from a finalized result.
 */
export function buildAchievementEvaluationContext(
  result: FinalResult,
  modeVariant: string,
  fallbackLanguage: string,
  isPersonalBest: boolean,
): EvaluationContext {
  const isFailed = Boolean(result.failedByDifficulty);
  return {
    wpm: result.wpm,
    accuracy: result.accuracy,
    consistency: result.consistency ?? null,
    durationSeconds: result.durationSeconds,
    mode: result.config.mode,
    modeVariant,
    language: result.config.language ?? fallbackLanguage,
    isPersonalBest: !isFailed && isPersonalBest,
    completedAt: result.completedAt,
    correctChars: result.liveMetrics?.correctChars,
    incorrectChars: result.liveMetrics?.incorrectChars,
    extraChars: result.liveMetrics?.extraChars,
    totalKeystrokes: result.liveMetrics?.totalKeystrokes,
    characterProducingKeystrokes: result.liveMetrics?.characterProducingKeystrokes,
    wordCount:
      result.config.mode === "words" ? (result.config.wordLimit ?? undefined) : undefined,
    punctuation: Boolean(result.config.punctuation),
    numbers: Boolean(result.config.numbers),
    pausesCount: result.latencyStats?.pausesCount,
    failedByDifficulty: isFailed,
    isCompleted: !isFailed,
    difficulty: result.config.difficulty ?? "normal",
  };
}

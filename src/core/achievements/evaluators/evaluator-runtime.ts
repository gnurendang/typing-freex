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
 * Achievement Evaluator Runtime (Stage 4 UNIX Pipeline)
 * Pure headless runtime context & helper primitives shared across isolated domain evaluators.
 * Zero Svelte, zero DOM, zero store, zero async dependencies.
 */

import { getAchievementDefinition } from '../achievement-registry';
import type {
  AchievementTier,
  DifficultyScope,
  EvaluationContext,
  EvaluationResult,
  UnlockedAchievement,
} from '../achievement-types';
import {
  hasZeroSessionMistakes,
  isContextEligibleForMission,
} from '../mission-eligibility';
import {
  isLegitimateCompetitiveSession,
  resolvePureNetWpm,
} from '../policies/net-speed-policy';
import type {
  AchievementDto,
  AchievementProgressDto,
  AchievementUpdateDto,
  AdvancementDto,
  AdvancementUpdateDto,
  TrackingStateEntry,
  TrackingStateUpdateDto,
} from '../../ipc/contracts';

export const MODE_BITS: Readonly<Record<string, number>> = {
  time: 1 << 0,
  words: 1 << 1,
  quote: 1 << 2,
  tech: 1 << 3,
  custom: 1 << 4,
  zen: 1 << 5,
};

export const DIFFICULTY_BITS: Readonly<Record<DifficultyScope, number>> = {
  normal: 1 << 0,
  expert: 1 << 1,
  master: 1 << 2,
};

import { ADV_COUNT_STATE_PREFIX } from './advancement-progress-resolver';
export { ADV_COUNT_STATE_PREFIX };

export function parseYmd(dateStr: string): { y: number; m: number; d: number; ymdInt: number } {
  const d = new Date(dateStr);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const ymdInt = y * 10000 + m * 100 + day;
  return { y, m, d: day, ymdInt };
}

export function daysDiff(ymd1: number, ymd2: number): number {
  const y1 = Math.floor(ymd1 / 10000);
  const m1 = Math.floor((ymd1 % 10000) / 100) - 1;
  const d1 = ymd1 % 100;

  const y2 = Math.floor(ymd2 / 10000);
  const m2 = Math.floor((ymd2 % 10000) / 100) - 1;
  const d2 = ymd2 % 100;

  const date1 = Date.UTC(y1, m1, d1);
  const date2 = Date.UTC(y2, m2, d2);
  return Math.round((date2 - date1) / (1000 * 60 * 60 * 24));
}

export interface NormalizedAchRecord {
  current_value: number;
  target_value: number;
  tier: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface NormalizedAdvRecord {
  rank: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface UnifiedRecord {
  current_value: number;
  tier: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface EvaluatorRuntime {
  readonly ctx: EvaluationContext;
  readonly now: string;
  readonly todayYmd: number;
  readonly difficulty: DifficultyScope;
  readonly isNormal: boolean;
  readonly isExpert: boolean;
  readonly isMaster: boolean;
  readonly isStandardCompetitive: boolean;
  readonly isCustomMode: boolean;
  readonly isZenMode: boolean;
  readonly isLegitimateCompetitiveTest: boolean;
  readonly netWpm: number;
  readonly effectiveWordCount: number;
  readonly hasZeroMistakes: boolean;
  readonly isZeroBackspace: boolean;
  readonly achMap: Map<string, NormalizedAchRecord>;
  readonly advMap: Map<string, NormalizedAdvRecord>;
  readonly stateMap: Map<string, number>;
  readonly achievementUpdates: AchievementUpdateDto[];
  readonly advancementUpdates: AdvancementUpdateDto[];
  readonly stateUpdates: TrackingStateUpdateDto[];
  readonly newUnlocks: UnlockedAchievement[];
  readonly updates: EvaluationResult['updates'];
  /** Cross-domain shared values set by earlier stages in the pipeline */
  newTestsCompleted: number;
  isSessionPersonalBest: boolean;
  getRecord: (id: string) => UnifiedRecord | undefined;
  setState: (key: string, value: number, unlocked?: boolean) => void;
  pushUpdate: (item: EvaluationResult['updates'][number]) => void;
  processMultiTier: (id: string, proposedValue: number) => void;
  processAdvancement: (id: string, triggered: boolean, targetCount?: number) => void;
  buildResult: () => EvaluationResult;
}

export function createEvaluatorRuntime(
  ctx: EvaluationContext,
  currentAchievements: Map<string, AchievementDto | AchievementProgressDto>,
  currentAdvancements?: Map<string, AdvancementDto>,
  currentState?: Map<string, TrackingStateEntry>,
): EvaluatorRuntime {
  const difficulty: DifficultyScope = ctx.difficulty ?? 'normal';
  const isNormal = difficulty === 'normal';
  const isExpert = difficulty === 'expert';
  const isMaster = difficulty === 'master';
  const isStandardCompetitive =
    ctx.mode === 'time' || ctx.mode === 'words' || ctx.mode === 'quote' || ctx.mode === 'tech';
  const isCustomMode = ctx.mode === 'custom';
  const isZenMode = ctx.mode === 'zen';
  const netWpm = resolvePureNetWpm(ctx.wpm);
  const isLegitimateCompetitiveTest = isLegitimateCompetitiveSession({
    mode: ctx.mode,
    durationSeconds: ctx.durationSeconds,
    wpm: netWpm,
    accuracy: ctx.accuracy,
  });
  const now = ctx.completedAt;
  const { ymdInt: todayYmd } = parseYmd(ctx.completedAt);
  const effectiveWordCount =
    ctx.wordCount ?? Math.max(1, Math.round((netWpm * ctx.durationSeconds) / 60));
  const hasZeroMistakes = hasZeroSessionMistakes(ctx);
  const isZeroBackspace =
    ctx.totalKeystrokes !== undefined && ctx.characterProducingKeystrokes !== undefined
      ? ctx.totalKeystrokes === ctx.characterProducingKeystrokes && ctx.accuracy >= 98
      : ctx.accuracy === 100;

  const achievementUpdates: AchievementUpdateDto[] = [];
  const advancementUpdates: AdvancementUpdateDto[] = [];
  const stateUpdates: TrackingStateUpdateDto[] = [];
  const updates: EvaluationResult['updates'] = [];
  const newUnlocks: UnlockedAchievement[] = [];

  const achMap = new Map<string, NormalizedAchRecord>();
  const advMap = new Map<string, NormalizedAdvRecord>();
  const stateMap = new Map<string, number>();

  if (!currentAdvancements && !currentState) {
    for (const [key, val] of currentAchievements.entries()) {
      if (key.startsWith('_state_')) {
        stateMap.set(key, val.current_value);
      } else {
        const def = getAchievementDefinition(key);
        if (def?.category === 'achievement') {
          achMap.set(key, {
            current_value: val.current_value,
            target_value: (val as AchievementDto).target_value ?? 1,
            tier: val.tier,
            unlocked: val.unlocked,
            unlocked_at: val.unlocked_at,
          });
        } else {
          advMap.set(key, {
            rank: val.tier,
            unlocked: val.unlocked,
            unlocked_at: val.unlocked_at,
          });
          if (!val.unlocked && val.current_value > 0) {
            stateMap.set(`${ADV_COUNT_STATE_PREFIX}${key}`, val.current_value);
          }
        }
      }
    }
  } else {
    for (const [k, v] of currentAchievements.entries()) {
      achMap.set(k, {
        current_value: v.current_value,
        target_value: (v as AchievementDto).target_value ?? 1,
        tier: v.tier,
        unlocked: v.unlocked,
        unlocked_at: v.unlocked_at,
      });
    }
    if (currentAdvancements) {
      for (const [k, v] of currentAdvancements.entries()) {
        advMap.set(k, {
          rank: v.rank,
          unlocked: v.unlocked,
          unlocked_at: v.unlocked_at,
        });
      }
    }
    if (currentState) {
      for (const [k, v] of currentState.entries()) {
        stateMap.set(k, v.value);
      }
    }
  }

  const getRecord = (id: string): UnifiedRecord | undefined => {
    if (id.startsWith('_state_')) {
      const val = stateMap.get(id);
      return val !== undefined
        ? { current_value: val, tier: 0, unlocked: val > 0, unlocked_at: null }
        : undefined;
    }
    const ach = achMap.get(id);
    if (ach) return ach;
    const adv = advMap.get(id);
    if (adv) {
      const storedCount = stateMap.get(`${ADV_COUNT_STATE_PREFIX}${id}`) ?? 0;
      return {
        current_value: adv.unlocked ? Math.max(1, storedCount) : storedCount,
        tier: adv.rank,
        unlocked: adv.unlocked,
        unlocked_at: adv.unlocked_at,
      };
    }
    return undefined;
  };

  const pushUpdate = (item: EvaluationResult['updates'][number]) => {
    updates.push(item);
    if (item.achievement_id.startsWith('_state_')) {
      stateUpdates.push({ key: item.achievement_id, value: item.current_value });
      stateMap.set(item.achievement_id, item.current_value);
    }
  };

  const setState = (key: string, value: number, unlocked = false) => {
    pushUpdate({
      achievement_id: key,
      current_value: value,
      unlocked,
      unlocked_at: unlocked ? now : null,
      tier: unlocked ? 1 : 0,
    });
  };

  const processMultiTier = (id: string, proposedValue: number) => {
    const def = getAchievementDefinition(id);
    if (!def) return;
    if (!isContextEligibleForMission(def, ctx, effectiveWordCount)) {
      return;
    }
    const existing = getRecord(id);
    const prevTier = (existing?.tier ?? 0) as AchievementTier;
    const prevValue = existing?.current_value ?? 0;
    const newValue = Math.max(prevValue, proposedValue);

    let highestTierReached: AchievementTier = 0;
    let unlockedTierDef = def.tiers[0];
    for (let i = 0; i < def.tiers.length; i++) {
      const t = def.tiers[i];
      if (!t) break;
      if (newValue >= t.target) {
        const allPriorSatisfied = def.tiers.slice(0, i).every((pt) => newValue >= pt.target);
        if (allPriorSatisfied) {
          highestTierReached = t.tier;
          unlockedTierDef = t;
        } else {
          break;
        }
      } else {
        break;
      }
    }

    // Endless Grandmaster Tier 46+ overflow for 45-tier achievements
    const lastTier = def.tiers[def.tiers.length - 1];
    const prevLastTier = def.tiers.length >= 2 ? def.tiers[def.tiers.length - 2] : undefined;
    if (def.tiers.length === 45 && lastTier && prevLastTier && highestTierReached === 45) {
      const overflowStep = Math.max(1, lastTier.target - prevLastTier.target);
      if (newValue >= lastTier.target + overflowStep) {
        const extraLevels = Math.floor((newValue - lastTier.target) / overflowStep);
        highestTierReached = 45 + extraLevels;
      }
    }

    const isFullyUnlocked = lastTier ? highestTierReached >= lastTier.tier : false;
    const isNewTier = highestTierReached > prevTier;

    if (newValue !== prevValue || isNewTier) {
      const isUnlocked = isFullyUnlocked || highestTierReached > 0;
      const targetVal = unlockedTierDef?.target ?? lastTier?.target ?? 1;
      const unlockedAt = isNewTier ? now : (existing?.unlocked_at ?? null);

      achMap.set(id, {
        current_value: newValue,
        target_value: targetVal,
        tier: highestTierReached,
        unlocked: isUnlocked,
        unlocked_at: unlockedAt,
      });

      achievementUpdates.push({
        achievement_id: id,
        current_value: newValue,
        target_value: targetVal,
        tier: highestTierReached,
        unlocked: isUnlocked,
        unlocked_at: unlockedAt,
      });

      pushUpdate({
        achievement_id: id,
        current_value: newValue,
        unlocked: isUnlocked,
        unlocked_at: unlockedAt,
        tier: highestTierReached,
      });

      if (isNewTier && highestTierReached > 0 && unlockedTierDef) {
        newUnlocks.push({
          achievementId: id,
          tier: highestTierReached,
          category: def.category,
          labelKey: unlockedTierDef.labelKey,
          descKey: unlockedTierDef.descKey,
          icon: def.icon,
          trophyShape: def.trophyShape,
          advancementShape: def.advancementShape,
        });
      }
    }
  };

  const processAdvancement = (id: string, triggered: boolean, targetCount?: number) => {
    const def = getAchievementDefinition(id);
    if (!def) return;
    if (!isContextEligibleForMission(def, ctx, effectiveWordCount)) {
      return;
    }
    const existing = getRecord(id);
    if (existing?.unlocked) return;

    const effectiveTarget = targetCount ?? def.tiers[0]?.target ?? 1;
    const countStateKey = `${ADV_COUNT_STATE_PREFIX}${id}`;
    const storedCount = stateMap.get(countStateKey) ?? 0;
    const prevValue = Math.max(existing?.current_value ?? 0, storedCount);

    let newValue = prevValue;
    if (triggered) {
      newValue = effectiveTarget === 1 ? 1 : prevValue + 1;
    }

    const isUnlocked =
      effectiveTarget === 1 ? triggered : newValue >= effectiveTarget;
    const tierDef = def.tiers[0];
    if ((newValue !== prevValue || isUnlocked) && tierDef) {
      // Persist intermediate progress in tracking_state for multi-count advancements
      // (SQLite `advancements` table intentionally has no `current_value` column)
      if (effectiveTarget > 1 && newValue !== storedCount) {
        setState(countStateKey, Math.min(newValue, effectiveTarget), false);
      }

      if (isUnlocked) {
        advMap.set(id, {
          rank: tierDef.tier,
          unlocked: true,
          unlocked_at: now,
        });
        advancementUpdates.push({
          advancement_id: id,
          unlocked: true,
          unlocked_at: now,
        });
      }

      pushUpdate({
        achievement_id: id,
        current_value: newValue,
        unlocked: isUnlocked,
        unlocked_at: isUnlocked ? now : null,
        tier: isUnlocked ? tierDef.tier : 0,
      });

      if (isUnlocked) {
        newUnlocks.push({
          achievementId: id,
          tier: tierDef.tier,
          category: def.category,
          labelKey: tierDef.labelKey,
          descKey: tierDef.descKey,
          icon: def.icon,
          trophyShape: def.trophyShape,
          advancementShape: def.advancementShape,
        });
      }
    }
  };

  const runtime: EvaluatorRuntime = {
    ctx,
    now,
    todayYmd,
    difficulty,
    isNormal,
    isExpert,
    isMaster,
    isStandardCompetitive,
    isCustomMode,
    isZenMode,
    isLegitimateCompetitiveTest,
    netWpm,
    effectiveWordCount,
    hasZeroMistakes,
    isZeroBackspace,
    achMap,
    advMap,
    stateMap,
    achievementUpdates,
    advancementUpdates,
    stateUpdates,
    newUnlocks,
    updates,
    newTestsCompleted: getRecord('tests_completed')?.current_value ?? 0,
    isSessionPersonalBest: false,
    getRecord,
    setState,
    pushUpdate,
    processMultiTier,
    processAdvancement,
    buildResult: () => ({
      achievementUpdates,
      advancementUpdates,
      stateUpdates,
      newUnlocks,
      updates,
    }),
  };

  return runtime;
}

/**
 * Resets active hardcore streaks when a test fails on Expert or Master difficulty.
 * Only emits state updates if an active streak (> 0) actually exists so empty
 * failed sessions remain zero-diff (`updates: []`).
 */
export function evaluateHardcoreFailureReset(rt: EvaluatorRuntime): void {
  if (!rt.ctx.failedByDifficulty) return;
  if (rt.isExpert && (rt.stateMap.get('_state_expert_streak') ?? 0) > 0) {
    rt.setState('_state_expert_streak', 0);
  }
  if (rt.isMaster && (rt.stateMap.get('_state_master_streak') ?? 0) > 0) {
    rt.setState('_state_master_streak', 0);
  }
  if ((rt.isExpert || rt.isMaster) && (rt.stateMap.get('_state_hardcore_streak') ?? 0) > 0) {
    rt.setState('_state_hardcore_streak', 0);
  }
}

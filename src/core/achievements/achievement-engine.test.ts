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

import { describe, it, expect } from 'vitest';
import {
  ACHIEVEMENT_DEFINITIONS,
  evaluateAchievements,
  isLegitimateCompetitiveSession,
  reconcileAdvancementIntegrity,
  resolveAdvancementProgress,
  type EvaluationContext,
} from './index';
import { createEngine } from '../typing-engine';
import type {
  AchievementDto,
  AchievementProgressDto,
  AdvancementDto,
  TrackingStateEntry,
} from '../ipc/contracts';

describe('Achievement Engine', () => {
  const baseContext: EvaluationContext = {
    wpm: 65,
    accuracy: 96,
    consistency: 85,
    durationSeconds: 30,
    mode: 'time',
    modeVariant: '30',
    language: 'english',
    isPersonalBest: false,
    completedAt: '2026-10-20T12:00:00.000Z',
  };

  it('unlocks first test and speed tier for 65 wpm (Tier 4 / Silver 1)', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const result = evaluateAchievements(baseContext, currentProgress);

    const firstTestUnlock = result.newUnlocks.find((u) => u.achievementId === 'first_test');
    expect(firstTestUnlock).toBeDefined();

    const speedTierUnlock = result.newUnlocks.find((u) => u.achievementId === 'speed_tier');
    expect(speedTierUnlock).toBeDefined();
    expect(speedTierUnlock?.tier).toBe(4); // 65 >= 65 (tier 4: Silver 1)

    const testsCompletedUpdate = result.updates.find((u) => u.achievement_id === 'tests_completed');
    expect(testsCompletedUpdate?.current_value).toBe(1);
  });

  it('triggers perfect_test advancement when accuracy is 100', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx = { ...baseContext, accuracy: 100 };
    const result = evaluateAchievements(ctx, currentProgress);

    const perfectUnlock = result.newUnlocks.find((u) => u.achievementId === 'perfect_test');
    expect(perfectUnlock).toBeDefined();
  });

  it('triggers speed_demon when wpm >= 120 (Tier 9 / Gold 3)', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx = { ...baseContext, wpm: 125 };
    const result = evaluateAchievements(ctx, currentProgress);

    const demonUnlock = result.newUnlocks.find((u) => u.achievementId === 'speed_demon');
    expect(demonUnlock).toBeDefined();
    expect(demonUnlock?.tier).toBe(9);
  });

  it('triggers burst_speed strictly on pure Net WPM >= 70 (Tier 4 / Silver 1)', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const lowRes = evaluateAchievements({ ...baseContext, wpm: 69 }, currentProgress);
    expect(lowRes.newUnlocks.find((u) => u.achievementId === 'burst_speed')).toBeUndefined();

    const result = evaluateAchievements({ ...baseContext, wpm: 70 }, currentProgress);

    const burstUnlock = result.newUnlocks.find((u) => u.achievementId === 'burst_speed');
    expect(burstUnlock).toBeDefined();
    expect(burstUnlock?.tier).toBe(4);
  });

  it('triggers night_owl between 00:00 and 04:00', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const now = new Date();
    now.setHours(2, 30, 0, 0);
    const ctx = { ...baseContext, completedAt: now.toISOString() };
    const result = evaluateAchievements(ctx, currentProgress);

    const owlUnlock = result.newUnlocks.find((u) => u.achievementId === 'night_owl');
    expect(owlUnlock).toBeDefined();
  });

  it('does not award competitive speed, accuracy, or PB achievements in zen mode but awards zen feats', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx: EvaluationContext = {
      ...baseContext,
      mode: 'zen',
      wpm: 120,
      accuracy: 100,
      durationSeconds: 185,
    };
    const result = evaluateAchievements(ctx, currentProgress);

    // Zen mode must not earn competitive speed, accuracy combo, or PB achievements
    const speedUnlock = result.newUnlocks.find((u) => u.achievementId === 'speed_tier');
    expect(speedUnlock).toBeUndefined();
    const demonUnlock = result.newUnlocks.find((u) => u.achievementId === 'speed_demon');
    expect(demonUnlock).toBeUndefined();
    const pbUnlock = result.newUnlocks.find((u) => u.achievementId === 'first_pb');
    expect(pbUnlock).toBeUndefined();
    const comboUnlock = result.newUnlocks.find((u) => u.achievementId === 'speed_accuracy_combo');
    expect(comboUnlock).toBeUndefined();

    // Zen mode MUST earn zen-specific advancements when requirements are met
    const zenMasterUnlock = result.newUnlocks.find((u) => u.achievementId === 'zen_master');
    expect(zenMasterUnlock).toBeDefined();
    const zenFlowUnlock = result.newUnlocks.find((u) => u.achievementId === 'zen_flow');
    expect(zenFlowUnlock).toBeDefined();
  });

  it('returns empty updates and unlocks when failedByDifficulty is true (expert/master mode failures)', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx: EvaluationContext = {
      ...baseContext,
      failedByDifficulty: true,
      wpm: 120,
      accuracy: 95,
    };
    const result = evaluateAchievements(ctx, currentProgress);
    expect(result.updates).toEqual([]);
    expect(result.newUnlocks).toEqual([]);
  });

  it('returns empty updates and unlocks when isCompleted is false', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx: EvaluationContext = {
      ...baseContext,
      isCompleted: false,
      wpm: 80,
    };
    const result = evaluateAchievements(ctx, currentProgress);
    expect(result.updates).toEqual([]);
    expect(result.newUnlocks).toEqual([]);
  });

  it('independently tracks personal best and pb_breaker even when ctx.isPersonalBest is false', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    // First test in words mode: 70 WPM
    const ctx1: EvaluationContext = {
      ...baseContext,
      mode: 'words',
      modeVariant: '25',
      wpm: 70,
      isPersonalBest: false, // simulated history filter skipping IPC PB
    };
    const res1 = evaluateAchievements(ctx1, currentProgress);
    const pbUnlock1 = res1.newUnlocks.find((u) => u.achievementId === 'first_pb');
    expect(pbUnlock1).toBeDefined();

    for (const u of res1.updates) {
      currentProgress.set(u.achievement_id, {
        achievement_id: u.achievement_id,
        category: 'achievement',
        current_value: u.current_value,
        target_value: 0,
        unlocked: u.unlocked,
        unlocked_at: u.unlocked_at,
        tier: u.tier,
        updated_at: '2026-10-20T12:00:00.000Z',
      });
    }

    // Second test with higher WPM: 85 WPM
    const ctx2: EvaluationContext = {
      ...baseContext,
      mode: 'words',
      modeVariant: '25',
      wpm: 85,
      isPersonalBest: false,
    };
    const res2 = evaluateAchievements(ctx2, currentProgress);
    const pbBreakerUpdate = res2.updates.find((u) => u.achievement_id === 'pb_breaker');
    expect(pbBreakerUpdate).toBeDefined();
    expect(pbBreakerUpdate?.current_value).toBe(2);
  });

  it('triggers flow_state advancement when accuracy >= 98 and consistency >= 90 (Tier 7 / Gold 1)', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx: EvaluationContext = {
      ...baseContext,
      accuracy: 99,
      consistency: 92,
    };
    const result = evaluateAchievements(ctx, currentProgress);
    const flowUnlock = result.newUnlocks.find((u) => u.achievementId === 'flow_state');
    expect(flowUnlock).toBeDefined();
    expect(flowUnlock?.tier).toBe(7);
  });

  it('tracks chars_typed from character producing keystrokes', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx: EvaluationContext = {
      ...baseContext,
      correctChars: 120,
      incorrectChars: 5,
      totalKeystrokes: 130,
      characterProducingKeystrokes: 125,
    };
    const result = evaluateAchievements(ctx, currentProgress);
    const charUpdate = result.updates.find((u) => u.achievement_id === 'chars_typed');
    expect(charUpdate).toBeDefined();
    expect(charUpdate?.current_value).toBe(125);
  });

  it('progresses speed_climber when user improves WPM in consecutive tests', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    const ctx1 = { ...baseContext, wpm: 50 };
    let res = evaluateAchievements(ctx1, currentProgress);
    for (const u of res.updates) {
      currentProgress.set(u.achievement_id, {
        achievement_id: u.achievement_id,
        category: 'advancement',
        current_value: u.current_value,
        target_value: 0,
        unlocked: u.unlocked,
        unlocked_at: u.unlocked_at,
        tier: u.tier,
        updated_at: '2026-10-20T12:00:00.000Z',
      });
    }

    const ctx2 = { ...baseContext, wpm: 60 };
    res = evaluateAchievements(ctx2, currentProgress);
    const climberUnlock = res.newUnlocks.find((u) => u.achievementId === 'speed_climber');
    expect(climberUnlock).toBeDefined();
  });

  it('tracks tech_sessions and quote_sessions correctly', () => {
    const currentProgress = new Map<string, AchievementProgressDto>();
    // Tech session
    const techRes = evaluateAchievements({ ...baseContext, mode: 'tech', durationSeconds: 15 }, currentProgress);
    const techUpd = techRes.updates.find((u) => u.achievement_id === 'tech_sessions');
    expect(techUpd).toBeDefined();
    expect(techUpd?.current_value).toBe(1);

    // Quote session
    const quoteRes = evaluateAchievements({ ...baseContext, mode: 'quote', durationSeconds: 20 }, currentProgress);
    const quoteUpd = quoteRes.updates.find((u) => u.achievement_id === 'quote_sessions');
    expect(quoteUpd).toBeDefined();
    expect(quoteUpd?.current_value).toBe(1);
  });

  describe('New Advancement Missions', () => {
    it('unlocks double_digits when wpm >= 99', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx = { ...baseContext, wpm: 102 };
      const res = evaluateAchievements(ctx, currentProgress);

      const unlock = res.newUnlocks.find((u) => u.achievementId === 'double_digits');
      expect(unlock).toBeDefined();
    });

    it('unlocks velocity_king for 140+ WPM on 60s Time test', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'time',
        modeVariant: '60',
        durationSeconds: 60,
        wpm: 145,
      };
      const res = evaluateAchievements(ctx, currentProgress);

      const unlock = res.newUnlocks.find((u) => u.achievementId === 'velocity_king');
      expect(unlock).toBeDefined();
    });

    it('unlocks untouchable for 100% accuracy on 30s+ with 80+ WPM', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        durationSeconds: 30,
        accuracy: 100,
        wpm: 85,
      };
      const res = evaluateAchievements(ctx, currentProgress);

      const unlock = res.newUnlocks.find((u) => u.achievementId === 'untouchable');
      expect(unlock).toBeDefined();
    });

    it('unlocks surgical_strike in tech mode with 99%+ accuracy', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'tech',
        accuracy: 99.5,
      };
      const res = evaluateAchievements(ctx, currentProgress);

      const unlock = res.newUnlocks.find((u) => u.achievementId === 'surgical_strike');
      expect(unlock).toBeDefined();
    });

    it('unlocks triple_threat when reaching 80+ WPM, 95%+ accuracy, and 90%+ consistency', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        wpm: 88,
        accuracy: 97,
        consistency: 92,
      };
      const res = evaluateAchievements(ctx, currentProgress);

      const unlock = res.newUnlocks.find((u) => u.achievementId === 'triple_threat');
      expect(unlock).toBeDefined();
    });

    it('retires raw_speed_tier and raw_power permanently from canonical definitions', () => {
      expect(ACHIEVEMENT_DEFINITIONS.some((d) => d.id === 'raw_speed_tier')).toBe(false);
      expect(ACHIEVEMENT_DEFINITIONS.some((d) => d.id === 'raw_power')).toBe(false);
    });

    it('zen_flow unlocks without requiring accuracy (e.g. accuracy = 80)', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'zen',
        wpm: 45,
        accuracy: 80,
        durationSeconds: 65,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'zen_flow');
      expect(unlock).toBeDefined();
    });

    it('custom mode tests shorter than 30s do not increment wordlist_explorer', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'custom',
        durationSeconds: 10,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const update = res.updates.find((u) => u.achievement_id === 'wordlist_explorer');
      expect(update).toBeUndefined();
    });

    it('custom mode legitimate tests of >= 30s do increment wordlist_explorer', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'custom',
        durationSeconds: 35,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const update = res.updates.find((u) => u.achievement_id === 'wordlist_explorer');
      expect(update).toBeDefined();
      expect(update?.current_value).toBe(1);
    });

    it('custom mode does not advance languages_explored', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'custom',
        language: 'english',
        durationSeconds: 40,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const update = res.updates.find((u) => u.achievement_id === 'languages_explored');
      expect(update).toBeUndefined();
    });

    it('unlocks sprint_master in time 15s with 80+ WPM', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'time',
        modeVariant: '15',
        wpm: 85,
        durationSeconds: 15,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'sprint_master');
      expect(unlock).toBeDefined();
    });

    it('unlocks code_speed in tech mode with 80+ WPM', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'tech',
        wpm: 82,
        durationSeconds: 20,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'code_speed');
      expect(unlock).toBeDefined();
    });

    it('unlocks quote_precision in quote mode with 100% accuracy and min 15s duration', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'quote',
        accuracy: 100,
        durationSeconds: 18,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'quote_precision');
      expect(unlock).toBeDefined();
    });

    it('unlocks endurance_speed in time 120s with 100+ WPM', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'time',
        modeVariant: '120',
        wpm: 105,
        durationSeconds: 120,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'endurance_speed');
      expect(unlock).toBeDefined();
    });

    it('unlocks burst_legend in time 15s with 160+ WPM', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'time',
        modeVariant: '15',
        wpm: 165,
        durationSeconds: 15,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'burst_legend');
      expect(unlock).toBeDefined();
    });

    it('unlocks apex_predator with 220+ WPM', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        wpm: 225,
        durationSeconds: 60,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'apex_predator');
      expect(unlock).toBeDefined();
    });

    it('unlocks keyboard_warrior when today keystrokes exceed 10,000', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      currentProgress.set('_state_today_keys_date', {
        achievement_id: '_state_today_keys_date',
        category: 'achievement',
        current_value: 20261020,
        target_value: 0,
        unlocked: false,
        unlocked_at: null,
        tier: 0,
        updated_at: '2026-10-20T12:00:00.000Z',
      });
      currentProgress.set('_state_today_keys_count', {
        achievement_id: '_state_today_keys_count',
        category: 'achievement',
        current_value: 9900,
        target_value: 0,
        unlocked: false,
        unlocked_at: null,
        tier: 0,
        updated_at: '2026-10-20T12:00:00.000Z',
      });
      const ctx: EvaluationContext = {
        ...baseContext,
        totalKeystrokes: 150,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'keyboard_warrior');
      expect(unlock).toBeDefined();
    });

    it('unlocks zen_enlightenment in zen mode with 600s+ duration', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        mode: 'zen',
        durationSeconds: 605,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'zen_enlightenment');
      expect(unlock).toBeDefined();
    });

    it('unlocks heroic_ascension when any achievement reaches tier 21+', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        wpm: 225, // reaches tier 21 on speed_tier
        durationSeconds: 30,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      const unlock = res.newUnlocks.find((u) => u.achievementId === 'heroic_ascension');
      expect(unlock).toBeDefined();
    });

    it('unlocks elite_heroic_ascension, master_ascension, elite_master_ascension, and grandmaster_ascension sequentially', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      // Tier 26: Elite Heroic
      const res26 = evaluateAchievements({ ...baseContext, wpm: 255 }, currentProgress);
      expect(res26.newUnlocks.some((u) => u.achievementId === 'elite_heroic_ascension')).toBe(true);

      // Tier 31: Master
      const res31 = evaluateAchievements({ ...baseContext, wpm: 275 }, currentProgress);
      expect(res31.newUnlocks.some((u) => u.achievementId === 'master_ascension')).toBe(true);

      // Tier 36: Elite Master
      const res36 = evaluateAchievements({ ...baseContext, wpm: 295 }, currentProgress);
      expect(res36.newUnlocks.some((u) => u.achievementId === 'elite_master_ascension')).toBe(true);

      // Tier 41: Grandmaster
      const res41 = evaluateAchievements({ ...baseContext, wpm: 315 }, currentProgress);
      expect(res41.newUnlocks.some((u) => u.achievementId === 'grandmaster_ascension')).toBe(true);
    });

    it('unlocks perfectionist_run only after 5 consecutive 100% tests across different modes', () => {
      const progress = new Map<string, AchievementProgressDto>();
      const modes = ['time', 'words', 'quote', 'tech', 'time'];

      for (let i = 0; i < modes.length; i++) {
        const mode = modes[i] ?? 'time';
        const ctx: EvaluationContext = {
          ...baseContext,
          mode,
          accuracy: 100,
          durationSeconds: 15,
        };
        const res = evaluateAchievements(ctx, progress);
        for (const u of res.updates) {
          progress.set(u.achievement_id, {
            achievement_id: u.achievement_id,
            category: 'advancement',
            current_value: u.current_value,
            target_value: 0,
            unlocked: u.unlocked,
            unlocked_at: u.unlocked_at,
            tier: u.tier,
            updated_at: '2026-10-20T12:00:00.000Z',
          });
        }
        if (i === 4) {
          expect(res.newUnlocks.some((u) => u.achievementId === 'perfectionist_run')).toBe(true);
        } else {
          expect(res.newUnlocks.some((u) => u.achievementId === 'perfectionist_run')).toBe(false);
        }
      }
    });

    it('resets perfectionist_run streak when a test has < 100% accuracy', () => {
      const progress = new Map<string, AchievementProgressDto>();
      // 3 perfect tests
      for (const mode of ['time', 'words', 'quote']) {
        const res = evaluateAchievements({ ...baseContext, mode, accuracy: 100 }, progress);
        for (const u of res.updates) {
          progress.set(u.achievement_id, {
            achievement_id: u.achievement_id,
            category: 'advancement',
            current_value: u.current_value,
            target_value: 0,
            unlocked: u.unlocked,
            unlocked_at: u.unlocked_at,
            tier: u.tier,
            updated_at: '2026-10-20T12:00:00.000Z',
          });
        }
      }
      expect(progress.get('_state_perf_run_streak')?.current_value).toBe(3);

      // 1 imperfect test (98%)
      const resImperfect = evaluateAchievements({ ...baseContext, mode: 'tech', accuracy: 98 }, progress);
      for (const u of resImperfect.updates) {
        progress.set(u.achievement_id, {
          achievement_id: u.achievement_id,
          category: 'advancement',
          current_value: u.current_value,
          target_value: 0,
          unlocked: u.unlocked,
          unlocked_at: u.unlocked_at,
          tier: u.tier,
          updated_at: '2026-10-20T12:00:00.000Z',
        });
      }
      expect(progress.get('_state_perf_run_streak')?.current_value).toBe(0);
    });

    it('unlocks tech_completionist when user completes both INFRA and CODE sub-modes', () => {
      const progress = new Map<string, AchievementProgressDto>();
      // 1. INFRA
      const res1 = evaluateAchievements(
        { ...baseContext, mode: 'tech', modeVariant: 'docker-infra' },
        progress,
      );
      for (const u of res1.updates) {
        progress.set(u.achievement_id, {
          achievement_id: u.achievement_id,
          category: 'advancement',
          current_value: u.current_value,
          target_value: 0,
          unlocked: u.unlocked,
          unlocked_at: u.unlocked_at,
          tier: u.tier,
          updated_at: '2026-10-20T12:00:00.000Z',
        });
      }
      expect(res1.newUnlocks.some((u) => u.achievementId === 'tech_completionist')).toBe(false);

      // 2. CODE
      const res2 = evaluateAchievements(
        { ...baseContext, mode: 'tech', modeVariant: 'typescript-code' },
        progress,
      );
      expect(res2.newUnlocks.some((u) => u.achievementId === 'tech_completionist')).toBe(true);
    });

    it('unlocks tier_explorer when user explores 200, 1k, and 5k word tiers in Words mode', () => {
      const progress = new Map<string, AchievementProgressDto>();
      let unlockedOnFinalVariant = false;
      for (const variant of ['common-200', 'english-1000', 'english-5000']) {
        const res = evaluateAchievements(
          { ...baseContext, mode: 'words', modeVariant: variant },
          progress,
        );
        if (res.newUnlocks.some((u) => u.achievementId === 'tier_explorer')) {
          unlockedOnFinalVariant = true;
        }
        for (const u of res.updates) {
          progress.set(u.achievement_id, {
            achievement_id: u.achievement_id,
            category: 'advancement',
            current_value: u.current_value,
            target_value: 0,
            unlocked: u.unlocked,
            unlocked_at: u.unlocked_at,
            tier: u.tier,
            updated_at: '2026-10-20T12:00:00.000Z',
          });
        }
      }
      expect(unlockedOnFinalVariant).toBe(true);
      expect(progress.get('tier_explorer')?.unlocked).toBe(true);
    });

    it('unlocks comeback_streak when user returns after 3+ days and achieves personal best', () => {
      const progress = new Map<string, AchievementProgressDto>();
      // Last active 4 days ago
      progress.set('_state_streak_last_date', {
        achievement_id: '_state_streak_last_date',
        category: 'achievement',
        current_value: 20261016, // Oct 16, today is Oct 20
        target_value: 0,
        unlocked: false,
        unlocked_at: null,
        tier: 0,
        updated_at: '2026-10-16T12:00:00.000Z',
      });
      // Prior PB was 70
      progress.set('_state_pb_time_30', {
        achievement_id: '_state_pb_time_30',
        category: 'achievement',
        current_value: 70,
        target_value: 0,
        unlocked: false,
        unlocked_at: null,
        tier: 0,
        updated_at: '2026-10-16T12:00:00.000Z',
      });

      const ctx: EvaluationContext = {
        ...baseContext,
        wpm: 85, // New PB!
        completedAt: '2026-10-20T12:00:00.000Z',
      };
      const res = evaluateAchievements(ctx, progress);
      expect(res.newUnlocks.some((u) => u.achievementId === 'comeback_streak')).toBe(true);
    });

    it('unlocks flawless_marathon for 60s+ test with 100% accuracy and 80+ WPM', () => {
      const currentProgress = new Map<string, AchievementProgressDto>();
      const ctx: EvaluationContext = {
        ...baseContext,
        durationSeconds: 65,
        accuracy: 100,
        wpm: 85,
      };
      const res = evaluateAchievements(ctx, currentProgress);
      expect(res.newUnlocks.some((u) => u.achievementId === 'flawless_marathon')).toBe(true);
    });

    it('unlocks grand_polyglot when user explores 15 different natural languages', () => {
      const progress = new Map<string, AchievementProgressDto>();
      const langs = [
        'english', 'indonesian', 'spanish', 'french', 'german',
        'italian', 'japanese', 'chinese', 'korean', 'russian',
        'portuguese', 'dutch', 'polish', 'swedish', 'turkish',
      ];
      let unlockedOn15th = false;
      for (const language of langs) {
        const res = evaluateAchievements(
          { ...baseContext, mode: 'words', language },
          progress,
        );
        if (res.newUnlocks.some((u) => u.achievementId === 'grand_polyglot')) {
          unlockedOn15th = true;
        }
        for (const u of res.updates) {
          progress.set(u.achievement_id, {
            achievement_id: u.achievement_id,
            category: 'achievement',
            current_value: u.current_value,
            target_value: 0,
            unlocked: u.unlocked,
            unlocked_at: u.unlocked_at,
            tier: u.tier,
            updated_at: '2026-10-20T12:00:00.000Z',
          });
        }
      }
      expect(progress.get('languages_explored')?.current_value).toBe(15);
      expect(unlockedOn15th).toBe(true);
      expect(progress.get('grand_polyglot')?.unlocked).toBe(true);
    });

    it('progresses consistency_volume when consistency >= 85%', () => {
      const progress = new Map<string, AchievementProgressDto>();
      const res1 = evaluateAchievements({ ...baseContext, consistency: 88 }, progress);
      const unlock1 = res1.newUnlocks.find((u) => u.achievementId === 'consistency_volume');
      expect(unlock1).toBeDefined();
      expect(unlock1?.tier).toBe(1);

      for (const u of res1.updates) {
        progress.set(u.achievement_id, {
          achievement_id: u.achievement_id,
          category: 'achievement',
          current_value: u.current_value,
          target_value: 0,
          unlocked: u.unlocked,
          unlocked_at: u.unlocked_at,
          tier: u.tier,
          updated_at: '2026-10-20T12:00:00.000Z',
        });
      }

      const res2 = evaluateAchievements({ ...baseContext, consistency: 80 }, progress);
      const upd2 = res2.updates.find((u) => u.achievement_id === 'consistency_volume');
      expect(upd2).toBeUndefined();
    });

    it('expert and master missions only progress in respective difficulty and when test is not failed', () => {
      const progress = new Map<string, AchievementProgressDto>();

      // Normal mode: expert_wins and master_wins do NOT increment
      const normalRes = evaluateAchievements({ ...baseContext, difficulty: 'normal', wpm: 90, accuracy: 99 }, progress);
      expect(normalRes.updates.find((u) => u.achievement_id === 'expert_wins')).toBeUndefined();
      expect(normalRes.updates.find((u) => u.achievement_id === 'master_wins')).toBeUndefined();

      // Expert mode: expert_wins and expert_speed progress when successful
      const expertRes = evaluateAchievements({ ...baseContext, difficulty: 'expert', wpm: 85, accuracy: 98 }, progress);
      const expertWinsUpd = expertRes.updates.find((u) => u.achievement_id === 'expert_wins');
      expect(expertWinsUpd).toBeDefined();
      expect(expertWinsUpd?.current_value).toBe(1);
      const expertSpeedUpd = expertRes.updates.find((u) => u.achievement_id === 'expert_speed');
      expect(expertSpeedUpd).toBeDefined();
      expect(expertSpeedUpd?.current_value).toBe(1);

      // Master mode: master_wins and master_speed (with 0 errors) progress
      const masterRes = evaluateAchievements({ ...baseContext, difficulty: 'master', wpm: 65, accuracy: 100, incorrectChars: 0 }, progress);
      const masterWinsUpd = masterRes.updates.find((u) => u.achievement_id === 'master_wins');
      expect(masterWinsUpd).toBeDefined();
      expect(masterWinsUpd?.current_value).toBe(1);
      const masterSpeedUpd = masterRes.updates.find((u) => u.achievement_id === 'master_speed');
      expect(masterSpeedUpd).toBeDefined();
      expect(masterSpeedUpd?.current_value).toBe(1);

      // Master mode with errors: master_speed does NOT progress
      const masterErrRes = evaluateAchievements({ ...baseContext, difficulty: 'master', wpm: 65, accuracy: 95, incorrectChars: 2 }, progress);
      expect(masterErrRes.updates.find((u) => u.achievement_id === 'master_speed')).toBeUndefined();

      // Failed test (failedByDifficulty: true): nothing progresses
      const failedRes = evaluateAchievements({ ...baseContext, difficulty: 'expert', failedByDifficulty: true }, progress);
      expect(failedRes.updates).toEqual([]);
    });
  });

  describe('Anti-exploit & Mode Eligibility Protection', () => {
    it('zen mode does not increment tests_completed, words_typed, chars_typed, or sessions_per_day', () => {
      const progress = new Map<string, AchievementProgressDto>();
      const zenCtx: EvaluationContext = {
        ...baseContext,
        mode: 'zen',
        modeVariant: 'free',
        durationSeconds: 120,
        wpm: 60,
      };

      const result = evaluateAchievements(zenCtx, progress);

      expect(result.updates.find((u) => u.achievement_id === 'tests_completed')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'words_typed')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'chars_typed')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'sessions_per_day')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'total_active_days')).toBeUndefined();
    });

    it('custom mode tests shorter than 5 seconds do not increment volume or endurance stats', () => {
      const progress = new Map<string, AchievementProgressDto>();
      const shortCustomCtx: EvaluationContext = {
        ...baseContext,
        mode: 'custom',
        modeVariant: 'text',
        durationSeconds: 2,
        wpm: 120,
      };

      const result = evaluateAchievements(shortCustomCtx, progress);

      expect(result.updates.find((u) => u.achievement_id === 'tests_completed')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'words_typed')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'chars_typed')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'sessions_per_day')).toBeUndefined();
      expect(result.updates.find((u) => u.achievement_id === 'total_active_days')).toBeUndefined();
    });

    it('legitimate competitive test (words mode >= 5s) advances volume stats', () => {
      const progress = new Map<string, AchievementProgressDto>();
      const legitCtx: EvaluationContext = {
        ...baseContext,
        mode: 'words',
        modeVariant: '25',
        durationSeconds: 20,
        wpm: 75,
      };

      const result = evaluateAchievements(legitCtx, progress);

      const testsUpd = result.updates.find((u) => u.achievement_id === 'tests_completed');
      expect(testsUpd).toBeDefined();
      expect(testsUpd?.current_value).toBe(1);

      const wordsUpd = result.updates.find((u) => u.achievement_id === 'words_typed');
      expect(wordsUpd).toBeDefined();
      expect(wordsUpd?.current_value).toBeGreaterThan(0);
    });
  });

  describe('Modular Table Outputs (Achievements vs Advancements vs TrackingState)', () => {
    it('strictly separates outputs across the 3 domains', () => {
      const achMap = new Map();
      const advMap = new Map();
      const stateMap = new Map();

      const result = evaluateAchievements(baseContext, achMap, advMap, stateMap);

      // 1. achievementUpdates must only contain progressive multi-tier achievements
      expect(result.achievementUpdates.length).toBeGreaterThan(0);
      for (const u of result.achievementUpdates) {
        expect(u.achievement_id.startsWith('_state_')).toBe(false);
        expect(u).toHaveProperty('current_value');
        expect(u).toHaveProperty('target_value');
        expect(u).toHaveProperty('tier');
      }

      // 2. advancementUpdates must only contain one-shot feats
      expect(result.advancementUpdates.length).toBeGreaterThan(0);
      for (const u of result.advancementUpdates) {
        expect(u.advancement_id.startsWith('_state_')).toBe(false);
        expect(u).toHaveProperty('unlocked');
      }

      // 3. stateUpdates must only contain _state_ keys
      expect(result.stateUpdates.length).toBeGreaterThan(0);
      for (const s of result.stateUpdates) {
        expect(s.key.startsWith('_state_')).toBe(true);
        expect(s).toHaveProperty('value');
      }
    });
  });

  describe('8-Stage UNIX Pipeline: Difficulty Isolation, Multi-Count Persistence & Registry Integrity', () => {
    it('persists multi-count advancement progress in tracking_state (_state_adv_count_*) across sessions', () => {
      const achMap = new Map();
      const advMap = new Map();
      const stateMap = new Map();

      // Run 4 Expert Quote sessions (target is 5 for expert_quote_sage)
      for (let i = 1; i <= 4; i++) {
        const res = evaluateAchievements(
          { ...baseContext, mode: 'quote', difficulty: 'expert', durationSeconds: 15 },
          achMap,
          advMap,
          stateMap,
        );
        for (const s of res.stateUpdates) {
          stateMap.set(s.key, { key: s.key, value: s.value, updated_at: baseContext.completedAt });
        }
        expect(stateMap.get('_state_adv_count_expert_quote_sage')?.value).toBe(i);
        expect(res.newUnlocks.some((u) => u.achievementId === 'expert_quote_sage')).toBe(false);
      }

      // 5th Expert Quote session unlocks expert_quote_sage
      const res5 = evaluateAchievements(
        { ...baseContext, mode: 'quote', difficulty: 'expert', durationSeconds: 15 },
        achMap,
        advMap,
        stateMap,
      );
      expect(res5.newUnlocks.some((u) => u.achievementId === 'expert_quote_sage')).toBe(true);
    });

    it('strictly isolates Normal, Expert, and Master missions and unlocks triad_spectrum across all 3', () => {
      const achMap = new Map();
      const advMap = new Map();
      const stateMap = new Map();

      const sync = (res: ReturnType<typeof evaluateAchievements>) => {
        for (const a of res.achievementUpdates) {
          achMap.set(a.achievement_id, { ...a, category: 'achievement', updated_at: baseContext.completedAt });
        }
        for (const adv of res.advancementUpdates) {
          advMap.set(adv.advancement_id, {
            advancement_id: adv.advancement_id,
            category: 'advancement',
            rank: 1,
            unlocked: adv.unlocked,
            unlocked_at: adv.unlocked_at,
            updated_at: baseContext.completedAt,
          });
        }
        for (const s of res.stateUpdates) {
          stateMap.set(s.key, { key: s.key, value: s.value, updated_at: baseContext.completedAt });
        }
      };

      // 1. Normal 105 WPM -> unlocks normal_century, NOT expert_century or master_century
      const r1 = evaluateAchievements({ ...baseContext, difficulty: 'normal', wpm: 105, accuracy: 100 }, achMap, advMap, stateMap);
      sync(r1);
      expect(r1.newUnlocks.some((u) => u.achievementId === 'normal_century')).toBe(true);
      expect(r1.newUnlocks.some((u) => u.achievementId === 'expert_century')).toBe(false);
      expect(r1.newUnlocks.some((u) => u.achievementId === 'master_century')).toBe(false);
      expect(r1.newUnlocks.some((u) => u.achievementId === 'triad_spectrum')).toBe(false);

      // 2. Expert 105 WPM -> unlocks expert_century & expert_initiate, NOT master_century
      const r2 = evaluateAchievements({ ...baseContext, difficulty: 'expert', wpm: 105, accuracy: 99 }, achMap, advMap, stateMap);
      sync(r2);
      expect(r2.newUnlocks.some((u) => u.achievementId === 'expert_century')).toBe(true);
      expect(r2.newUnlocks.some((u) => u.achievementId === 'expert_initiate')).toBe(true);
      expect(r2.newUnlocks.some((u) => u.achievementId === 'master_century')).toBe(false);
      expect(r2.newUnlocks.some((u) => u.achievementId === 'triad_spectrum')).toBe(false);

      // 3. Master 105 WPM 100% -> unlocks master_century, master_initiate & triad_spectrum
      const r3 = evaluateAchievements(
        { ...baseContext, difficulty: 'master', wpm: 105, accuracy: 100, incorrectChars: 0, extraChars: 0 },
        achMap,
        advMap,
        stateMap,
      );
      sync(r3);
      expect(r3.newUnlocks.some((u) => u.achievementId === 'master_century')).toBe(true);
      expect(r3.newUnlocks.some((u) => u.achievementId === 'master_initiate')).toBe(true);
      expect(r3.newUnlocks.some((u) => u.achievementId === 'triad_spectrum')).toBe(true);
    });

    it('resets active hardcore streaks on failedByDifficulty without awarding any missions', () => {
      const achMap = new Map();
      const advMap = new Map();
      const stateMap = new Map([
        ['_state_expert_streak', { key: '_state_expert_streak', value: 4, updated_at: baseContext.completedAt }],
        ['_state_hardcore_streak', { key: '_state_hardcore_streak', value: 4, updated_at: baseContext.completedAt }],
      ]);

      const res = evaluateAchievements(
        { ...baseContext, difficulty: 'expert', failedByDifficulty: true },
        achMap,
        advMap,
        stateMap,
      );
      expect(res.achievementUpdates).toEqual([]);
      expect(res.advancementUpdates).toEqual([]);
      expect(res.newUnlocks).toEqual([]);
      expect(res.stateUpdates.find((s) => s.key === '_state_expert_streak')?.value).toBe(0);
      expect(res.stateUpdates.find((s) => s.key === '_state_hardcore_streak')?.value).toBe(0);
    });

    it('classifies real runtime tech packs via ctx.language (INFRA vs CODE) and deduplicates natural languages', () => {
      const achMap = new Map();
      const advMap = new Map();
      const stateMap = new Map();

      // Real runtime: Tech mode with language='docker', modeVariant='all' -> INFRA
      const rInfra = evaluateAchievements(
        { ...baseContext, mode: 'tech', modeVariant: 'all', language: 'docker' },
        achMap,
        advMap,
        stateMap,
      );
      for (const s of rInfra.stateUpdates) {
        stateMap.set(s.key, { key: s.key, value: s.value, updated_at: baseContext.completedAt });
      }
      expect(stateMap.get('_state_tech_infra_done')?.value).toBe(1);
      expect(stateMap.get('_state_adv_count_infra_explorer')?.value).toBe(1);
      // Tech mode must NOT count as a natural language
      expect(rInfra.achievementUpdates.find((u) => u.achievement_id === 'languages_explored')).toBeUndefined();

      // Real runtime: Tech mode with language='rust', modeVariant='all' -> CODE -> unlocks tech_completionist
      const rCode = evaluateAchievements(
        { ...baseContext, mode: 'tech', modeVariant: 'all', language: 'rust' },
        achMap,
        advMap,
        stateMap,
      );
      expect(rCode.newUnlocks.some((u) => u.achievementId === 'tech_completionist')).toBe(true);

      // Deduplicating english & english_1k into 1 natural language
      const rEn1 = evaluateAchievements({ ...baseContext, mode: 'words', language: 'english' }, achMap, advMap, stateMap);
      for (const a of rEn1.achievementUpdates) {
        achMap.set(a.achievement_id, { ...a, category: 'achievement', updated_at: baseContext.completedAt });
      }
      for (const s of rEn1.stateUpdates) {
        stateMap.set(s.key, { key: s.key, value: s.value, updated_at: baseContext.completedAt });
      }
      const rEn2 = evaluateAchievements({ ...baseContext, mode: 'words', language: 'english_1k' }, achMap, advMap, stateMap);
      expect(rEn2.achievementUpdates.find((u) => u.achievement_id === 'languages_explored')).toBeUndefined();
    });

    it('evaluates punctuation & numbers modifiers and endless Grandmaster 5★ +N overflow', () => {
      const achMap = new Map();
      const advMap = new Map();
      const stateMap = new Map();

      const rMod = evaluateAchievements(
        {
          ...baseContext,
          mode: 'time',
          difficulty: 'master',
          wpm: 370, // speed_tier tier 45 = 350, step = 10 -> tier 47 (Grandmaster 5★ +2)
          accuracy: 100,
          incorrectChars: 0,
          extraChars: 0,
          punctuation: true,
          numbers: true,
        },
        achMap,
        advMap,
        stateMap,
      );

      expect(rMod.newUnlocks.some((u) => u.achievementId === 'punctuation_pro')).toBe(true);
      expect(rMod.newUnlocks.some((u) => u.achievementId === 'numbers_cruncher')).toBe(true);
      expect(rMod.newUnlocks.some((u) => u.achievementId === 'full_arsenal')).toBe(true);
      expect(rMod.newUnlocks.some((u) => u.achievementId === 'master_punctuation')).toBe(true);
      expect(rMod.newUnlocks.some((u) => u.achievementId === 'master_full_arsenal')).toBe(true);
      expect(rMod.achievementUpdates.find((u) => u.achievement_id === 'speed_tier')?.tier).toBe(47);
    });
  });

  describe('10-Stage UNIX Pipeline: Ascension Isolation, Integrity Reconciler, Progress Resolver & Anti-Loop Guards', () => {
    it('never unlocks Ascension advancements from seeded advMap rarity ranks or high-rank Advancement unlocks', () => {
      const achMap = new Map<string, AchievementDto>();
      const advMap = new Map<string, AdvancementDto>();
      const stateMap = new Map<string, TrackingStateEntry>();

      for (const def of ACHIEVEMENT_DEFINITIONS) {
        if (def.category === 'achievement') {
          achMap.set(def.id, {
            achievement_id: def.id,
            category: 'achievement',
            current_value: 0,
            target_value: def.tiers[def.tiers.length - 1]?.target ?? 1,
            tier: 0,
            unlocked: false,
            unlocked_at: null,
            updated_at: baseContext.completedAt,
          });
        } else {
          advMap.set(def.id, {
            advancement_id: def.id,
            category: 'advancement',
            rank: def.tiers[0]?.tier ?? 1,
            unlocked: false,
            unlocked_at: null,
            updated_at: baseContext.completedAt,
          });
        }
      }

      // Complete 1 single test that triggers high-rarity Mythic advancements (rank 21..41)
      // such as apex_predator (rank 41) & flawless_marathon (rank 31), while highest
      // multi-tier Achievement tier reached is only Tier 21 on speed_tier -> wait: use 180 WPM (Tier 16 Diamond I)
      const res = evaluateAchievements(
        {
          ...baseContext,
          wpm: 180, // speed_tier Tier 16 (< 21)
          accuracy: 100,
          consistency: 95,
          durationSeconds: 60, // unlocks flawless_marathon (rank 31) and the_perfectionist (rank 21)
        },
        achMap,
        advMap,
        stateMap,
      );

      // High-rank advancements unlocked, yet highest Achievement tier is only 16 (< 21)
      expect(res.newUnlocks.some((u) => u.achievementId === 'the_perfectionist')).toBe(true);
      expect(res.newUnlocks.some((u) => u.achievementId === 'flawless_marathon')).toBe(true);

      // Ascension advancements MUST remain strictly locked
      expect(res.newUnlocks.some((u) => u.achievementId === 'heroic_ascension')).toBe(false);
      expect(res.newUnlocks.some((u) => u.achievementId === 'elite_heroic_ascension')).toBe(false);
      expect(res.newUnlocks.some((u) => u.achievementId === 'master_ascension')).toBe(false);
      expect(res.newUnlocks.some((u) => u.achievementId === 'elite_master_ascension')).toBe(false);
      expect(res.newUnlocks.some((u) => u.achievementId === 'grandmaster_ascension')).toBe(false);
    });

    it('reconcileAdvancementIntegrity revokes false-positive Ascension unlocks while preserving valid unlocks and forward-healing', () => {
      const achMap = new Map<string, AchievementDto>([
        [
          'speed_tier',
          {
            achievement_id: 'speed_tier',
            category: 'achievement',
            current_value: 75,
            target_value: 350,
            tier: 5, // Only Tier 5 Silver II (< 21)
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
        [
          'quote_sessions',
          {
            achievement_id: 'quote_sessions',
            category: 'achievement',
            current_value: 12,
            target_value: 150000,
            tier: 3,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
      ]);

      const advMap = new Map<string, AdvancementDto>([
        [
          'first_test',
          {
            advancement_id: 'first_test',
            category: 'advancement',
            rank: 1,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
        [
          'heroic_ascension',
          {
            advancement_id: 'heroic_ascension',
            category: 'advancement',
            rank: 21,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
        [
          'grandmaster_ascension',
          {
            advancement_id: 'grandmaster_ascension',
            category: 'advancement',
            rank: 41,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
        [
          'quote_connoisseur',
          {
            advancement_id: 'quote_connoisseur',
            category: 'advancement',
            rank: 5,
            unlocked: false,
            unlocked_at: null,
            updated_at: baseContext.completedAt,
          },
        ],
      ]);

      const stateMap = new Map<string, TrackingStateEntry>();
      const reconciled = reconcileAdvancementIntegrity(
        achMap,
        advMap,
        stateMap,
        baseContext.completedAt,
      );

      expect(reconciled.revokedIds).toEqual(['heroic_ascension', 'grandmaster_ascension']);
      expect(reconciled.restoredIds).toEqual(['quote_connoisseur']);
      expect(
        reconciled.advancementUpdates.find((u) => u.advancement_id === 'heroic_ascension'),
      ).toEqual({
        advancement_id: 'heroic_ascension',
        unlocked: false,
        unlocked_at: null,
      });
      expect(
        reconciled.advancementUpdates.find((u) => u.advancement_id === 'first_test'),
      ).toBeUndefined();
    });

    it('resolveAdvancementProgress computes accurate live progress across composite, streak, and date-scoped advancements', () => {
      const defMap = new Map(ACHIEVEMENT_DEFINITIONS.map((d) => [d.id, d]));
      const achMap = new Map<string, AchievementDto>([
        [
          'speed_tier',
          {
            achievement_id: 'speed_tier',
            category: 'achievement',
            current_value: 130,
            target_value: 350,
            tier: 11,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
        [
          'tests_completed',
          {
            achievement_id: 'tests_completed',
            category: 'achievement',
            current_value: 42,
            target_value: 50000,
            tier: 3,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
        [
          'languages_explored',
          {
            achievement_id: 'languages_explored',
            category: 'achievement',
            current_value: 2,
            target_value: 17,
            tier: 2,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
      ]);
      const advMap = new Map<string, AdvancementDto>();
      const stateMap = new Map<string, TrackingStateEntry>([
        ['_state_perf_run_streak', { key: '_state_perf_run_streak', value: 5, updated_at: '' }],
        ['_state_perf_run_modes', { key: '_state_perf_run_modes', value: 1, updated_at: '' }], // only 1 mode -> capped at 4/5
        ['_state_mode_time_count', { key: '_state_mode_time_count', value: 12, updated_at: '' }], // capped at 10
        ['_state_mode_words_count', { key: '_state_mode_words_count', value: 4, updated_at: '' }],
        ['_state_expert_modes_mask', { key: '_state_expert_modes_mask', value: 0b0101, updated_at: '' }], // 2/4
        ['_state_today_sessions_date', { key: '_state_today_sessions_date', value: 20261019, updated_at: '' }], // yesterday
        ['_state_today_sessions_count', { key: '_state_today_sessions_count', value: 8, updated_at: '' }],
      ]);

      expect(
        resolveAdvancementProgress(defMap.get('heroic_ascension')!, achMap, advMap, stateMap, 20261020),
      ).toEqual({ currentValue: 11, targetValue: 21 });
      expect(
        resolveAdvancementProgress(defMap.get('centurion')!, achMap, advMap, stateMap, 20261020),
      ).toEqual({ currentValue: 42, targetValue: 100 });
      expect(
        resolveAdvancementProgress(defMap.get('polyglot')!, achMap, advMap, stateMap, 20261020),
      ).toEqual({ currentValue: 2, targetValue: 3 });
      expect(
        resolveAdvancementProgress(defMap.get('perfectionist_run')!, achMap, advMap, stateMap, 20261020),
      ).toEqual({ currentValue: 4, targetValue: 5 });
      expect(
        resolveAdvancementProgress(defMap.get('mode_master')!, achMap, advMap, stateMap, 20261020),
      ).toEqual({ currentValue: 14, targetValue: 40 });
      expect(
        resolveAdvancementProgress(defMap.get('expert_omni_clear')!, achMap, advMap, stateMap, 20261020),
      ).toEqual({ currentValue: 2, targetValue: 4 });
      expect(
        resolveAdvancementProgress(defMap.get('night_shift')!, achMap, advMap, stateMap, 20261020),
      ).toEqual({ currentValue: 0, targetValue: 10 });
    });

    it('prevents decimal WPM Personal Best infinite loop and skips redundant locked advancement DB writes', () => {
      const achMap = new Map<string, AchievementDto>();
      const advMap = new Map<string, AdvancementDto>();
      const stateMap = new Map<string, TrackingStateEntry>();

      const sync = (res: ReturnType<typeof evaluateAchievements>) => {
        for (const a of res.achievementUpdates) {
          achMap.set(a.achievement_id, {
            ...a,
            category: 'achievement',
            updated_at: baseContext.completedAt,
          });
        }
        for (const adv of res.advancementUpdates) {
          advMap.set(adv.advancement_id, {
            advancement_id: adv.advancement_id,
            category: 'advancement',
            rank: 1,
            unlocked: adv.unlocked,
            unlocked_at: adv.unlocked_at,
            updated_at: baseContext.completedAt,
          });
        }
        for (const s of res.stateUpdates) {
          stateMap.set(s.key, {
            key: s.key,
            value: s.value,
            updated_at: baseContext.completedAt,
          });
        }
      };

      // Session 1: 65.2 WPM in Quote -> PB stored as 65, quote_connoisseur progresses 1/10 with NO redundant advancementUpdates write
      const r1 = evaluateAchievements(
        { ...baseContext, mode: 'quote', modeVariant: 'short', wpm: 65.2, durationSeconds: 15 },
        achMap,
        advMap,
        stateMap,
      );
      sync(r1);
      expect(achMap.get('pb_breaker')?.current_value).toBe(1);
      expect(stateMap.get('_state_pb_quote_short')?.value).toBe(65);
      expect(
        r1.advancementUpdates.some((u) => u.advancement_id === 'quote_connoisseur' && !u.unlocked),
      ).toBe(false);

      // Session 2: 65.1 WPM -> rounded is 65 (NOT > 65), MUST NOT count as another PB!
      const r2 = evaluateAchievements(
        { ...baseContext, mode: 'quote', modeVariant: 'short', wpm: 65.1, durationSeconds: 15 },
        achMap,
        advMap,
        stateMap,
      );
      sync(r2);
      expect(achMap.get('pb_breaker')?.current_value).toBe(1);
    });

    it('blocks sub-5s competitive sessions from advancing consistency, exploration, keyboard_warrior, or cadence feats', () => {
      const achMap = new Map<string, AchievementDto>();
      const advMap = new Map<string, AdvancementDto>();
      const stateMap = new Map<string, TrackingStateEntry>();

      const shortRes = evaluateAchievements(
        {
          ...baseContext,
          mode: 'quote',
          durationSeconds: 3,
          wpm: 150,
          accuracy: 100,
          consistency: 98,
          completedAt: '2026-10-20T02:00:00.000Z',
        },
        achMap,
        advMap,
        stateMap,
      );

      expect(shortRes.achievementUpdates).toEqual([]);
      expect(
        shortRes.advancementUpdates.filter((u) => u.advancement_id !== 'first_test'),
      ).toEqual([]);
      expect(shortRes.stateUpdates).toEqual([]);
    });
  });

  describe('Pure Net-Speed Isolation & Anti-Mash Integrity Gate', () => {
    it('rejects chaotic key-mashing sessions with low Net WPM or < 50% accuracy', () => {
      expect(
        isLegitimateCompetitiveSession({
          mode: 'time',
          durationSeconds: 15,
          wpm: 2,
          accuracy: 12,
        }),
      ).toBe(false);

      expect(
        isLegitimateCompetitiveSession({
          mode: 'words',
          durationSeconds: 20,
          wpm: 80,
          accuracy: 42,
        }),
      ).toBe(false);

      expect(
        isLegitimateCompetitiveSession({
          mode: 'time',
          durationSeconds: 15,
          wpm: 72,
          accuracy: 95,
        }),
      ).toBe(true);
    });

    it('blocks TypingEngine key-mashing runs (high rawWpm, ~0 Net WPM) from unlocking achievements, advancements, or ascensions', () => {
      const engine = createEngine({ mode: 'words', wordLimit: 10 }, 'one two three four five six');
      let ts = 1000;
      for (let w = 0; w < 6; w++) {
        for (let k = 0; k < 5; k++) {
          engine.dispatch({ type: 'CHARACTER_INPUT', char: 'z', timestamp: ts });
          ts += 25;
        }
        engine.dispatch({ type: 'SPACE', timestamp: ts });
        ts += 25;
      }
      // Advance elapsed time past 5s so duration guard is satisfied and finalize test
      engine.dispatch({ type: 'TICK', timestamp: 7500 });
      const finalResult = engine.finalize(7500);

      // Diagnostic rawWpm is high (~55 WPM / ~275 CPM), while pure Net WPM and accuracy are near zero
      expect(finalResult.rawWpm).toBeGreaterThan(40);
      expect(finalResult.wpm).toBe(0);
      expect(finalResult.accuracy).toBe(0);

      const res = evaluateAchievements(
        {
          wpm: finalResult.wpm,
          accuracy: finalResult.accuracy,
          consistency: finalResult.consistency,
          durationSeconds: finalResult.durationSeconds,
          mode: finalResult.config.mode,
          modeVariant: '10',
          language: 'english',
          isPersonalBest: false,
          completedAt: finalResult.completedAt,
          correctChars: finalResult.liveMetrics.correctChars,
          incorrectChars: finalResult.liveMetrics.incorrectChars,
          extraChars: finalResult.liveMetrics.extraChars,
          totalKeystrokes: finalResult.liveMetrics.totalKeystrokes,
          characterProducingKeystrokes: finalResult.liveMetrics.characterProducingKeystrokes,
          difficulty: 'normal',
        },
        new Map<string, AchievementDto>(),
        new Map<string, AdvancementDto>(),
        new Map<string, TrackingStateEntry>(),
      );

      expect(res.achievementUpdates).toEqual([]);
      expect(res.advancementUpdates).toEqual([]);
      expect(res.stateUpdates).toEqual([]);
      expect(res.newUnlocks).toEqual([]);
    });

    it('reconcileAdvancementIntegrity revokes false-positive burst_speed unlocked without 70+ Net speed_tier', () => {
      const achMap = new Map<string, AchievementDto>([
        [
          'speed_tier',
          {
            achievement_id: 'speed_tier',
            category: 'achievement',
            current_value: 55,
            target_value: 350,
            tier: 3,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
      ]);
      const advMap = new Map<string, AdvancementDto>([
        [
          'burst_speed',
          {
            advancement_id: 'burst_speed',
            category: 'advancement',
            rank: 4,
            unlocked: true,
            unlocked_at: baseContext.completedAt,
            updated_at: baseContext.completedAt,
          },
        ],
      ]);

      const reconciled = reconcileAdvancementIntegrity(
        achMap,
        advMap,
        new Map<string, TrackingStateEntry>(),
        baseContext.completedAt,
      );

      expect(reconciled.revokedIds).toEqual(['burst_speed']);
    });
  });
});




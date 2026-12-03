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
import { ACHIEVEMENT_DEFINITIONS, getAchievementDefinition } from '@/core/achievements';
import { buildTrophyCardViewModel } from './trophy-card-presenter';
import { filterTrophyItems } from './trophy-filter';
import { expandExtendedTierMessages } from './gamification-locales';
import type { AchievementItem } from '../stores/achievement.store.svelte';
import featsEn from '@/locales/en/achievements/feats.json';
import tiersEn from '@/locales/en/advancements/tiers.json';
import tiersExtEn from '@/locales/en/advancements/tiers-extended.json';
import featsId from '@/locales/id/achievements/feats.json';
import tiersId from '@/locales/id/advancements/tiers.json';
import tiersExtId from '@/locales/id/advancements/tiers-extended.json';
import arenaEn from '@/locales/en/modes/arena.json';
import arenaId from '@/locales/id/modes/arena.json';

function makeItem(
  id: string,
  overrides: Partial<AchievementItem['progress']> = {},
): AchievementItem {
  const def = getAchievementDefinition(id);
  if (!def) throw new Error(`Unknown mission id: ${id}`);
  const isAdv = def.category === 'advancement';
  const targetVal = isAdv
    ? (def.tiers[0]?.target ?? 1)
    : (def.tiers[def.tiers.length - 1]?.target ?? 1);
  const progress = {
    achievement_id: id,
    category: def.category,
    current_value: 0,
    target_value: targetVal,
    tier: isAdv ? (def.tiers[0]?.tier ?? 1) : 0,
    unlocked: false,
    unlocked_at: null,
    updated_at: '',
    ...overrides,
  };
  return {
    definition: def,
    progress,
    isUnlocked: isAdv ? progress.unlocked : progress.unlocked || progress.tier > 0,
    currentTier: progress.tier,
    itemType: isAdv ? 'advancement' : 'achievement',
  };
}

const mockT = (key: string, params?: Record<string, string | number>) => {
  if (!params) return key;
  let out = key;
  for (const [k, v] of Object.entries(params)) {
    out += `:${k}=${v}`;
  }
  return out;
};

describe('Trophy Card Presenter & Filter Engine', () => {
  it('builds explicit difficulty badges, constraints, and CPM conversion for missions', () => {
    const masterItem = makeItem('master_high_speed', { current_value: 3, tier: 3, unlocked: true });
    const vm = buildTrophyCardViewModel(masterItem, 'wpm', mockT);

    expect(vm.difficultyBadges).toEqual(['master']);
    expect(vm.difficultyScopeKind).toBe('master_only');
    expect(vm.isHardcoreExclusive).toBe(true);
    expect(vm.constraintBadges.some((b) => b.key === 'acc100')).toBe(true);

    // Speed metric CPM scaling
    const speedItem = makeItem('speed_tier', { current_value: 80, tier: 6, unlocked: true });
    const vmCpm = buildTrophyCardViewModel(speedItem, 'cpm', mockT);
    expect(vmCpm.progress.currentFormatted).toBe('400');
    expect(vmCpm.progress.unitSuffix).toBe(' CPM');
  });

  it('reflects multi-count advancement progress accurately before unlock', () => {
    const item = makeItem('hardcore_centurion', { current_value: 42, unlocked: false });
    const vm = buildTrophyCardViewModel(item, 'wpm', mockT);

    expect(vm.isAdvancement).toBe(true);
    expect(vm.difficultyBadges).toEqual(['expert', 'master']);
    expect(vm.difficultyScopeKind).toBe('hardcore');
    expect(vm.progress.isMultiCountAdvancement).toBe(true);
    expect(vm.progress.currentFormatted).toBe('42');
    expect(vm.progress.targetFormatted).toBe('100');
    expect(vm.progress.percent).toBe(42);

    // Composite / Ascension advancement with dynamically resolved target_value (e.g. 8 / 21)
    const ascItem = makeItem('heroic_ascension', {
      current_value: 8,
      target_value: 21,
      unlocked: false,
    });
    const ascVm = buildTrophyCardViewModel(ascItem, 'wpm', mockT);
    expect(ascVm.progress.isMultiCountAdvancement).toBe(true);
    expect(ascVm.progress.currentFormatted).toBe('8');
    expect(ascVm.progress.targetFormatted).toBe('21');
    expect(ascVm.progress.percent).toBe(38);
  });

  it('filters items cleanly by difficulty, status, group, and query with accurate counts', () => {
    const items: AchievementItem[] = [
      makeItem('normal_century', { unlocked: true }),
      makeItem('expert_century', { unlocked: false }),
      makeItem('master_century', { unlocked: false }),
      makeItem('hardcore_centurion', { current_value: 12, unlocked: false }),
      makeItem('speed_tier', { current_value: 60, tier: 4, unlocked: true }),
    ];

    const hardcoreRes = filterTrophyItems(
      items,
      { query: '', difficulty: 'hardcore', status: 'all', group: 'all' },
      'wpm',
      mockT,
    );
    expect(hardcoreRes.items.map((i) => i.definition.id)).toEqual([
      'expert_century',
      'master_century',
      'hardcore_centurion',
    ]);
    expect(hardcoreRes.difficultyCounts.hardcore).toBe(3);

    const inProgressRes = filterTrophyItems(
      items,
      { query: '', difficulty: 'all', status: 'in_progress', group: 'all' },
      'wpm',
      mockT,
    );
    expect(inProgressRes.items.map((i) => i.definition.id)).toEqual(['hardcore_centurion']);
  });

  it('verifies 100% registry integrity: unique IDs, strictly increasing targets, and complete EN/ID locale coverage', () => {
    const seenIds = new Set<string>();
    const enExpanded = expandExtendedTierMessages(tiersExtEn);
    const idExpanded = expandExtendedTierMessages(tiersExtId);
    const enAll: Record<string, string> = { ...featsEn, ...tiersEn, ...enExpanded };
    const idAll: Record<string, string> = { ...featsId, ...tiersId, ...idExpanded };

    const achievements = ACHIEVEMENT_DEFINITIONS.filter((d) => d.category === 'achievement');
    const advancements = ACHIEVEMENT_DEFINITIONS.filter((d) => d.category === 'advancement');
    expect(achievements.length).toBe(41);
    expect(advancements.length).toBe(132);

    for (const def of ACHIEVEMENT_DEFINITIONS) {
      expect(seenIds.has(def.id)).toBe(false);
      seenIds.add(def.id);
      expect(def.tiers.length).toBeGreaterThan(0);

      let prevTarget = 0;
      for (const tierDef of def.tiers) {
        expect(tierDef.target).toBeGreaterThan(prevTarget);
        prevTarget = tierDef.target;

        const titleSuffix = tierDef.labelKey.replace(/^achievements\./, '');
        const descSuffix = tierDef.descKey.replace(/^achievements\./, '');
        expect(enAll[titleSuffix], `Missing EN key: ${titleSuffix}`).toBeTruthy();
        expect(enAll[descSuffix], `Missing EN key: ${descSuffix}`).toBeTruthy();
        expect(idAll[titleSuffix], `Missing ID key: ${titleSuffix}`).toBeTruthy();
        expect(idAll[descSuffix], `Missing ID key: ${descSuffix}`).toBeTruthy();
      }
    }
  });

  it('resolves non-raw difficulty and mode labels from real EN/ID arena locale keys', () => {
    const resolveArenaKey = (localeArena: typeof arenaEn, key: string): string => {
      if (key.startsWith('arena.')) {
        const prop = key.slice('arena.'.length) as keyof typeof localeArena.arena;
        return localeArena.arena[prop] ?? key;
      }
      return key;
    };

    const enItem = makeItem('speed_tier', { current_value: 80, tier: 6, unlocked: true });
    const vmEn = buildTrophyCardViewModel(enItem, 'wpm', (k) => resolveArenaKey(arenaEn, k));
    expect(vmEn.difficultyItems.map((d) => d.label)).toEqual(['Normal', 'Expert', 'Master']);
    expect(vmEn.modeItems.map((m) => m.label)).toEqual(['Time', 'Words', 'Quote', 'Tech']);

    const vmId = buildTrophyCardViewModel(enItem, 'wpm', (k) => resolveArenaKey(arenaId, k));
    expect(vmId.difficultyItems.map((d) => d.label)).toEqual(['Normal', 'Ahli', 'Master']);
    expect(vmId.modeItems.map((m) => m.label)).toEqual(['Waktu', 'Kata', 'Kutipan', 'Tekno']);
  });
});

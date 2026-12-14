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
 * Achievement Store (Svelte 5 Runes)
 * Reactive store for achievements, advancements, tracking state, and trophy showcase.
 * Split into modular domain stores adhering to UNIX philosophy.
 */

import {
  achievementApi,
  advancementApi,
  trackingStateApi,
  trophyShowcaseApi,
} from '@/core/ipc/client';
import { SvelteMap, SvelteDate } from 'svelte/reactivity';
import type {
  AchievementDto,
  AdvancementDto,
  TrackingStateEntry,
  AchievementSeedDto,
  AdvancementSeedDto,
  AchievementUpdateDto,
  AdvancementUpdateDto,
  TrackingStateUpdateDto,
  TrophyShowcaseDto,
} from '@/core/ipc/contracts';
import {
  ACHIEVEMENT_DEFINITIONS,
  getAchievementDefinition,
  reconcileAdvancementIntegrity,
  resolveAdvancementProgress,
  toLocalYmdInt,
  type UnlockedAchievement,
} from '@/core/achievements';
import { ensureGamificationLocalesRegistered } from '../logic/gamification-locales';
import {
  normalizeShowcaseSlots,
  SHOWCASE_SLOT_COUNT,
} from '../logic/showcase-slot.logic';
import type {
  AchievementItem,
  AchievementItemProgress,
} from '../types/profile-ui.types';

export type { AchievementItem, AchievementItemProgress };

const achievementsMap = new SvelteMap<string, AchievementDto>();
const advancementsMap = new SvelteMap<string, AdvancementDto>();
const trackingStateMap = new SvelteMap<string, TrackingStateEntry>();

let showcaseSlots = $state<TrophyShowcaseDto[]>([
  { slot: 1, item_id: null, item_type: null, pinned_at: null },
  { slot: 2, item_id: null, item_type: null, pinned_at: null },
  { slot: 3, item_id: null, item_type: null, pinned_at: null },
  { slot: 4, item_id: null, item_type: null, pinned_at: null },
  { slot: 5, item_id: null, item_type: null, pinned_at: null },
  { slot: 6, item_id: null, item_type: null, pinned_at: null },
  { slot: 7, item_id: null, item_type: null, pinned_at: null },
]);

let toastQueue = $state<UnlockedAchievement[]>([]);
let isLoading = $state<boolean>(false);
let isLoaded = $state<boolean>(false);
let loadPromise: Promise<void> | null = null;
let showcaseMutationQueue: Promise<void> = Promise.resolve();

function enqueueShowcaseMutation<T>(task: () => Promise<T>): Promise<T> {
  const run = showcaseMutationQueue.then(task, task);
  showcaseMutationQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function isValidShowcaseSlot(slot: number): boolean {
  return Number.isInteger(slot) && slot >= 1 && slot <= SHOWCASE_SLOT_COUNT;
}

function resolveShowcaseItemType(
  itemId: string,
  preferredType?: 'achievement' | 'advancement' | null,
): 'achievement' | 'advancement' | null {
  if (preferredType) return preferredType;
  if (achievementsMap.has(itemId)) return 'achievement';
  if (advancementsMap.has(itemId)) return 'advancement';
  return null;
}

function isTrophyUnlockedInStore(
  itemId: string,
  itemType: 'achievement' | 'advancement',
): boolean {
  if (itemType === 'achievement') {
    const ach = achievementsMap.get(itemId);
    return Boolean(ach && (ach.unlocked || ach.tier > 0));
  }
  const adv = advancementsMap.get(itemId);
  return Boolean(adv && adv.unlocked);
}

export async function loadAchievements(force = false): Promise<void> {
  if (isLoaded && !force) return;
  if (loadPromise && !force) return loadPromise;

  if (force) {
    isLoaded = false;
    achievementsMap.clear();
    advancementsMap.clear();
    trackingStateMap.clear();
    showcaseSlots = [
      { slot: 1, item_id: null, item_type: null, pinned_at: null },
      { slot: 2, item_id: null, item_type: null, pinned_at: null },
      { slot: 3, item_id: null, item_type: null, pinned_at: null },
      { slot: 4, item_id: null, item_type: null, pinned_at: null },
      { slot: 5, item_id: null, item_type: null, pinned_at: null },
      { slot: 6, item_id: null, item_type: null, pinned_at: null },
      { slot: 7, item_id: null, item_type: null, pinned_at: null },
    ];
    toastQueue = [];
  }

  loadPromise = (async () => {
    isLoading = true;
    try {
      // 1. Seed definitions in parallel if first load or forced
      if (!isLoaded || force) {
        const achievementSeeds: AchievementSeedDto[] = [];
        const advancementSeeds: AdvancementSeedDto[] = [];

        for (const def of ACHIEVEMENT_DEFINITIONS) {
          if (def.category === 'achievement') {
            achievementSeeds.push({
              achievement_id: def.id,
              category: def.category,
              target_value: def.tiers[def.tiers.length - 1]?.target ?? 1,
              tier: 0,
            });
          } else {
            advancementSeeds.push({
              advancement_id: def.id,
              category: def.category,
              rank: def.tiers[0]?.tier ?? 1,
            });
          }
        }

        await Promise.all([
          achievementApi.seed(achievementSeeds),
          advancementApi.seed(advancementSeeds),
        ]);
      }

      // 2. Fetch all separated domains + lazy gamification locales in parallel
      const [achList, advList, stateList, showcase] = await Promise.all([
        achievementApi.list(),
        advancementApi.list(),
        trackingStateApi.load(),
        trophyShowcaseApi.get(),
        ensureGamificationLocalesRegistered(),
      ]);

      // 3. Populate reactive SvelteMaps in place to preserve subscriptions
      if (force) {
        achievementsMap.clear();
        advancementsMap.clear();
        trackingStateMap.clear();
      }
      for (const item of achList) {
        if (getAchievementDefinition(item.achievement_id)) {
          achievementsMap.set(item.achievement_id, item);
        }
      }
      for (const item of advList) {
        if (getAchievementDefinition(item.advancement_id)) {
          advancementsMap.set(item.advancement_id, item);
        }
      }
      for (const item of stateList) {
        trackingStateMap.set(item.key, item);
      }

      if (showcase && showcase.length > 0) {
        showcaseSlots = normalizeShowcaseSlots(showcase).map((entry) => entry.raw);
      }

      // Self-heal any false-positive persisted advancement rows against canonical achievement state
      const nowIso = new SvelteDate().toISOString();
      const reconciled = reconcileAdvancementIntegrity(
        achievementsMap,
        advancementsMap,
        trackingStateMap,
        nowIso,
      );
      if (reconciled.advancementUpdates.length > 0) {
        await advancementApi.batchUpsert(reconciled.advancementUpdates);
        for (const upd of reconciled.advancementUpdates) {
          const existing = advancementsMap.get(upd.advancement_id);
          if (existing) {
            advancementsMap.set(upd.advancement_id, {
              ...existing,
              unlocked: upd.unlocked,
              unlocked_at: upd.unlocked_at,
              updated_at: nowIso,
            });
          }
        }
      }

      if (reconciled.revokedIds.length > 0 && showcaseSlots.length > 0) {
        const affectedSlots = showcaseSlots.filter(
          (s) => s.item_id !== null && reconciled.revokedIds.includes(s.item_id),
        );
        if (affectedSlots.length > 0) {
          await Promise.all(
            affectedSlots.map((s) => trophyShowcaseApi.set(s.slot, null, null)),
          );
          showcaseSlots = showcaseSlots.map((s) =>
            s.item_id !== null && reconciled.revokedIds.includes(s.item_id)
              ? { ...s, item_id: null, item_type: null, pinned_at: null }
              : s,
          );
        }
      }

      isLoaded = true;
    } catch (err) {
      console.error('Failed to load achievements & advancements:', err);
    } finally {
      isLoading = false;
      loadPromise = null;
    }
  })();

  return loadPromise;
}

export interface BatchUpdatePayload {
  achievementUpdates?: AchievementUpdateDto[];
  advancementUpdates?: AdvancementUpdateDto[];
  stateUpdates?: TrackingStateUpdateDto[];
  updates?: Array<{
    achievement_id: string;
    current_value: number;
    unlocked: boolean;
    unlocked_at: string | null;
    tier: number;
  }>;
}

export function applyAchievementUpdates(
  payloadOrUpdates: BatchUpdatePayload | AchievementUpdateDto[],
  unlocks?: UnlockedAchievement[],
): void {
  const now = new SvelteDate().toISOString();

  let achUpdates: AchievementUpdateDto[] = [];
  let advUpdates: AdvancementUpdateDto[] = [];
  let stateUpdates: TrackingStateUpdateDto[] = [];
  let directUnlocks: UnlockedAchievement[] = unlocks ?? [];

  if (Array.isArray(payloadOrUpdates)) {
    // Legacy call signature
    for (const u of payloadOrUpdates) {
      if (u.achievement_id.startsWith('_state_')) {
        stateUpdates.push({ key: u.achievement_id, value: u.current_value });
      } else {
        const existingAch = achievementsMap.get(u.achievement_id);
        if (existingAch) {
          achUpdates.push(u);
        } else {
          advUpdates.push({
            advancement_id: u.achievement_id,
            unlocked: u.unlocked,
            unlocked_at: u.unlocked_at,
          });
        }
      }
    }
  } else {
    achUpdates = payloadOrUpdates.achievementUpdates ?? [];
    advUpdates = payloadOrUpdates.advancementUpdates ?? [];
    stateUpdates = payloadOrUpdates.stateUpdates ?? [];
    if (!unlocks && 'newUnlocks' in payloadOrUpdates) {
      directUnlocks = (payloadOrUpdates as { newUnlocks?: UnlockedAchievement[] }).newUnlocks ?? [];
    }
  }

  // Update achievements map
  for (const u of achUpdates) {
    const existing = achievementsMap.get(u.achievement_id);
    if (existing) {
      achievementsMap.set(u.achievement_id, {
        ...existing,
        current_value: u.current_value,
        target_value: u.target_value ?? existing.target_value,
        unlocked: u.unlocked,
        unlocked_at: u.unlocked_at ?? existing.unlocked_at,
        tier: u.tier,
        updated_at: now,
      });
    }
  }

  // Update advancements map
  for (const u of advUpdates) {
    const existing = advancementsMap.get(u.advancement_id);
    if (existing) {
      advancementsMap.set(u.advancement_id, {
        ...existing,
        unlocked: u.unlocked,
        unlocked_at: u.unlocked ? (u.unlocked_at ?? existing.unlocked_at) : null,
        updated_at: now,
      });
    }
  }

  // Update tracking state map
  for (const s of stateUpdates) {
    trackingStateMap.set(s.key, {
      key: s.key,
      value: s.value,
      updated_at: now,
    });
  }

  if (directUnlocks.length > 0) {
    toastQueue = [...toastQueue, ...directUnlocks];
  }
}

export function dequeueToast(): UnlockedAchievement | null {
  if (toastQueue.length === 0) return null;
  const [first, ...rest] = toastQueue;
  toastQueue = rest;
  return first ?? null;
}

export async function setTrophyShowcase(
  slot: number,
  itemId: string | null,
  itemType?: 'achievement' | 'advancement' | null,
): Promise<boolean> {
  if (!isValidShowcaseSlot(slot)) return false;

  const resolvedType = itemId ? resolveShowcaseItemType(itemId, itemType) : null;
  if (itemId) {
    if (!resolvedType || !isTrophyUnlockedInStore(itemId, resolvedType)) {
      return false;
    }
  }

  return enqueueShowcaseMutation(async () => {
    try {
      await trophyShowcaseApi.set(slot, itemId, resolvedType);
      const updated = await trophyShowcaseApi.get();
      showcaseSlots = normalizeShowcaseSlots(updated).map((entry) => entry.raw);
      return true;
    } catch (err) {
      console.error('Failed to set trophy showcase:', err);
      return false;
    }
  });
}

export async function swapTrophyShowcaseSlots(
  fromSlot: number,
  toSlot: number,
): Promise<boolean> {
  if (!isValidShowcaseSlot(fromSlot) || !isValidShowcaseSlot(toSlot) || fromSlot === toSlot) {
    return false;
  }

  return enqueueShowcaseMutation(async () => {
    const normalized = normalizeShowcaseSlots(showcaseSlots);
    const fromEntry = normalized.find((s) => s.slot === fromSlot)?.raw;
    const toEntry = normalized.find((s) => s.slot === toSlot)?.raw;

    if (!fromEntry?.item_id) return false;
    const fromType = resolveShowcaseItemType(fromEntry.item_id, fromEntry.item_type);
    if (!fromType || !isTrophyUnlockedInStore(fromEntry.item_id, fromType)) {
      return false;
    }

    if (!toEntry?.item_id) {
      try {
        await trophyShowcaseApi.set(toSlot, fromEntry.item_id, fromType);
        const updated = await trophyShowcaseApi.get();
        showcaseSlots = normalizeShowcaseSlots(updated).map((entry) => entry.raw);
        return true;
      } catch (err) {
        console.error('Failed to move trophy showcase slot:', err);
        return false;
      }
    }

    const toType = resolveShowcaseItemType(toEntry.item_id, toEntry.item_type);
    if (!toType || !isTrophyUnlockedInStore(toEntry.item_id, toType)) {
      return false;
    }

    try {
      await trophyShowcaseApi.set(toSlot, fromEntry.item_id, fromType);
      try {
        await trophyShowcaseApi.set(fromSlot, toEntry.item_id, toType);
      } catch (innerErr) {
        // Atomic rollback on second-step failure so neither trophy is evicted
        await trophyShowcaseApi.set(fromSlot, fromEntry.item_id, fromType).catch(() => undefined);
        await trophyShowcaseApi.set(toSlot, toEntry.item_id, toType).catch(() => undefined);
        throw innerErr;
      }
      const updated = await trophyShowcaseApi.get();
      showcaseSlots = normalizeShowcaseSlots(updated).map((entry) => entry.raw);
      return true;
    } catch (err) {
      console.error('Failed to swap trophy showcase slots:', err);
      const refreshed = await trophyShowcaseApi.get().catch(() => null);
      if (refreshed) {
        showcaseSlots = normalizeShowcaseSlots(refreshed).map((entry) => entry.raw);
      }
      return false;
    }
  });
}

export function useAchievementStore() {
  const items = $derived.by<AchievementItem[]>(() => {
    const todayYmd = toLocalYmdInt();
    return ACHIEVEMENT_DEFINITIONS.map((def) => {
      const isAch = def.category === 'achievement';
      if (isAch) {
        const ach = achievementsMap.get(def.id) ?? {
          achievement_id: def.id,
          category: def.category,
          current_value: 0,
          target_value: def.tiers[def.tiers.length - 1]?.target ?? 1,
          tier: 0,
          unlocked: false,
          unlocked_at: null,
          updated_at: '',
        };
        return {
          definition: def,
          progress: ach,
          isUnlocked: ach.unlocked || ach.tier > 0,
          currentTier: ach.tier,
          itemType: 'achievement',
        };
      } else {
        const adv = advancementsMap.get(def.id) ?? {
          advancement_id: def.id,
          category: def.category,
          rank: def.tiers[0]?.tier ?? 1,
          unlocked: false,
          unlocked_at: null,
          updated_at: '',
        };
        const resolvedProgress = resolveAdvancementProgress(
          def,
          achievementsMap,
          advancementsMap,
          trackingStateMap,
          todayYmd,
        );
        return {
          definition: def,
          progress: {
            achievement_id: adv.advancement_id,
            category: adv.category,
            current_value: resolvedProgress.currentValue,
            target_value: resolvedProgress.targetValue,
            tier: adv.rank,
            unlocked: adv.unlocked,
            unlocked_at: adv.unlocked_at,
            updated_at: adv.updated_at,
          },
          isUnlocked: adv.unlocked,
          currentTier: adv.rank,
          itemType: 'advancement',
        };
      }
    });
  });

  const unlockedCount = $derived.by(() => {
    return items.filter((item) => item.isUnlocked).length;
  });

  const totalCount = $derived(ACHIEVEMENT_DEFINITIONS.length);

  const completionPercent = $derived.by(() => {
    if (totalCount === 0) return 0;
    return Math.round((unlockedCount / totalCount) * 100);
  });

  const latestUnlock = $derived.by<AchievementItem | null>(() => {
    const unlocked = items.filter((i) => i.progress.unlocked_at);
    if (unlocked.length === 0) return null;
    const sorted = [...unlocked].sort((a, b) => {
      const ta = new SvelteDate(a.progress.unlocked_at ?? 0).getTime();
      const tb = new SvelteDate(b.progress.unlocked_at ?? 0).getTime();
      return tb - ta;
    });
    return sorted[0] ?? null;
  });

  const showcaseItems = $derived.by(() => {
    return normalizeShowcaseSlots(showcaseSlots, items).map((entry) => ({
      slot: entry.slot,
      item: entry.item,
    }));
  });

  return {
    get achievements() {
      return achievementsMap;
    },
    get advancements() {
      return advancementsMap;
    },
    get trackingState() {
      return trackingStateMap;
    },
    get showcaseSlots() {
      return showcaseSlots;
    },
    get toastQueue() {
      return toastQueue;
    },
    get isLoading() {
      return isLoading;
    },
    get isLoaded() {
      return isLoaded;
    },
    get items() {
      return items;
    },
    get unlockedCount() {
      return unlockedCount;
    },
    get totalCount() {
      return totalCount;
    },
    get completionPercent() {
      return completionPercent;
    },
    get latestUnlock() {
      return latestUnlock;
    },
    get showcaseItems() {
      return showcaseItems;
    },
    loadAll: loadAchievements,
    applyUpdates: applyAchievementUpdates,
    dequeueToast,
    setShowcase: setTrophyShowcase,
    swapShowcase: swapTrophyShowcaseSlots,
  };
}

export function resetAchievementStore(): void {
  achievementsMap.clear();
  advancementsMap.clear();
  trackingStateMap.clear();
  showcaseSlots = [
    { slot: 1, item_id: null, item_type: null, pinned_at: null },
    { slot: 2, item_id: null, item_type: null, pinned_at: null },
    { slot: 3, item_id: null, item_type: null, pinned_at: null },
    { slot: 4, item_id: null, item_type: null, pinned_at: null },
    { slot: 5, item_id: null, item_type: null, pinned_at: null },
    { slot: 6, item_id: null, item_type: null, pinned_at: null },
    { slot: 7, item_id: null, item_type: null, pinned_at: null },
  ];
  toastQueue = [];
  isLoading = false;
  isLoaded = false;
  loadPromise = null;
}

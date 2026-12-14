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
 * Showcase Slot Logic (Stage 2 UNIX Pipeline)
 * Pure headless utility functions for trophy showcase slot normalization, queries,
 * and modal view-model projections.
 * Zero DOM/framework/store dependencies, deterministic, 100% testable.
 */

import {
  formatMissionDescription,
  type SpeedUnit,
} from '@/core/achievements';
import type { TrophyShowcaseDto } from '@/core/ipc/contracts';
import type {
  AchievementItem,
  PinSlotModalViewModel,
  ShowcasePickerItemViewModel,
  ShowcasePickerViewModel,
  ShowcaseSlotActionKind,
  ShowcaseSlotCardViewModel,
  ShowcaseSlotRowViewModel,
  TrophyGalleryCategory,
} from '../types/profile-ui.types';
import {
  resolveTrophyTierDetails,
  toShowcaseOccupantViewModel,
  type Translator,
} from './trophy-item-resolver';

export const SHOWCASE_SLOT_COUNT = 7;

export interface ShowcaseSlotDisplay {
  slot: number;
  itemId: string | null;
  itemType: 'achievement' | 'advancement' | null;
  currentItem: AchievementItem | null;
  isEmpty: boolean;
  isTargetItem: boolean;
}

export interface ShowcasePickerCriteria {
  query: string;
  category: TrophyGalleryCategory;
}

function buildUnlockedItemMap(
  allItems: readonly AchievementItem[],
): Map<string, AchievementItem> {
  const map = new Map<string, AchievementItem>();
  for (const item of allItems) {
    if (item.isUnlocked) {
      map.set(item.definition.id, item);
    }
  }
  return map;
}

/**
 * Normalizes showcase slots to strictly ordered 1..7 entries and strips dangling
 * references to missing or locked items so TrophyShowcase and counters never desync.
 */
export function normalizeShowcaseSlots(
  slots: readonly TrophyShowcaseDto[],
  allItems?: readonly AchievementItem[],
): Array<{ slot: number; item: AchievementItem | null; raw: TrophyShowcaseDto }> {
  const slotMap = new Map<number, TrophyShowcaseDto>();
  for (const s of slots) {
    if (Number.isInteger(s.slot) && s.slot >= 1 && s.slot <= SHOWCASE_SLOT_COUNT) {
      slotMap.set(s.slot, s);
    }
  }

  const itemMap = allItems ? buildUnlockedItemMap(allItems) : null;
  const seenItemIds = new Set<string>();
  const normalized: Array<{ slot: number; item: AchievementItem | null; raw: TrophyShowcaseDto }> = [];

  for (let slotNum = 1; slotNum <= SHOWCASE_SLOT_COUNT; slotNum++) {
    const raw = slotMap.get(slotNum) ?? {
      slot: slotNum,
      item_id: null,
      item_type: null,
      pinned_at: null,
    };

    let resolvedItem: AchievementItem | null = null;
    if (raw.item_id && !seenItemIds.has(raw.item_id)) {
      if (itemMap) {
        resolvedItem = itemMap.get(raw.item_id) ?? null;
      }
      if (!itemMap || resolvedItem !== null) {
        seenItemIds.add(raw.item_id);
      }
    }

    const sanitizedRaw: TrophyShowcaseDto = itemMap && resolvedItem === null
      ? { slot: slotNum, item_id: null, item_type: null, pinned_at: null }
      : { ...raw, slot: slotNum };

    normalized.push({
      slot: slotNum,
      item: resolvedItem,
      raw: sanitizedRaw,
    });
  }

  return normalized;
}

/**
 * Counts occupied showcase slots consistently across Profile Hub and Modals.
 */
export function countFilledShowcaseSlots(
  slots: readonly TrophyShowcaseDto[],
  allItems?: readonly AchievementItem[],
): number {
  const normalized = normalizeShowcaseSlots(slots, allItems);
  let count = 0;
  for (const entry of normalized) {
    if (allItems ? entry.item !== null : entry.raw.item_id !== null) {
      count++;
    }
  }
  return count;
}

/**
 * Returns the 1-based slot number where `itemId` is currently pinned, or null if not pinned.
 */
export function getPinnedSlot(slots: readonly TrophyShowcaseDto[], itemId: string): number | null {
  if (!itemId) return null;
  const match = slots.find((s) => s.item_id === itemId);
  return match ? match.slot : null;
}

/**
 * Checks whether an item is currently pinned in any showcase slot.
 */
export function isItemPinnedInShowcase(slots: readonly TrophyShowcaseDto[], itemId: string): boolean {
  return getPinnedSlot(slots, itemId) !== null;
}

/**
 * Creates an O(1) lookup dictionary of item_id -> slot number for all pinned slots.
 */
export function getPinnedItemsLookup(slots: readonly TrophyShowcaseDto[]): Record<string, number> {
  const lookup: Record<string, number> = {};
  for (const s of slots) {
    if (s.item_id && Number.isInteger(s.slot) && s.slot >= 1 && s.slot <= SHOWCASE_SLOT_COUNT) {
      lookup[s.item_id] = s.slot;
    }
  }
  return lookup;
}

/**
 * Returns the first available empty slot number (1-based), or null if all slots are occupied.
 */
export function getFirstEmptySlot(slots: readonly TrophyShowcaseDto[]): number | null {
  const normalized = normalizeShowcaseSlots(slots);
  const match = normalized.find((s) => !s.raw.item_id);
  return match ? match.slot : null;
}

/**
 * Resolves the exact semantic action for a slot row inside the Pin Slot Modal:
 * - unpin: item is already in this slot
 * - move: slot is empty and item is currently pinned in another slot
 * - place: slot is empty and item is not pinned anywhere
 * - swap: slot is occupied by another item AND target item is already pinned in another slot (2-way swap)
 * - replace: slot is occupied by another item AND target item is not pinned anywhere
 */
export function resolveSlotActionKind(
  isEmpty: boolean,
  isTargetItem: boolean,
  currentPinnedSlot: number | null,
): ShowcaseSlotActionKind {
  if (isTargetItem) return 'unpin';
  if (isEmpty) return currentPinnedSlot !== null ? 'move' : 'place';
  return currentPinnedSlot !== null ? 'swap' : 'replace';
}

/**
 * Constructs a normalized 7-slot display list for backward-compatible callers and modal logic.
 */
export function buildSlotDisplayList(
  slots: readonly TrophyShowcaseDto[],
  allItems: readonly AchievementItem[],
  targetItemId: string,
): ShowcaseSlotDisplay[] {
  const normalized = normalizeShowcaseSlots(slots, allItems);
  return normalized.map((entry) => {
    const itemId = entry.item ? entry.item.definition.id : null;
    return {
      slot: entry.slot,
      itemId,
      itemType: entry.item ? entry.item.itemType : null,
      currentItem: entry.item,
      isEmpty: entry.item === null,
      isTargetItem: itemId !== null && itemId === targetItemId,
    };
  });
}

/**
 * Builds the 7-slot card ViewModels consumed by TrophyShowcase.svelte.
 */
export function buildShowcaseSlotCards(
  slots: readonly TrophyShowcaseDto[],
  allItems: readonly AchievementItem[],
  t: Translator,
): ShowcaseSlotCardViewModel[] {
  const normalized = normalizeShowcaseSlots(slots, allItems);
  return normalized.map((entry) => ({
    slot: entry.slot,
    item: entry.item,
    occupant: entry.item ? toShowcaseOccupantViewModel(entry.item, t) : null,
  }));
}

/**
 * Builds the complete ViewModel for ShowcasePinSlotModal.svelte, showing every
 * slot's current occupant (title, category, tier/rank) and honest action semantics.
 */
export function buildPinSlotModalViewModel(
  slots: readonly TrophyShowcaseDto[],
  allItems: readonly AchievementItem[],
  targetItem: AchievementItem,
  t: Translator,
): PinSlotModalViewModel {
  const targetId = targetItem.definition.id;
  const normalized = normalizeShowcaseSlots(slots, allItems);
  const currentPinnedEntry = normalized.find(
    (entry) => entry.item?.definition.id === targetId,
  );
  const currentPinnedSlot = currentPinnedEntry ? currentPinnedEntry.slot : null;

  let occupiedCount = 0;
  const rows: ShowcaseSlotRowViewModel[] = normalized.map((entry) => {
    const isEmpty = entry.item === null;
    if (!isEmpty) occupiedCount++;
    const isTargetItem = entry.item?.definition.id === targetId;

    return {
      slot: entry.slot,
      isEmpty,
      isTargetItem,
      actionKind: resolveSlotActionKind(isEmpty, isTargetItem, currentPinnedSlot),
      occupant: entry.item ? toShowcaseOccupantViewModel(entry.item, t) : null,
    };
  });

  return {
    target: toShowcaseOccupantViewModel(targetItem, t),
    currentPinnedSlot,
    occupiedCount,
    totalSlots: SHOWCASE_SLOT_COUNT,
    isFull: occupiedCount >= SHOWCASE_SLOT_COUNT,
    rows,
  };
}

/**
 * Builds the complete ViewModel for ShowcasePickerDialog.svelte, exposing a 7-slot
 * summary switcher, current slot occupant details, and filtered unlocked trophies
 * annotated with any other slot they currently occupy.
 */
export function buildShowcasePickerViewModel(
  slots: readonly TrophyShowcaseDto[],
  allItems: readonly AchievementItem[],
  activeSlot: number,
  criteria: ShowcasePickerCriteria,
  speedUnit: SpeedUnit,
  t: Translator,
): ShowcasePickerViewModel {
  const clampedSlot =
    Number.isInteger(activeSlot) && activeSlot >= 1 && activeSlot <= SHOWCASE_SLOT_COUNT
      ? activeSlot
      : 1;

  const normalized = normalizeShowcaseSlots(slots, allItems);
  const pinnedByItemId = new Map<string, number>();
  let occupiedCount = 0;
  let activeOccupant = null;

  const slotsSummary: ShowcaseSlotRowViewModel[] = normalized.map((entry) => {
    const occupant = entry.item ? toShowcaseOccupantViewModel(entry.item, t) : null;
    if (entry.item) {
      occupiedCount++;
      pinnedByItemId.set(entry.item.definition.id, entry.slot);
    }
    if (entry.slot === clampedSlot) {
      activeOccupant = occupant;
    }

    return {
      slot: entry.slot,
      isEmpty: entry.item === null,
      isTargetItem: entry.slot === clampedSlot,
      actionKind: entry.item === null ? 'place' : 'replace',
      occupant,
    };
  });

  const normalizedQuery = criteria.query.trim().toLowerCase();
  const filteredItems: ShowcasePickerItemViewModel[] = [];

  for (const item of allItems) {
    if (!item.isUnlocked) continue;
    if (criteria.category !== 'all' && item.definition.category !== criteria.category) {
      continue;
    }

    const details = resolveTrophyTierDetails(item, t);
    const description = details.descriptionKey
      ? formatMissionDescription(t(details.descriptionKey), speedUnit)
      : '';

    if (normalizedQuery) {
      const matchesTitle = details.title.toLowerCase().includes(normalizedQuery);
      const matchesDesc = description.toLowerCase().includes(normalizedQuery);
      const matchesBadge = details.tierDisplay.badge.toLowerCase().includes(normalizedQuery);
      const matchesId = item.definition.id.toLowerCase().includes(normalizedQuery);
      if (!matchesTitle && !matchesDesc && !matchesBadge && !matchesId) {
        continue;
      }
    }

    const pinnedInSlot = pinnedByItemId.get(item.definition.id) ?? null;

    filteredItems.push({
      item,
      title: details.title,
      description,
      categoryLabel: t(details.categoryLabelKey),
      badgeText: details.tierDisplay.badge,
      accentColor: details.palette.accentColor,
      fillColor: details.palette.fillColor,
      activeTier: details.activeTier,
      pinnedInSlot,
      isPinnedInActiveSlot: pinnedInSlot === clampedSlot,
    });
  }

  return {
    activeSlot: clampedSlot,
    occupiedCount,
    totalSlots: SHOWCASE_SLOT_COUNT,
    slotsSummary,
    activeOccupant,
    filteredItems,
  };
}

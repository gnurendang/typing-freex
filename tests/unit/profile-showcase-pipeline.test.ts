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

import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACHIEVEMENT_DEFINITIONS } from '@/core/achievements';
import {
  achievementApi,
  advancementApi,
  resetMockStore,
  trophyShowcaseApi,
} from '@/core/ipc/client';
import type { TrophyShowcaseDto } from '@/core/ipc/contracts';
import type { AchievementItem } from '#lib/modules/profile/types/profile-ui.types.js';
import {
  resolveActiveTierDef,
  resolveTrophyTierDetails,
} from '#lib/modules/profile/logic/trophy-item-resolver.js';
import {
  buildPinSlotModalViewModel,
  buildShowcasePickerViewModel,
  buildShowcaseSlotCards,
  normalizeShowcaseSlots,
} from '#lib/modules/profile/logic/showcase-slot.logic.js';
import { resolveGalleryDifficultyTag } from '#lib/modules/profile/logic/trophy-card-presenter.js';
import {
  resetAchievementStore,
  useAchievementStore,
} from '#lib/modules/profile/stores/achievement.store.svelte.js';
import TrophyPinButton from '#lib/modules/profile/components/TrophyPinButton.svelte';
import TrophyCard from '#lib/modules/profile/components/TrophyCard.svelte';
import LazyTrophyCard from '#lib/modules/profile/components/LazyTrophyCard.svelte';
import TrophyShowcase from '#lib/modules/profile/components/TrophyShowcase.svelte';
import ShowcasePinSlotModal from '#lib/modules/profile/components/ShowcasePinSlotModal.svelte';
import ShowcasePickerDialog from '#lib/modules/profile/components/ShowcasePickerDialog.svelte';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

function getAchievementsByCategory(
  category: 'achievement' | 'advancement',
  count: number,
) {
  return ACHIEVEMENT_DEFINITIONS.filter((d) => d.category === category).slice(0, count);
}

function makeItem(id: string, overrides?: Partial<AchievementItem>): AchievementItem {
  const def = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === id) ?? ACHIEVEMENT_DEFINITIONS[0]!;
  return {
    definition: def,
    progress: {
      achievement_id: def.id,
      category: def.category,
      current_value: 100,
      target_value: def.tiers[0]?.target ?? 1,
      tier: 1,
      unlocked: true,
      unlocked_at: '2026-12-01T10:00:00Z',
      updated_at: '2026-12-01T10:00:00Z',
    },
    isUnlocked: true,
    currentTier: 1,
    itemType: def.category,
    ...overrides,
  };
}

describe('Profile Showcase & Card Pin UNIX Pipeline', () => {
  const i18n = useI18n();

  afterEach(() => {
    cleanup();
    resetAchievementStore();
    resetMockStore();
    i18n.setLocale('en');
  });

  it('resolves Grandmaster overflow tiers without falling back to Tier 1 Bronze', () => {
    i18n.setLocale('en');
    const achDef = getAchievementsByCategory('achievement', 1)[0]!;
    const lastTier = achDef.tiers[achDef.tiers.length - 1]!;
    const gmItem = makeItem(achDef.id, { currentTier: achDef.tiers.length + 2 });

    const resolvedTier = resolveActiveTierDef(gmItem);
    expect(resolvedTier.tier).toBe(lastTier.tier);

    const details = resolveTrophyTierDetails(gmItem, i18n.t);
    expect(details.tierDisplay.badge).toContain('5★ +2');
    expect(details.title).toBe(i18n.t(lastTier.labelKey));
  });

  it('normalizes showcase slots and computes honest Place/Move/Replace/Swap/Remove actions', () => {
    i18n.setLocale('en');
    const [achA, achB] = getAchievementsByCategory('achievement', 2);
    const [advC] = getAchievementsByCategory('advancement', 1);
    const itemA = makeItem(achA!.id, { currentTier: 2 });
    const itemB = makeItem(achB!.id, { currentTier: 1 });
    const itemC = makeItem(advC!.id, { currentTier: 1 });
    const lockedItem = makeItem(getAchievementsByCategory('achievement', 3)[2]!.id, {
      isUnlocked: false,
      currentTier: 0,
    });

    // Out-of-order + dangling locked entry must normalize to 1..7 cleanly
    const messySlots: TrophyShowcaseDto[] = [
      { slot: 4, item_id: lockedItem.definition.id, item_type: 'achievement', pinned_at: '2026-12-01' },
      { slot: 2, item_id: itemB.definition.id, item_type: 'achievement', pinned_at: '2026-12-01' },
      { slot: 1, item_id: itemA.definition.id, item_type: 'achievement', pinned_at: '2026-12-01' },
    ];
    const normalized = normalizeShowcaseSlots(messySlots, [itemA, itemB, itemC, lockedItem]);
    expect(normalized).toHaveLength(7);
    expect(normalized[0]?.item?.definition.id).toBe(itemA.definition.id);
    expect(normalized[1]?.item?.definition.id).toBe(itemB.definition.id);
    expect(normalized[3]?.item).toBeNull();

    // Case 1: Target itemA is already pinned in Slot 1 -> Slot 1: unpin, Slot 2 (occupied): swap, Slot 3 (empty): move
    const modalPinnedVm = buildPinSlotModalViewModel(
      messySlots,
      [itemA, itemB, itemC],
      itemA,
      i18n.t,
    );
    expect(modalPinnedVm.occupiedCount).toBe(2);
    expect(modalPinnedVm.currentPinnedSlot).toBe(1);
    expect(modalPinnedVm.rows[0]?.actionKind).toBe('unpin');
    expect(modalPinnedVm.rows[1]?.actionKind).toBe('swap');
    expect(modalPinnedVm.rows[2]?.actionKind).toBe('move');

    // Case 2: Target itemC is NOT pinned anywhere -> Slot 1 (occupied): replace, Slot 3 (empty): place
    const modalUnpinnedVm = buildPinSlotModalViewModel(
      messySlots,
      [itemA, itemB, itemC],
      itemC,
      i18n.t,
    );
    expect(modalUnpinnedVm.currentPinnedSlot).toBeNull();
    expect(modalUnpinnedVm.rows[0]?.actionKind).toBe('replace');
    expect(modalUnpinnedVm.rows[2]?.actionKind).toBe('place');

    // Case 3: Showcase cards & picker view model reflect all 7 slots accurately
    const cards = buildShowcaseSlotCards(messySlots, [itemA, itemB, itemC], i18n.t);
    expect(cards[0]?.occupant?.id).toBe(itemA.definition.id);
    expect(cards[3]?.occupant).toBeNull();

    const pickerVm = buildShowcasePickerViewModel(
      messySlots,
      [itemA, itemB, itemC],
      2,
      { query: '', category: 'all' },
      'wpm',
      i18n.t,
    );
    expect(pickerVm.activeSlot).toBe(2);
    expect(pickerVm.activeOccupant?.id).toBe(itemB.definition.id);
    expect(pickerVm.occupiedCount).toBe(2);
    const pickerEntryA = pickerVm.filteredItems.find((e) => e.item.definition.id === itemA.definition.id);
    expect(pickerEntryA?.pinnedInSlot).toBe(1);
    expect(pickerEntryA?.isPinnedInActiveSlot).toBe(false);
  });

  it('performs true 2-way showcase swap and rolls back cleanly on IPC error', async () => {
    resetMockStore();
    const [achA, achB] = getAchievementsByCategory('achievement', 2);

    await achievementApi.seed([
      { achievement_id: achA!.id, category: 'achievement', target_value: 10, tier: 0 },
      { achievement_id: achB!.id, category: 'achievement', target_value: 10, tier: 0 },
    ]);
    await achievementApi.batchUpsert([
      {
        achievement_id: achA!.id,
        current_value: 10,
        target_value: 10,
        tier: 1,
        unlocked: true,
        unlocked_at: '2026-12-01T10:00:00Z',
      },
      {
        achievement_id: achB!.id,
        current_value: 10,
        target_value: 10,
        tier: 1,
        unlocked: true,
        unlocked_at: '2026-12-01T10:00:00Z',
      },
    ]);
    await advancementApi.seed([]);

    const store = useAchievementStore();
    await store.loadAll(true);

    expect(await store.setShowcase(1, achA!.id, 'achievement')).toBe(true);
    expect(await store.setShowcase(3, achB!.id, 'achievement')).toBe(true);

    // Invalid slot or locked trophy rejected cleanly
    expect(await store.setShowcase(0, achA!.id, 'achievement')).toBe(false);
    expect(await store.setShowcase(8, achA!.id, 'achievement')).toBe(false);

    // True swap Slot 1 <-> Slot 3: neither item is lost
    expect(await store.swapShowcase(1, 3)).toBe(true);
    expect(store.showcaseSlots.find((s) => s.slot === 1)?.item_id).toBe(achB!.id);
    expect(store.showcaseSlots.find((s) => s.slot === 3)?.item_id).toBe(achA!.id);

    // Rollback on failure during second IPC call
    const originalSet = trophyShowcaseApi.set;
    let callCount = 0;
    const setSpy = vi.spyOn(trophyShowcaseApi, 'set').mockImplementation(async (slot, id, type) => {
      callCount++;
      if (callCount === 2) {
        throw new Error('Simulated IPC write error');
      }
      return originalSet(slot, id, type);
    });

    expect(await store.swapShowcase(1, 3)).toBe(false);
    setSpy.mockRestore();

    expect(store.showcaseSlots.find((s) => s.slot === 1)?.item_id).toBe(achB!.id);
    expect(store.showcaseSlots.find((s) => s.slot === 3)?.item_id).toBe(achA!.id);
  });

  it('renders TrophyPinButton, TrophyCard, and LazyTrophyCard cleanly without layout bloat or size shifts', async () => {
    i18n.setLocale('en');
    const onclick = vi.fn();

    const { getByRole, rerender } = render(TrophyPinButton, {
      isPinned: false,
      pinnedSlot: null,
      onclick,
    });
    const unpinnedBtn = getByRole('button', { name: 'Pin to Showcase' });
    expect(unpinnedBtn.className).toContain('min-h-[44px]');
    expect(unpinnedBtn.className).toContain('w-11 h-11');
    expect(unpinnedBtn.className).not.toContain('bg-tt-primary text-white');
    expect(unpinnedBtn.getAttribute('aria-pressed')).toBe('false');

    await rerender({ isPinned: true, pinnedSlot: 2, onclick });
    const pinnedBtn = getByRole('button', { name: 'Unpin' });
    expect(pinnedBtn.className).toContain('w-11 h-11');
    expect(pinnedBtn.className).not.toContain('bg-tt-primary text-white');
    expect(pinnedBtn.getAttribute('aria-pressed')).toBe('true');
    expect(pinnedBtn.getAttribute('title')).toContain('Slot 2');
    cleanup();

    const item = makeItem('expert_zero_backspace');
    const { container: cardContainer } = render(TrophyCard, {
      item,
      isPinned: true,
      pinnedSlot: 2,
      onPin: vi.fn(),
      onViewLadder: vi.fn(),
    });
    const headerRow = cardContainer.querySelector('article > div');
    expect(headerRow?.className).toContain('min-h-[64px]');
    expect(headerRow?.className).not.toContain('flex-wrap');
    cleanup();

    const diffTag = resolveGalleryDifficultyTag(item.definition);
    const { container: lazyContainer, getByRole: getLazyRole } = render(LazyTrophyCard, {
      item,
      isPinned: false,
      pinnedSlot: null,
      difficultyTag: diffTag,
      tierMeta: { accentColor: '#22d3ee', fillColor: '#0891b2', name: 'diamond' },
      tierDisplay: { title: 'Diamond I', badge: 'Diamond I' },
      title: 'Expert Untraced',
      onPin: vi.fn(),
    });
    const lazyPin = getLazyRole('button', { name: 'Pin to Showcase' });
    expect(lazyPin.className).toContain('min-h-[44px]');
    expect(lazyPin.className).toContain('absolute top-1.5 right-1.5');
    expect(lazyContainer.innerHTML).not.toContain('min-h-[40px]');
  });

  it('renders ShowcasePinSlotModal and ShowcasePickerDialog with full slot visibility and zero empty-unpin bug', async () => {
    i18n.setLocale('en');
    resetMockStore();
    const [achA, achB] = getAchievementsByCategory('achievement', 2);

    await achievementApi.seed([
      { achievement_id: achA!.id, category: 'achievement', target_value: 10, tier: 0 },
      { achievement_id: achB!.id, category: 'achievement', target_value: 10, tier: 0 },
    ]);
    await achievementApi.batchUpsert([
      {
        achievement_id: achA!.id,
        current_value: 10,
        target_value: 10,
        tier: 1,
        unlocked: true,
        unlocked_at: '2026-12-01T10:00:00Z',
      },
      {
        achievement_id: achB!.id,
        current_value: 10,
        target_value: 10,
        tier: 1,
        unlocked: true,
        unlocked_at: '2026-12-01T10:00:00Z',
      },
    ]);
    await advancementApi.seed([]);

    const store = useAchievementStore();
    await store.loadAll(true);
    await store.setShowcase(1, achA!.id, 'achievement');
    await store.setShowcase(2, achB!.id, 'achievement');

    const { container: showcaseEl } = render(TrophyShowcase);
    const occupiedCard = showcaseEl.querySelector('.showcase-slot-item button');
    expect(occupiedCard?.querySelector('span[aria-hidden="true"]')).toBeNull();
    cleanup();

    const itemA = store.items.find((i) => i.definition.id === achA!.id)!;
    const onclosePin = vi.fn();
    const { getByRole, getAllByRole } = render(ShowcasePinSlotModal, {
      opened: true,
      item: itemA,
      onclose: onclosePin,
    });

    const pinDialog = getByRole('dialog');
    expect(pinDialog.textContent).toContain('2 / 7 Slots Filled');
    expect(pinDialog.textContent).toContain('Slot 1');
    expect(pinDialog.textContent).toContain('Slot 2');
    expect(pinDialog.innerHTML).not.toContain('truncate');
    expect(getByRole('button', { name: 'Remove' })).toBeTruthy();
    expect(getByRole('button', { name: 'Swap' })).toBeTruthy();
    expect(getAllByRole('button', { name: 'Move Here' })).toHaveLength(5);

    await fireEvent.click(getByRole('button', { name: 'Swap' }));
    await vi.waitFor(() => {
      expect(store.showcaseSlots.find((s) => s.slot === 1)?.item_id).toBe(achB!.id);
      expect(store.showcaseSlots.find((s) => s.slot === 2)?.item_id).toBe(achA!.id);
      expect(onclosePin).toHaveBeenCalledTimes(1);
    });
    cleanup();

    // Open ShowcasePickerDialog on empty Slot 4: Remove button MUST NOT appear
    const { getByRole: getPickerRole, queryByRole: queryPickerRole } = render(ShowcasePickerDialog, {
      opened: true,
      slot: 4,
      onclose: vi.fn(),
    });
    expect(queryPickerRole('button', { name: 'Remove' })).toBeNull();
    const pickerDialog = getPickerRole('dialog');
    expect(pickerDialog.textContent).toContain('2 / 7 Slots Filled');
    expect(pickerDialog.textContent).toContain('In Slot 1');
    expect(pickerDialog.textContent).toContain('In Slot 2');

    // Switch to occupied Slot 1 inside the picker -> Remove button appears with Slot 1's occupant
    const slot1Tab = pickerDialog.querySelectorAll('[role="group"] button')[0] as HTMLButtonElement;
    await fireEvent.click(slot1Tab);
    expect(queryPickerRole('button', { name: 'Remove' })).toBeTruthy();
  });
});

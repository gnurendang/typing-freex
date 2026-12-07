<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  /**
   * Showcase Pin Slot Modal (Stage 4 UNIX Pipeline)
   * Assigns an unlocked trophy to one of the 7 showcase slots.
   * Flat summary header, >= 13px typography, zero hardcoded hex/red-500, >= 44px controls.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBadge, AppDialog } from '#lib/shared/ui/index.js';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import type { AchievementItem } from '../types/profile-ui.types';
  import {
    buildSlotDisplayList,
    getPinnedSlot,
  } from '../logic/showcase-slot.logic';
  import TrophyIcon from './TrophyIcon.svelte';
  import { formatTierDisplay, getTierMeta } from '@/core/achievements/tier-system';
  import { formatAdvancementDisplay, getAdvancementRankMeta } from '@/core/achievements/advancement-rank';
  import { ArrowsClockwise, Plus, PushPin, Trash } from 'phosphor-svelte';

  interface Props {
    opened: boolean;
    item: AchievementItem | null;
    onclose: () => void;
  }

  let { opened, item, onclose }: Props = $props();

  const { t } = useI18n();
  const achievementStore = useAchievementStore();

  let isSubmitting = $state(false);

  const isAdvancement = $derived(item?.definition.category === 'advancement');
  const activeTier = $derived(
    isAdvancement
      ? (item?.definition.tiers[0]?.tier ?? 1)
      : (item?.currentTier ?? 1),
  );

  const targetTierMeta = $derived(
    isAdvancement ? getAdvancementRankMeta(activeTier) : getTierMeta(activeTier),
  );

  const targetTierDisplay = $derived.by(() => {
    if (!item) return { title: '', badge: '' };
    return isAdvancement
      ? formatAdvancementDisplay(activeTier, t)
      : formatTierDisplay(activeTier, t);
  });

  const targetTitle = $derived.by(() => {
    if (!item) return '';
    const def = item.definition;
    const tierDef = isAdvancement
      ? def.tiers[0]
      : (def.tiers.find((td) => td.tier === item.currentTier) ?? def.tiers[0]);
    return tierDef?.labelKey ? t(tierDef.labelKey) : def.id;
  });

  const currentPinnedSlot = $derived.by(() => {
    if (!item) return null;
    return getPinnedSlot(achievementStore.showcaseSlots, item.definition.id);
  });

  const slotsList = $derived.by(() => {
    if (!item) return [];
    return buildSlotDisplayList(
      achievementStore.showcaseSlots,
      achievementStore.items,
      item.definition.id,
    );
  });

  async function handleAssignSlot(slotNumber: number) {
    if (!item || isSubmitting) return;
    isSubmitting = true;
    try {
      await achievementStore.setShowcase(slotNumber, item.definition.id, item.itemType);
      onclose();
    } finally {
      isSubmitting = false;
    }
  }

  async function handleUnpin(slotNumber: number) {
    if (isSubmitting) return;
    isSubmitting = true;
    try {
      await achievementStore.setShowcase(slotNumber, null);
      onclose();
    } finally {
      isSubmitting = false;
    }
  }

  function getSlotItemTitle(slotItem: AchievementItem | null): string {
    if (!slotItem) return '';
    const isAdv = slotItem.definition.category === 'advancement';
    const tierDef = isAdv
      ? slotItem.definition.tiers[0]
      : (slotItem.definition.tiers.find((td) => td.tier === slotItem.currentTier) ?? slotItem.definition.tiers[0]);
    return tierDef?.labelKey ? t(tierDef.labelKey) : slotItem.definition.id;
  }
</script>

<AppDialog
  {opened}
  size="lg"
  title={t('achievements.selectSlotTitle')}
  showCloseButton={true}
  onbackdropClick={() => {
    if (!isSubmitting) onclose();
  }}
>
  {#if item}
    <div class="flex flex-col gap-4 py-1 select-none">
      <!-- Flat Target Trophy Summary Banner -->
      <div class="flex items-center gap-3.5 pb-3.5 border-b border-tt-separator/40">
        <div class="shrink-0 flex items-center justify-center">
          <TrophyIcon
            uniqueId={item.definition.id}
            icon={item.definition.icon}
            tier={activeTier}
            shape={item.definition.trophyShape}
            advancementShape={item.definition.advancementShape}
            category={item.definition.category}
            unlocked={item.isUnlocked}
            size="md"
          />
        </div>

        <div class="min-w-0 flex-1 flex flex-col gap-1">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="text-sm font-bold text-tt-text leading-snug">
              {targetTitle}
            </span>
            <AppBadge
              variant="custom"
              size="md"
              accentColor={targetTierMeta.accentColor}
              fillColor={targetTierMeta.fillColor}
            >
              {targetTierDisplay.badge}
            </AppBadge>
          </div>

          <p class="text-[0.8125rem] text-tt-text-secondary">
            {#if currentPinnedSlot !== null}
              <span class="text-tt-primary font-semibold">
                {t('achievements.currentlyPinnedIn', { slot: currentPinnedSlot })}
              </span>
            {:else}
              <span>{t('achievements.selectSlotHint')}</span>
            {/if}
          </p>
        </div>
      </div>

      <!-- 7 Showcase Slots Interactive List -->
      <div class="flex flex-col gap-2 max-h-[50vh] overflow-y-auto pr-1">
        {#each slotsList as slotData (slotData.slot)}
          {@const isThisItem = slotData.isTargetItem}
          {@const isEmpty = slotData.isEmpty}
          {@const slotItem = slotData.currentItem}
          {@const slotTitle = getSlotItemTitle(slotItem)}
          {@const isSlotAdv = slotItem?.definition.category === 'advancement'}
          {@const slotTier = isSlotAdv ? (slotItem?.definition.tiers[0]?.tier ?? 1) : (slotItem?.currentTier ?? 1)}

          <div
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl border motion-safe:transition-colors duration-150 {isThisItem
              ? 'bg-tt-surface-2 border-tt-primary'
              : isEmpty
                ? 'bg-tt-surface/60 border-dashed border-tt-separator/55 hover:border-tt-primary/60'
                : 'bg-tt-surface border-tt-separator/45 hover:bg-tt-surface-2/60'}"
          >
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <div
                class="w-8 h-8 rounded-lg flex items-center justify-center text-[0.8125rem] font-bold tabular-nums shrink-0 {isThisItem
                  ? 'bg-tt-primary text-white'
                  : 'bg-tt-surface-2 text-tt-text-secondary'}"
              >
                {slotData.slot}
              </div>

              <div class="shrink-0 flex items-center justify-center">
                {#if isEmpty}
                  <div class="w-8 h-8 rounded-lg border border-dashed border-tt-separator flex items-center justify-center text-tt-text-secondary">
                    <Plus class="w-4 h-4" aria-hidden="true" />
                  </div>
                {:else if slotItem}
                  <TrophyIcon
                    uniqueId={`pin-slot-${slotData.slot}-${slotItem.definition.id}`}
                    icon={slotItem.definition.icon}
                    tier={slotTier}
                    shape={slotItem.definition.trophyShape}
                    advancementShape={slotItem.definition.advancementShape}
                    category={slotItem.definition.category}
                    unlocked={true}
                    size="sm"
                  />
                {/if}
              </div>

              <div class="min-w-0 flex-1">
                <span class="block text-[0.8125rem] font-bold truncate {isThisItem ? 'text-tt-primary' : 'text-tt-text'}">
                  {#if isEmpty}
                    {t('achievements.showcaseEmpty')}
                  {:else}
                    {slotTitle}
                  {/if}
                </span>
                <span class="block text-[0.8125rem] text-tt-text-secondary font-medium tabular-nums">
                  {t('achievements.slotLabel', { slot: slotData.slot })}
                  {#if isThisItem}
                    · <span class="text-tt-primary font-semibold">{t('achievements.currentlyPinnedBadge')}</span>
                  {/if}
                </span>
              </div>
            </div>

            <div class="shrink-0 flex items-center gap-1.5">
              {#if isThisItem}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => handleUnpin(slotData.slot)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold flex items-center gap-1.5 text-status-red bg-tt-surface hover:bg-tt-surface-3 border border-tt-separator/45 motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-50"
                  title={t('achievements.unpinFromShowcase')}
                >
                  <Trash class="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('achievements.unpinSlot')}</span>
                </button>
              {:else if isEmpty}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => handleAssignSlot(slotData.slot)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold flex items-center gap-1.5 bg-tt-primary hover:brightness-105 text-white motion-safe:transition-opacity duration-150 cursor-pointer disabled:opacity-50"
                >
                  <PushPin class="w-4 h-4 fill-current shrink-0" aria-hidden="true" />
                  <span>{t('achievements.placeInSlot')}</span>
                </button>
              {:else}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => handleAssignSlot(slotData.slot)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold flex items-center gap-1.5 bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text border border-tt-separator/45 motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-50"
                  title={t('achievements.swapWithSlot')}
                >
                  <ArrowsClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('achievements.swapWithSlot')}</span>
                </button>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  {#snippet buttonsSlot()}
    <div class="flex items-center justify-end w-full">
      <button
        type="button"
        disabled={isSubmitting}
        class="min-h-[44px] px-4 py-2 rounded-xl text-[0.8125rem] font-semibold hover:bg-tt-surface-2 text-tt-text cursor-pointer motion-safe:transition-colors duration-150 disabled:opacity-50"
        onclick={onclose}
      >
        {t('common.cancel')}
      </button>
    </div>
  {/snippet}
</AppDialog>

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
   * Showcase Pin Slot Modal (Stage 5 UNIX Pipeline)
   * Displays the target trophy and a flat 1px-divided list of all 7 showcase slots,
   * clearly showing each slot's current occupant (title, category, tier/rank) and
   * supporting Place, Move, Replace, True 2-Way Swap, and Remove without truncation.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBadge, AppDialog } from '#lib/shared/ui/index.js';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import type { AchievementItem, ShowcaseSlotRowViewModel } from '../types/profile-ui.types';
  import { buildPinSlotModalViewModel } from '../logic/showcase-slot.logic';
  import TrophyIcon from './TrophyIcon.svelte';
  import { ArrowsClockwise, ArrowRight, Plus, PushPin, Trash } from 'phosphor-svelte';

  interface Props {
    opened: boolean;
    item: AchievementItem | null;
    onclose: () => void;
  }

  let { opened, item, onclose }: Props = $props();

  const { t } = useI18n();
  const achievementStore = useAchievementStore();

  let isSubmitting = $state(false);
  let actionError = $state<string | null>(null);

  $effect(() => {
    void opened;
    void item?.definition.id;
    actionError = null;
  });

  const liveItem = $derived.by(() => {
    if (!item) return null;
    return achievementStore.items.find((i) => i.definition.id === item.definition.id) ?? item;
  });

  const vm = $derived.by(() => {
    if (!liveItem) return null;
    return buildPinSlotModalViewModel(
      achievementStore.showcaseSlots,
      achievementStore.items,
      liveItem,
      t,
    );
  });

  async function executeRowAction(row: ShowcaseSlotRowViewModel) {
    if (!vm || isSubmitting) return;
    isSubmitting = true;
    actionError = null;

    try {
      let ok = false;
      if (row.actionKind === 'unpin') {
        ok = await achievementStore.setShowcase(row.slot, null);
      } else if (row.actionKind === 'swap' && vm.currentPinnedSlot !== null) {
        ok = await achievementStore.swapShowcase(vm.currentPinnedSlot, row.slot);
      } else {
        ok = await achievementStore.setShowcase(
          row.slot,
          vm.target.id,
          vm.target.itemType,
        );
      }

      if (ok) {
        onclose();
      } else {
        actionError = t('achievements.showcaseUpdateFailed');
      }
    } catch {
      actionError = t('achievements.showcaseUpdateFailed');
    } finally {
      isSubmitting = false;
    }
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
  {#if vm}
    <div class="flex flex-col gap-4 py-1 select-none">
      <!-- Flat Target Trophy Summary Banner -->
      <div class="flex items-start gap-3.5 pb-3.5 border-b border-tt-separator/40">
        <div class="shrink-0 flex items-center justify-center pt-0.5">
          <TrophyIcon
            uniqueId={`pin-target-${vm.target.id}`}
            icon={vm.target.icon}
            tier={vm.target.activeTier}
            shape={vm.target.trophyShape}
            advancementShape={vm.target.advancementShape}
            category={vm.target.category}
            unlocked={true}
            size="md"
          />
        </div>

        <div class="min-w-0 flex-1 flex flex-col gap-1">
          <div class="flex items-start justify-between gap-2 flex-wrap">
            <div class="flex items-center gap-2 flex-wrap min-w-0">
              <span class="text-sm font-bold text-tt-text leading-snug">
                {vm.target.title}
              </span>
              <AppBadge
                variant="custom"
                size="md"
                accentColor={vm.target.accentColor}
                fillColor={vm.target.fillColor}
              >
                {vm.target.badgeText}
              </AppBadge>
            </div>

            <span class="text-[0.8125rem] font-semibold tabular-nums text-tt-text-secondary shrink-0">
              {t('achievements.showcaseSlotsOverview', {
                occupied: vm.occupiedCount,
                total: vm.totalSlots,
              })}
            </span>
          </div>

          <p class="text-[0.8125rem] text-tt-text-secondary leading-snug m-0">
            <span>{vm.target.categoryLabel}</span>
            <span> · </span>
            {#if vm.currentPinnedSlot !== null}
              <span class="text-tt-primary font-semibold">
                {t('achievements.currentlyPinnedIn', { slot: vm.currentPinnedSlot })}
              </span>
            {:else if vm.isFull}
              <span>{t('achievements.showcaseAllFullHint')}</span>
            {:else}
              <span>{t('achievements.selectSlotHint')}</span>
            {/if}
          </p>
        </div>
      </div>

      {#if actionError}
        <div
          role="alert"
          class="px-3.5 py-2.5 rounded-xl bg-tt-surface-2 border-l-[3px] border-l-status-red text-[0.8125rem] font-medium text-status-red"
        >
          {actionError}
        </div>
      {/if}

      <!-- Flat 1px-Divided 7-Slot List (Zero Nested Card Cages, Full Titles) -->
      <div class="rounded-xl border border-tt-separator/45 bg-tt-surface divide-y divide-tt-separator/35 max-h-[52vh] overflow-y-auto">
        {#each vm.rows as row (row.slot)}
          {@const occ = row.occupant}
          <div
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3.5 py-3 motion-safe:transition-colors duration-150 {row.isTargetItem
              ? 'bg-tt-surface-2/85'
              : 'hover:bg-tt-surface-2/40'}"
          >
            <div class="flex items-center gap-3 min-w-0 flex-1">
              <span
                class="w-7 h-7 rounded-lg flex items-center justify-center text-[0.8125rem] font-bold tabular-nums shrink-0 {row.isTargetItem
                  ? 'bg-tt-primary text-white'
                  : 'bg-tt-surface-2 text-tt-text-secondary'}"
              >
                {row.slot}
              </span>

              <div class="shrink-0 flex items-center justify-center">
                {#if occ}
                  <TrophyIcon
                    uniqueId={`pin-slot-${row.slot}-${occ.id}`}
                    icon={occ.icon}
                    tier={occ.activeTier}
                    shape={occ.trophyShape}
                    advancementShape={occ.advancementShape}
                    category={occ.category}
                    unlocked={true}
                    size="sm"
                  />
                {:else}
                  <div
                    class="w-8 h-8 rounded-lg bg-tt-surface-2/70 flex items-center justify-center text-tt-text-secondary"
                    aria-hidden="true"
                  >
                    <Plus class="w-4 h-4" />
                  </div>
                {/if}
              </div>

              <div class="min-w-0 flex-1 flex flex-col gap-0.5">
                {#if occ}
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="text-[0.8125rem] font-bold leading-snug {row.isTargetItem ? 'text-tt-primary' : 'text-tt-text'}">
                      {occ.title}
                    </span>
                    {#if row.isTargetItem}
                      <span class="text-[0.8125rem] font-semibold text-tt-primary">
                        · {t('achievements.currentlyPinnedBadge')}
                      </span>
                    {/if}
                  </div>
                  <span class="text-[0.8125rem] text-tt-text-secondary font-medium tabular-nums leading-snug">
                    {t('achievements.slotLabel', { slot: row.slot })} · {occ.categoryLabel} · {occ.badgeText}
                  </span>
                {:else}
                  <span class="text-[0.8125rem] font-semibold text-tt-text-secondary leading-snug">
                    {t('achievements.slotEmptyState')}
                  </span>
                  <span class="text-[0.8125rem] text-tt-text-secondary tabular-nums leading-snug">
                    {t('achievements.slotLabel', { slot: row.slot })}
                  </span>
                {/if}
              </div>
            </div>

            <div class="shrink-0 flex items-center justify-end">
              {#if row.actionKind === 'unpin'}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => executeRowAction(row)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 text-status-red bg-tt-surface-2 hover:bg-tt-surface-3 motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-50"
                >
                  <Trash class="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('achievements.unpinSlot')}</span>
                </button>
              {:else if row.actionKind === 'place'}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => executeRowAction(row)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 bg-tt-primary hover:brightness-105 text-white motion-safe:transition-opacity duration-150 cursor-pointer disabled:opacity-50"
                >
                  <PushPin class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
                  <span>{t('achievements.placeInSlot')}</span>
                </button>
              {:else if row.actionKind === 'move'}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => executeRowAction(row)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-50"
                >
                  <ArrowRight class="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('achievements.moveToSlot')}</span>
                </button>
              {:else if row.actionKind === 'swap'}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => executeRowAction(row)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-50"
                >
                  <ArrowsClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('achievements.swapWithSlot')}</span>
                </button>
              {:else}
                <button
                  type="button"
                  disabled={isSubmitting}
                  onclick={() => executeRowAction(row)}
                  class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center gap-1.5 bg-tt-surface-2 hover:bg-tt-surface-3 text-tt-text motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-50"
                >
                  <ArrowsClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t('achievements.replaceButton')}</span>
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
        onclick={() => {
          if (!isSubmitting) onclose();
        }}
      >
        {t('common.cancel')}
      </button>
    </div>
  {/snippet}
</AppDialog>

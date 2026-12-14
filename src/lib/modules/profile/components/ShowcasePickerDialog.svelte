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
   * Showcase Picker Dialog (Stage 5 UNIX Pipeline)
   * Opens from TrophyShowcase (1..7) with a connected 7-slot switcher, flat active-slot
   * inspector (Remove shown only when occupied), search & category filter, and
   * conflict-transparent unlocked trophy selection (with True Swap support).
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import {
    AppBadge,
    AppDialog,
    AppSearchbar,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import type {
    ShowcasePickerItemViewModel,
    TrophyGalleryCategory,
  } from '../types/profile-ui.types';
  import { buildShowcasePickerViewModel } from '../logic/showcase-slot.logic';
  import TrophyIcon from './TrophyIcon.svelte';
  import { PushPin, Trash } from 'phosphor-svelte';

  interface Props {
    opened: boolean;
    slot: number;
    onclose: () => void;
  }

  let { opened, slot, onclose }: Props = $props();

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const speedUnit = $derived(settingsStore.speedUnit);
  const achievementStore = useAchievementStore();

  let selectedSlot = $state(1);
  let searchQuery = $state('');
  let categoryFilter = $state<TrophyGalleryCategory>('all');
  let isSubmitting = $state(false);
  let actionError = $state<string | null>(null);

  $effect(() => {
    if (opened) {
      selectedSlot = slot;
      searchQuery = '';
      categoryFilter = 'all';
      actionError = null;
    }
  });

  const vm = $derived(
    buildShowcasePickerViewModel(
      achievementStore.showcaseSlots,
      achievementStore.items,
      selectedSlot,
      { query: searchQuery, category: categoryFilter },
      speedUnit,
      t,
    ),
  );

  const hasUnlockedAny = $derived(
    achievementStore.items.some((item) => item.isUnlocked),
  );

  async function handleSelectEntry(entry: ShowcasePickerItemViewModel) {
    if (isSubmitting || entry.isPinnedInActiveSlot) return;
    isSubmitting = true;
    actionError = null;

    try {
      let ok = false;
      if (entry.pinnedInSlot !== null && vm.activeOccupant !== null) {
        ok = await achievementStore.swapShowcase(entry.pinnedInSlot, vm.activeSlot);
      } else {
        ok = await achievementStore.setShowcase(
          vm.activeSlot,
          entry.item.definition.id,
          entry.item.itemType,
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

  async function handleClearActiveSlot() {
    if (isSubmitting || !vm.activeOccupant) return;
    isSubmitting = true;
    actionError = null;

    try {
      const ok = await achievementStore.setShowcase(vm.activeSlot, null);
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
  title="{t('achievements.showcase')} · {t('achievements.slotLabel', { slot: vm.activeSlot })}"
  showCloseButton={true}
  onbackdropClick={() => {
    if (!isSubmitting) onclose();
  }}
>
  <div class="flex flex-col gap-3.5 py-1 select-none">
    <!-- 7-Slot Connected Overview & Switcher -->
    <div class="flex flex-col gap-2 pb-3 border-b border-tt-separator/40">
      <div class="flex items-center justify-between gap-2 flex-wrap">
        <span class="text-[0.8125rem] font-semibold text-tt-text-secondary">
          {t('achievements.showcaseSlotsOverview', {
            occupied: vm.occupiedCount,
            total: vm.totalSlots,
          })}
        </span>
      </div>

      <AppSegmented wrap={true} rounded={false} aria-label={t('achievements.showcase')}>
        {#each vm.slotsSummary as summaryRow (summaryRow.slot)}
          {@const slotTitle = summaryRow.occupant
            ? `${t('achievements.slotLabel', { slot: summaryRow.slot })}: ${summaryRow.occupant.title}`
            : `${t('achievements.slotLabel', { slot: summaryRow.slot })} · ${t('achievements.slotEmptyState')}`}
          <AppSegmentedButton
            active={summaryRow.slot === vm.activeSlot}
            disabled={isSubmitting}
            title={slotTitle}
            aria-label={slotTitle}
            class="flex-1 min-w-[3.25rem] min-h-[44px] rounded-lg px-2 text-[0.8125rem] gap-1.5 tabular-nums"
            onclick={() => {
              selectedSlot = summaryRow.slot;
              actionError = null;
            }}
          >
            <span>{summaryRow.slot}</span>
            {#if summaryRow.occupant}
              <PushPin class="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
            {/if}
          </AppSegmentedButton>
        {/each}
      </AppSegmented>
    </div>

    <!-- Active Slot Current Occupant Inspector -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5 border-b border-tt-separator/40">
      {#if vm.activeOccupant}
        {@const occ = vm.activeOccupant}
        <div class="flex items-center gap-3 min-w-0 flex-1">
          <TrophyIcon
            uniqueId={`picker-active-${vm.activeSlot}-${occ.id}`}
            icon={occ.icon}
            tier={occ.activeTier}
            shape={occ.trophyShape}
            advancementShape={occ.advancementShape}
            category={occ.category}
            unlocked={true}
            size="sm"
          />
          <div class="min-w-0 flex-1 flex flex-col gap-0.5">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-[0.8125rem] font-bold text-tt-text leading-snug">
                {occ.title}
              </span>
              <AppBadge
                variant="custom"
                size="md"
                accentColor={occ.accentColor}
                fillColor={occ.fillColor}
              >
                {occ.badgeText}
              </AppBadge>
            </div>
            <span class="text-[0.8125rem] text-tt-text-secondary leading-snug">
              {t('achievements.currentSlotOccupant', { slot: vm.activeSlot })} · {occ.categoryLabel}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onclick={handleClearActiveSlot}
          class="min-h-[44px] px-3.5 py-2 rounded-xl text-[0.8125rem] font-semibold inline-flex items-center justify-center gap-1.5 text-status-red bg-tt-surface-2 hover:bg-tt-surface-3 motion-safe:transition-colors duration-150 cursor-pointer shrink-0 disabled:opacity-50"
        >
          <Trash class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('achievements.unpinSlot')}</span>
        </button>
      {:else}
        <div class="flex flex-col gap-0.5">
          <span class="text-[0.8125rem] font-semibold text-tt-text">
            {t('achievements.slotLabel', { slot: vm.activeSlot })} · {t('achievements.slotEmptyState')}
          </span>
          <span class="text-[0.8125rem] text-tt-text-secondary">
            {t('achievements.selectTrophyForSlot', { slot: vm.activeSlot })}
          </span>
        </div>
      {/if}
    </div>

    {#if actionError}
      <div
        role="alert"
        class="px-3.5 py-2.5 rounded-xl bg-tt-surface-2 border-l-[3px] border-l-status-red text-[0.8125rem] font-medium text-status-red"
      >
        {actionError}
      </div>
    {/if}

    {#if !hasUnlockedAny}
      <div class="p-6 text-center text-tt-text-secondary text-sm">
        <p class="m-0">{t('achievements.noUnlocks')}</p>
      </div>
    {:else}
      <!-- Search & Category Filter -->
      <div class="flex flex-col sm:flex-row sm:items-center gap-2.5">
        <div class="flex-1 min-w-0">
          <AppSearchbar
            surface="surface-2"
            value={searchQuery}
            placeholder={t('achievements.searchShowcasePlaceholder')}
            ariaLabel={t('achievements.searchShowcasePlaceholder')}
            oninput={(e) => (searchQuery = (e.currentTarget as HTMLInputElement).value)}
            onclear={() => (searchQuery = '')}
          />
        </div>

        <AppSegmented wrap={true} rounded={false} class="shrink-0">
          <AppSegmentedButton
            active={categoryFilter === 'all'}
            class="min-h-[40px] px-3 rounded-lg text-[0.8125rem]"
            onclick={() => (categoryFilter = 'all')}
          >
            {t('achievements.filterAll')}
          </AppSegmentedButton>
          <AppSegmentedButton
            active={categoryFilter === 'achievement'}
            class="min-h-[40px] px-3 rounded-lg text-[0.8125rem]"
            onclick={() => (categoryFilter = 'achievement')}
          >
            {t('achievements.filterAchievements')}
          </AppSegmentedButton>
          <AppSegmentedButton
            active={categoryFilter === 'advancement'}
            class="min-h-[40px] px-3 rounded-lg text-[0.8125rem]"
            onclick={() => (categoryFilter = 'advancement')}
          >
            {t('achievements.filterAdvancements')}
          </AppSegmentedButton>
        </AppSegmented>
      </div>

      <!-- Unlocked Trophies Selection Grid -->
      <div class="max-h-[42vh] overflow-y-auto pr-1">
        {#if vm.filteredItems.length === 0}
          <div class="p-6 text-center text-[0.8125rem] text-tt-text-secondary">
            <p class="m-0">{t('achievements.emptyFilterResults')}</p>
          </div>
        {:else}
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {#each vm.filteredItems as entry (entry.item.definition.id)}
              <button
                type="button"
                disabled={isSubmitting || entry.isPinnedInActiveSlot}
                onclick={() => handleSelectEntry(entry)}
                class="min-h-[60px] flex items-start gap-3 p-3 rounded-xl border text-left motion-safe:transition-colors duration-150 {entry.isPinnedInActiveSlot
                  ? 'bg-tt-surface-2 border-tt-primary text-tt-text cursor-default'
                  : 'bg-tt-surface border-tt-separator/45 hover:bg-tt-surface-2 hover:border-tt-separator text-tt-text cursor-pointer'} disabled:opacity-75"
              >
                <div class="shrink-0 pt-0.5">
                  <TrophyIcon
                    uniqueId={`picker-item-${entry.item.definition.id}`}
                    icon={entry.item.definition.icon}
                    tier={entry.activeTier}
                    shape={entry.item.definition.trophyShape}
                    advancementShape={entry.item.definition.advancementShape}
                    category={entry.item.definition.category}
                    unlocked={true}
                    size="sm"
                  />
                </div>

                <div class="min-w-0 flex-1 flex flex-col gap-0.5">
                  <div class="flex items-baseline justify-between gap-2">
                    <span class="text-[0.8125rem] font-bold leading-snug text-tt-text">
                      {entry.title}
                    </span>
                    {#if entry.isPinnedInActiveSlot}
                      <span class="text-[0.8125rem] font-semibold text-tt-primary shrink-0">
                        {t('achievements.currentlyPinnedBadge')}
                      </span>
                    {:else if entry.pinnedInSlot !== null}
                      <span class="text-[0.8125rem] font-semibold tabular-nums text-tt-text-secondary shrink-0">
                        {t('achievements.willMoveFromSlot', { slot: entry.pinnedInSlot })}
                      </span>
                    {/if}
                  </div>
                  <span class="text-[0.8125rem] font-medium text-tt-text-secondary leading-snug">
                    {entry.categoryLabel} · {entry.badgeText}
                  </span>
                  {#if entry.description}
                    <span class="text-[0.8125rem] text-tt-text-secondary leading-snug line-clamp-2">
                      {entry.description}
                    </span>
                  {/if}
                </div>
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>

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
        {t('common.close')}
      </button>
    </div>
  {/snippet}
</AppDialog>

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
  import { onMount } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import {
    useAchievementStore,
    type AchievementItem,
  } from '../stores/achievement.store.svelte';
  import {
    AppSegmented,
    AppSegmentedButton,
    AppCard,
    AppSettingsSearchEmpty,
  } from '#lib/shared/ui/index.js';
  import TrophyCard from './TrophyCard.svelte';
  import ShowcasePinSlotModal from './ShowcasePinSlotModal.svelte';
  import TrophyFilterToolbar from './TrophyFilterToolbar.svelte';
  import { ensureGamificationLocalesRegistered } from '../logic/gamification-locales';
  import { getPinnedItemsLookup } from '../logic/showcase-slot.logic';
  import {
    filterTrophyItems,
    type TrophyDifficultyFilter,
    type TrophyGroupFilter,
    type TrophyStatusFilter,
  } from '../logic/trophy-filter';
  import {
    Lightning,
    Target,
    HourglassHigh,
    WaveSine,
    Compass,
    Trophy,
    Sparkle,
  } from 'phosphor-svelte';
  import type { AchievementGroup } from '@/core/achievements';
  import { SvelteMap } from 'svelte/reactivity';
  import { createProgressiveBatch } from '#lib/shared/actions/progressive-batch.svelte.js';
  import { sliceGroupsWithinBudget } from '#lib/shared/actions/batch-policy.js';

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const achievementStore = useAchievementStore();

  let activeFilter = $state<'all' | 'achievement' | 'advancement'>('all');
  let searchQuery = $state('');
  let activeDifficulty = $state<TrophyDifficultyFilter>('all');
  let activeStatus = $state<TrophyStatusFilter>('all');
  let activeGroup = $state<TrophyGroupFilter>('all');
  let selectedPinItem = $state<AchievementItem | null>(null);

  onMount(() => {
    void ensureGamificationLocalesRegistered();
  });

  const GROUPS: { key: AchievementGroup; icon: typeof Lightning }[] = [
    { key: 'speed', icon: Lightning },
    { key: 'accuracy', icon: Target },
    { key: 'endurance', icon: HourglassHigh },
    { key: 'consistency', icon: WaveSine },
    { key: 'exploration', icon: Compass },
    { key: 'milestones', icon: Trophy },
    { key: 'special', icon: Sparkle },
  ];

  const categoryItems = $derived.by(() => {
    if (activeFilter === 'all') return achievementStore.items;
    return achievementStore.items.filter(
      (item) => item.definition.category === activeFilter,
    );
  });

  const filterResult = $derived(
    filterTrophyItems(
      categoryItems,
      {
        query: searchQuery,
        difficulty: activeDifficulty,
        status: activeStatus,
        group: activeGroup,
      },
      settingsStore.speedUnit,
      t,
    ),
  );

  const pinnedLookup = $derived.by(() => {
    return getPinnedItemsLookup(achievementStore.showcaseSlots);
  });

  const groupedItems = $derived.by(() => {
    const map = new SvelteMap<AchievementGroup, AchievementItem[]>();
    for (const g of GROUPS) {
      map.set(g.key, []);
    }
    for (const item of filterResult.items) {
      const arr = map.get(item.definition.group);
      if (arr) {
        arr.push(item);
      } else {
        map.set(item.definition.group, [item]);
      }
    }
    return map;
  });

  const groupOrder = GROUPS.map((g) => g.key);
  const visibleBatch = createProgressiveBatch(() => filterResult.items.length, 24, 24);
  const visibleGroupSlices = $derived.by(() => {
    const sliced = sliceGroupsWithinBudget(
      groupOrder,
      (key) => groupedItems.get(key) ?? [],
      visibleBatch.visibleCount,
    );
    return new Map(sliced.map((entry) => [entry.key, entry]));
  });

  function resetFilters() {
    searchQuery = '';
    activeDifficulty = 'all';
    activeStatus = 'all';
    activeGroup = 'all';
  }

  function handlePinRequest(item: AchievementItem) {
    if (!item.isUnlocked) return;
    selectedPinItem = item;
  }
</script>

<div class="space-y-6">
  <!-- Top Summary Banner -->
  <AppCard padding="p-5 sm:p-6" class="bg-tt-surface-elevated border-tt-separator/50 shadow-sm space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <h2 class="text-xl font-bold text-tt-text">{t('achievements.trophyGallery')}</h2>
        <p class="text-xs text-tt-text-secondary mt-1">
          {t('achievements.totalProgress', {
            unlocked: achievementStore.unlockedCount,
            total: achievementStore.totalCount,
            percent: achievementStore.completionPercent,
          })}
        </p>
      </div>

      <AppSegmented class="self-start sm:self-center">
        <AppSegmentedButton
          active={activeFilter === 'all'}
          onclick={() => (activeFilter = 'all')}
        >
          {t('achievements.filterAll')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={activeFilter === 'achievement'}
          onclick={() => (activeFilter = 'achievement')}
        >
          {t('achievements.filterAchievements')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={activeFilter === 'advancement'}
          onclick={() => (activeFilter = 'advancement')}
        >
          {t('achievements.filterAdvancements')}
        </AppSegmentedButton>
      </AppSegmented>
    </div>

    <!-- Overall Progress Bar (GPU-only scaleX) -->
    <div class="space-y-1.5">
      <div class="w-full h-2.5 rounded-full bg-tt-surface-2 overflow-hidden border border-tt-separator/30">
        <div
          class="w-full h-full rounded-full origin-left bg-gradient-to-r from-tt-primary via-tt-primary to-tt-success transition-transform duration-500"
          style="transform: scaleX({achievementStore.completionPercent / 100});"
        ></div>
      </div>
    </div>
  </AppCard>

  <TrophyFilterToolbar
    query={searchQuery}
    difficulty={activeDifficulty}
    status={activeStatus}
    group={activeGroup}
    difficultyCounts={filterResult.difficultyCounts}
    statusCounts={filterResult.statusCounts}
    totalCount={filterResult.totalCount}
    filteredCount={filterResult.filteredCount}
    onQueryChange={(val) => (searchQuery = val)}
    onDifficultyChange={(val) => (activeDifficulty = val)}
    onStatusChange={(val) => (activeStatus = val)}
    onGroupChange={(val) => (activeGroup = val)}
    onReset={resetFilters}
  />

  <!-- Grouped Lists -->
  {#if filterResult.items.length > 0}
    <div class="space-y-8">
      {#each GROUPS as { key, icon: GroupIcon } (key)}
        {@const groupItems = groupedItems.get(key) ?? []}
        {@const groupSlice = visibleGroupSlices.get(key)}
        {#if groupItems.length > 0 && groupSlice && groupSlice.items.length > 0}
          <section class="space-y-3.5 [contain:layout_style] [content-visibility:auto] [contain-intrinsic-size:auto_280px]">
            <div class="flex items-center gap-2 border-b border-tt-separator/40 pb-2">
              <GroupIcon class="w-4 h-4 text-tt-primary" />
              <h3 class="text-sm font-bold uppercase tracking-wider text-tt-text">
                {t(`achievements.group.${key}`)}
              </h3>
              <span class="text-2xs font-mono text-tt-text-secondary">
                ({groupItems.filter((i) => i.isUnlocked).length}/{groupItems.length})
              </span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 [contain:layout_style]">
              {#each groupSlice.items as item (item.definition.id)}
                <TrophyCard
                  {item}
                  isPinned={Boolean(pinnedLookup[item.definition.id])}
                  onPin={handlePinRequest}
                />
              {/each}
            </div>
          </section>
        {/if}
      {/each}
    </div>
  {:else}
    <AppSettingsSearchEmpty
      query={searchQuery || activeDifficulty}
      noResultsText={t('achievements.emptyFilterResults')}
    />
  {/if}

  {#if selectedPinItem !== null}
    <ShowcasePinSlotModal
      opened={true}
      item={selectedPinItem}
      onclose={() => (selectedPinItem = null)}
    />
  {/if}
</div>

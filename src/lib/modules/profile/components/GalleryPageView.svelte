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
   * Trophy Gallery Route Orchestrator (Stage 5 UNIX Pipeline)
   * Flat 7-slot showcase + exhibition progress summary + unified filter toolbar +
   * progressive batch 5-column exhibition grid (24 initial + rAF streaming).
   */
  import { onMount } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import type {
    AchievementItem,
    TrophyGalleryCategory,
  } from '../types/profile-ui.types';
  import {
    AppPage,
    AppSegmented,
    AppSegmentedButton,
    AppSettingsSearchEmpty,
  } from '#lib/shared/ui/index.js';
  import { createProgressiveBatch } from '#lib/shared/actions/progressive-batch.svelte.js';
  import TrophyPageHeader from './TrophyPageHeader.svelte';
  import TrophyShowcase from './TrophyShowcase.svelte';
  import TrophyProgressBanner from './TrophyProgressBanner.svelte';
  import TrophyFilterToolbar from './TrophyFilterToolbar.svelte';
  import LazyTrophyCard from './LazyTrophyCard.svelte';
  import ShowcasePinSlotModal from './ShowcasePinSlotModal.svelte';
  import { ensureGamificationLocalesRegistered } from '../logic/gamification-locales';
  import {
    buildGalleryCardViewModels,
    buildGallerySummary,
    resolveEmptyFilterQuery,
  } from '../logic/trophy-page-presenter';
  import {
    filterTrophyItems,
    type TrophyDifficultyFilter,
    type TrophyGroupFilter,
    type TrophyStatusFilter,
  } from '../logic/trophy-filter';

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const achievementStore = useAchievementStore();

  let activeCategory = $state<TrophyGalleryCategory>('all');
  let searchQuery = $state('');
  let activeDifficulty = $state<TrophyDifficultyFilter>('all');
  let activeStatus = $state<TrophyStatusFilter>('all');
  let activeGroup = $state<TrophyGroupFilter>('all');
  let selectedPinItem = $state<AchievementItem | null>(null);

  onMount(() => {
    void ensureGamificationLocalesRegistered();
    if (!achievementStore.isLoaded) {
      void achievementStore.loadAll();
    }
  });

  const categoryScopedItems = $derived.by(() => {
    if (activeCategory === 'all') return achievementStore.items;
    return achievementStore.items.filter((item) => item.definition.category === activeCategory);
  });

  const filterCriteria = $derived({
    query: searchQuery,
    difficulty: activeDifficulty,
    status: activeStatus,
    group: activeGroup,
  });

  const filterResult = $derived(
    filterTrophyItems(categoryScopedItems, filterCriteria, settingsStore.speedUnit, t),
  );

  const summary = $derived(
    buildGallerySummary(achievementStore.unlockedCount, achievementStore.totalCount),
  );
  const emptyQueryLabel = $derived(resolveEmptyFilterQuery(filterCriteria, t));

  const visibleBatch = createProgressiveBatch(() => filterResult.items.length, 24, 24);
  const visibleSourceItems = $derived(filterResult.items.slice(0, visibleBatch.visibleCount));
  const galleryCards = $derived(
    buildGalleryCardViewModels(visibleSourceItems, achievementStore.showcaseSlots, t),
  );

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

<AppPage maxWidth="max-w-6xl" class="select-none pb-16">
  <TrophyPageHeader
    activeRoute="gallery"
    title={t('achievements.navGallery')}
    description={t('achievements.galleryDesc')}
  />

  <section aria-label={t('achievements.showcase')}>
    <TrophyShowcase />
  </section>

  <TrophyProgressBanner
    heading={t('achievements.fullExhibition')}
    {summary}
    countLabel={t('achievements.unlocked')}
    displayMode="count-first"
    showProgressBar={false}
  >
    {#snippet actionsSlot()}
      <AppSegmented wrap={true} rounded={false} class="w-full sm:w-auto">
        <AppSegmentedButton
          active={activeCategory === 'all'}
          class="flex-1 sm:flex-initial rounded-lg min-h-[38px] px-3 text-[0.8125rem]"
          onclick={() => (activeCategory = 'all')}
        >
          {t('achievements.filterAll')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={activeCategory === 'achievement'}
          class="flex-1 sm:flex-initial rounded-lg min-h-[38px] px-3 text-[0.8125rem]"
          onclick={() => (activeCategory = 'achievement')}
        >
          {t('achievements.filterAchievements')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={activeCategory === 'advancement'}
          class="flex-1 sm:flex-initial rounded-lg min-h-[38px] px-3 text-[0.8125rem]"
          onclick={() => (activeCategory = 'advancement')}
        >
          {t('achievements.filterAdvancements')}
        </AppSegmentedButton>
      </AppSegmented>
    {/snippet}
  </TrophyProgressBanner>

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

  {#if filterResult.items.length > 0}
    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 [contain:layout_style]">
      {#each galleryCards as { item, isPinned, pinnedSlot, difficultyTag, tierMeta, tierDisplay, title } (item.definition.id)}
        <LazyTrophyCard
          {item}
          {isPinned}
          {pinnedSlot}
          {difficultyTag}
          {tierMeta}
          {tierDisplay}
          {title}
          onPin={handlePinRequest}
        />
      {/each}
    </div>
  {:else}
    <AppSettingsSearchEmpty
      query={emptyQueryLabel}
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
</AppPage>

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
   * Advancements Route Orchestrator (Stage 5 UNIX Pipeline)
   * Thin route shell composing `TrophyPageHeader`, `TrophyProgressBanner`,
   * `TrophyFilterToolbar`, progressive `TrophyCard` grid, and pin modal.
   */
  import { onMount } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import type { AchievementItem } from '../types/profile-ui.types';
  import { AppPage, AppSettingsSearchEmpty } from '#lib/shared/ui/index.js';
  import { createProgressiveBatch } from '#lib/shared/actions/progressive-batch.svelte.js';
  import TrophyPageHeader from './TrophyPageHeader.svelte';
  import TrophyProgressBanner from './TrophyProgressBanner.svelte';
  import TrophyFilterToolbar from './TrophyFilterToolbar.svelte';
  import TrophyCard from './TrophyCard.svelte';
  import ShowcasePinSlotModal from './ShowcasePinSlotModal.svelte';
  import { ensureGamificationLocalesRegistered } from '../logic/gamification-locales';
  import { getPinnedItemsLookup } from '../logic/showcase-slot.logic';
  import {
    buildAdvancementsSummary,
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

  const advancementItems = $derived(
    achievementStore.items.filter((item) => item.definition.category === 'advancement'),
  );

  const filterCriteria = $derived({
    query: searchQuery,
    difficulty: activeDifficulty,
    status: activeStatus,
    group: activeGroup,
  });

  const filterResult = $derived(
    filterTrophyItems(advancementItems, filterCriteria, settingsStore.speedUnit, t),
  );

  const pinnedLookup = $derived(getPinnedItemsLookup(achievementStore.showcaseSlots));
  const summary = $derived(buildAdvancementsSummary(advancementItems));
  const emptyQueryLabel = $derived(resolveEmptyFilterQuery(filterCriteria, t));

  const visibleBatch = createProgressiveBatch(() => filterResult.items.length, 24, 24);
  const visibleItems = $derived(filterResult.items.slice(0, visibleBatch.visibleCount));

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
    activeRoute="advancements"
    title={t('achievements.navAdvancements')}
    description={t('achievements.advancementsDesc')}
  />

  <TrophyProgressBanner
    heading={t('achievements.advancementFeats')}
    {summary}
    countLabel={t('achievements.unlocked')}
    displayMode="percent-first"
  />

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
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 [contain:layout_style]">
      {#each visibleItems as item (item.definition.id)}
        <TrophyCard
          {item}
          isPinned={Boolean(pinnedLookup[item.definition.id])}
          pinnedSlot={pinnedLookup[item.definition.id] ?? null}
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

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
    AppPage,
    AppCard,
    AppSegmented,
    AppSegmentedButton,
    AppBadge,
    AppSettingsSearchEmpty,
  } from '#lib/shared/ui/index.js';
  import TrophyCard from './TrophyCard.svelte';
  import TierLadderDialog from './TierLadderDialog.svelte';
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
  import { ArrowLeft, Trophy } from 'phosphor-svelte';
  import { goto } from '$app/navigation';
  import { createProgressiveBatch } from '#lib/shared/actions/progressive-batch.svelte.js';

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const achievementStore = useAchievementStore();

  let searchQuery = $state('');
  let activeDifficulty = $state<TrophyDifficultyFilter>('all');
  let activeStatus = $state<TrophyStatusFilter>('all');
  let activeGroup = $state<TrophyGroupFilter>('all');
  let selectedLadderItem = $state<AchievementItem | null>(null);
  let selectedPinItem = $state<AchievementItem | null>(null);

  onMount(() => {
    void ensureGamificationLocalesRegistered();
    if (!achievementStore.isLoaded) {
      void achievementStore.loadAll();
    }
  });

  const achievementItems = $derived(
    achievementStore.items.filter((item) => item.definition.category === 'achievement'),
  );

  const filterResult = $derived(
    filterTrophyItems(
      achievementItems,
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

  const pinnedLookup = $derived(getPinnedItemsLookup(achievementStore.showcaseSlots));

  const scopeItems = $derived(filterResult.items);

  const totalUnlockedTiers = $derived(
    scopeItems.reduce((acc, item) => acc + Math.min(item.currentTier, item.definition.tiers.length), 0),
  );

  const totalPossibleTiers = $derived(
    scopeItems.reduce((acc, item) => acc + item.definition.tiers.length, 0),
  );

  const percent = $derived(
    totalPossibleTiers > 0 ? Math.round((totalUnlockedTiers / totalPossibleTiers) * 100) : 0,
  );

  const masteredCount = $derived(
    scopeItems.filter((item) => {
      const maxTier = item.definition.tiers[item.definition.tiers.length - 1]?.tier ?? 1;
      return item.currentTier >= maxTier;
    }).length,
  );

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

<AppPage maxWidth="max-w-5xl" class="select-none space-y-6 animate-fade-in pb-16">
  <!-- Top Navigation Bar / Breadcrumb -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-tt-separator/50 pb-5">
    <div class="flex items-center gap-3">
      <button
        type="button"
        onclick={() => goto('/profiles')}
        class="w-9 h-9 shrink-0 flex items-center justify-center rounded-xl bg-tt-surface-2 hover:bg-tt-surface-3 active:scale-95 border border-tt-separator/50 text-tt-text-secondary hover:text-tt-text transition-[background-color,color,transform] cursor-pointer shadow-xs"
        title={t('achievements.backToProfile')}
        aria-label={t('achievements.backToProfile')}
      >
        <ArrowLeft class="w-4 h-4" />
      </button>
      <div>
        <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-tt-text flex items-center gap-2">
          <Trophy class="w-5 h-5 sm:w-6 sm:h-6 text-tt-primary" />
          <span>{t('achievements.navAchievements')}</span>
        </h1>
        <p class="text-xs text-tt-text-secondary mt-0.5">
          {t('achievements.achievementsDesc')}
        </p>
      </div>
    </div>

    <!-- Quick Sub-Route Switcher -->
    <AppSegmented class="self-start sm:self-center">
      <AppSegmentedButton active={true} onclick={() => goto('/profiles/achievements')}>
        {t('achievements.navAchievements')}
      </AppSegmentedButton>
      <AppSegmentedButton active={false} onclick={() => goto('/profiles/advancements')}>
        {t('achievements.navAdvancements')}
      </AppSegmentedButton>
      <AppSegmentedButton active={false} onclick={() => goto('/profiles/gallery')}>
        {t('achievements.navGallery')}
      </AppSegmentedButton>
    </AppSegmented>
  </div>

  <!-- Progress Overview Card -->
  <AppCard padding="p-5 sm:p-6" class="bg-tt-surface-elevated border-tt-separator/50 shadow-sm space-y-4">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
      <div>
        <span class="text-3xs uppercase tracking-wider font-bold text-tt-text-secondary">
          {t('achievements.tierProgressOverview')}
        </span>
        <div class="flex items-baseline gap-2.5 mt-1 flex-wrap">
          <span class="text-3xl sm:text-4xl font-extrabold font-mono text-tt-text">{percent}%</span>
          <span class="text-xs sm:text-sm font-mono text-tt-text-secondary font-semibold whitespace-nowrap">
            ({totalUnlockedTiers.toLocaleString()} / {totalPossibleTiers.toLocaleString()} {t('achievements.tiersUnlocked')})
          </span>
        </div>
      </div>

      {#if masteredCount > 0}
        <div class="self-start sm:self-center">
          <AppBadge variant="success" size="md" role="status">
            {#snippet icon()}
              <Trophy class="w-3.5 h-3.5" />
            {/snippet}
            {t('achievements.masteredCount', { count: masteredCount, total: scopeItems.length })}
          </AppBadge>
        </div>
      {/if}
    </div>

    <!-- Progress Track (GPU-only scaleX) -->
    <div class="w-full h-2.5 rounded-full bg-tt-surface-2 overflow-hidden border border-tt-separator/30">
      <div
        class="w-full h-full rounded-full origin-left bg-gradient-to-r from-tt-primary to-tt-success transition-transform duration-500"
        style="transform: scaleX({percent / 100});"
      ></div>
    </div>
  </AppCard>

  <!-- Unified Filter Toolbar (Search + Difficulty + Status + All 7 Groups incl. Special) -->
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

  <!-- Achievement Cards Grid -->
  {#if filterResult.items.length > 0}
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 [contain:layout_style]">
      {#each visibleItems as item (item.definition.id)}
        <TrophyCard
          {item}
          isPinned={Boolean(pinnedLookup[item.definition.id])}
          onPin={handlePinRequest}
          onViewLadder={(selected) => (selectedLadderItem = selected)}
        />
      {/each}
    </div>
  {:else}
    <AppSettingsSearchEmpty
      query={searchQuery || activeDifficulty}
      noResultsText={t('achievements.emptyFilterResults')}
    />
  {/if}

  {#if selectedLadderItem}
    <TierLadderDialog
      opened={true}
      item={selectedLadderItem}
      onclose={() => (selectedLadderItem = null)}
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

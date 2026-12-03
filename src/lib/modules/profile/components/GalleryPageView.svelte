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
    AppSettingsSearchEmpty,
  } from '#lib/shared/ui/index.js';
  import LazyTrophyCard from './LazyTrophyCard.svelte';
  import TrophyShowcase from './TrophyShowcase.svelte';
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
  import { getTierMeta, formatTierDisplay } from '@/core/achievements/tier-system';
  import {
    getAdvancementRankMeta,
    formatAdvancementDisplay,
  } from '@/core/achievements/advancement-rank';
  import { ArrowLeft, Trophy } from 'phosphor-svelte';
  import { goto } from '$app/navigation';

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const achievementStore = useAchievementStore();

  let activeCategory = $state<'all' | 'achievement' | 'advancement'>('all');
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

  const filterResult = $derived(
    filterTrophyItems(
      categoryScopedItems,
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

  interface GalleryCardData {
    item: AchievementItem;
    isPinned: boolean;
    tierMeta: {
      accentColor: string;
      fillColor: string;
      name: string;
    };
    tierDisplay: {
      title: string;
      badge: string;
    };
    title: string;
  }

  const galleryCards = $derived.by<GalleryCardData[]>(() => {
    const pinnedLookup = getPinnedItemsLookup(achievementStore.showcaseSlots);

    return filterResult.items.map((item) => {
      const isAdv = item.definition.category === 'advancement';
      const firstTier = item.definition.tiers[0] ?? { tier: 1, target: 1, labelKey: '', descKey: '' };
      const activeTierDef = isAdv
        ? firstTier
        : (item.definition.tiers.find((td) => td.tier === item.currentTier) ?? firstTier);

      const tierMeta = isAdv
        ? getAdvancementRankMeta(firstTier.tier)
        : getTierMeta(item.currentTier);
      const tierDisplay = isAdv
        ? formatAdvancementDisplay(firstTier.tier, t)
        : formatTierDisplay(item.currentTier, t);

      return {
        item,
        isPinned: Boolean(pinnedLookup[item.definition.id]),
        tierMeta,
        tierDisplay,
        title: activeTierDef?.labelKey ? t(activeTierDef.labelKey) : item.definition.id,
      };
    });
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
          <span>{t('achievements.navGallery')}</span>
        </h1>
        <p class="text-xs text-tt-text-secondary mt-0.5">
          {t('achievements.galleryDesc')}
        </p>
      </div>
    </div>

    <!-- Quick Sub-Route Switcher -->
    <AppSegmented class="self-start sm:self-center">
      <AppSegmentedButton active={false} onclick={() => goto('/profiles/achievements')}>
        {t('achievements.navAchievements')}
      </AppSegmentedButton>
      <AppSegmentedButton active={false} onclick={() => goto('/profiles/advancements')}>
        {t('achievements.navAdvancements')}
      </AppSegmentedButton>
      <AppSegmentedButton active={true} onclick={() => goto('/profiles/gallery')}>
        {t('achievements.navGallery')}
      </AppSegmentedButton>
    </AppSegmented>
  </div>

  <!-- Showcase Section (7 Slots) -->
  <AppCard padding="p-5 sm:p-6" class="bg-tt-surface border border-tt-separator/40 dark:border-white/5 shadow-xs">
    <TrophyShowcase />
  </AppCard>

  <!-- Exhibition Summary & Category Segmented Control -->
  <AppCard padding="p-5 sm:p-6" class="bg-tt-surface border border-tt-separator/40 dark:border-white/5 shadow-xs">
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div>
        <span class="text-3xs uppercase tracking-wider font-bold text-tt-text-secondary">
          {t('achievements.fullExhibition')}
        </span>
        <div class="flex items-baseline gap-2.5 mt-1">
          <span class="text-2xl sm:text-3xl font-extrabold font-mono text-tt-text whitespace-nowrap">
            {achievementStore.unlockedCount} / {achievementStore.totalCount}
          </span>
          <span class="text-xs sm:text-sm font-mono font-semibold text-tt-text-secondary whitespace-nowrap">
            {t('achievements.unlocked')}
          </span>
          <span class="text-xs sm:text-sm font-mono font-bold text-tt-primary whitespace-nowrap">
            ({achievementStore.completionPercent}%)
          </span>
        </div>
      </div>

      <AppSegmented class="self-start sm:self-center">
        <AppSegmentedButton
          active={activeCategory === 'all'}
          onclick={() => (activeCategory = 'all')}
        >
          {t('achievements.filterAll')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={activeCategory === 'achievement'}
          onclick={() => (activeCategory = 'achievement')}
        >
          {t('achievements.filterAchievements')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={activeCategory === 'advancement'}
          onclick={() => (activeCategory = 'advancement')}
        >
          {t('achievements.filterAdvancements')}
        </AppSegmentedButton>
      </AppSegmented>
    </div>
  </AppCard>

  <!-- Unified Filter Toolbar -->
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

  <!-- Pure Trophy Exhibition Grid (5 Columns) -->
  {#if galleryCards.length > 0}
    <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3.5 [contain:layout_style]">
      {#each galleryCards as { item, isPinned, tierMeta, tierDisplay, title } (item.definition.id)}
        <LazyTrophyCard
          {item}
          {isPinned}
          {tierMeta}
          {tierDisplay}
          {title}
          onPin={handlePinRequest}
        />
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
</AppPage>

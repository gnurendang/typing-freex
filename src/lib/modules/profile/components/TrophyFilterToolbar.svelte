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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type {
    TrophyDifficultyFilter,
    TrophyGroupFilter,
    TrophyStatusFilter,
  } from '../logic/trophy-filter';
  import {
    MagnifyingGlass,
    X,
    Flame,
    Crown,
    ShieldCheck,
    SlidersHorizontal,
  } from 'phosphor-svelte';

  interface Props {
    query: string;
    difficulty: TrophyDifficultyFilter;
    status: TrophyStatusFilter;
    group: TrophyGroupFilter;
    groups?: readonly TrophyGroupFilter[];
    difficultyCounts: Record<TrophyDifficultyFilter, number>;
    statusCounts: Record<TrophyStatusFilter, number>;
    totalCount: number;
    filteredCount: number;
    onQueryChange: (val: string) => void;
    onDifficultyChange: (val: TrophyDifficultyFilter) => void;
    onStatusChange: (val: TrophyStatusFilter) => void;
    onGroupChange: (val: TrophyGroupFilter) => void;
    onReset: () => void;
  }

  let {
    query,
    difficulty,
    status,
    group,
    groups = ['all', 'speed', 'accuracy', 'endurance', 'consistency', 'exploration', 'milestones', 'special'],
    difficultyCounts,
    statusCounts,
    totalCount,
    filteredCount,
    onQueryChange,
    onDifficultyChange,
    onStatusChange,
    onGroupChange,
    onReset,
  }: Props = $props();

  const { t } = useI18n();

  const difficultyOptions: { key: TrophyDifficultyFilter; labelKey: string }[] = [
    { key: 'all', labelKey: 'achievements.filterDifficultyAll' },
    { key: 'normal', labelKey: 'arena.diffNormal' },
    { key: 'expert', labelKey: 'arena.diffExpert' },
    { key: 'master', labelKey: 'arena.diffMaster' },
    { key: 'hardcore', labelKey: 'achievements.filterDifficultyHardcore' },
  ];

  const statusOptions: { key: TrophyStatusFilter; labelKey: string }[] = [
    { key: 'all', labelKey: 'achievements.filterStatusAll' },
    { key: 'unlocked', labelKey: 'achievements.unlocked' },
    { key: 'in_progress', labelKey: 'achievements.filterStatusInProgress' },
    { key: 'locked', labelKey: 'achievements.locked' },
  ];

  const hasActiveFilters = $derived(
    query.trim().length > 0 || difficulty !== 'all' || status !== 'all' || group !== 'all',
  );
</script>

<section
  class="rounded-2xl bg-tt-surface-elevated border border-tt-separator/40 p-3.5 sm:p-4 space-y-3"
  aria-label={t('achievements.filterToolbarLabel')}
>
  <!-- Top Row: Search Input + Status Filter Pills + Result Count -->
  <div class="flex flex-col lg:flex-row lg:items-center gap-3">
    <div class="relative flex-1 min-w-0">
      <MagnifyingGlass
        class="w-4 h-4 text-tt-text-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
      />
      <input
        type="search"
        value={query}
        oninput={(e) => onQueryChange((e.currentTarget as HTMLInputElement).value)}
        placeholder={t('achievements.searchPlaceholder')}
        aria-label={t('achievements.searchPlaceholder')}
        class="w-full min-h-[38px] pl-9 pr-9 py-1.5 rounded-xl bg-tt-surface-2/80 border border-tt-separator/50 text-xs sm:text-sm text-tt-text placeholder:text-tt-text-secondary/75 focus:outline-none focus:border-tt-primary transition-colors"
      />
      {#if query.trim().length > 0}
        <button
          type="button"
          onclick={() => onQueryChange('')}
          aria-label={t('common.clear')}
          class="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-3/60 transition-colors cursor-pointer"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      {/if}
    </div>

    <!-- Status Filter Pills -->
    <div class="flex items-center gap-1.5 flex-wrap" role="group" aria-label={t('achievements.filterStatusLabel')}>
      {#each statusOptions as opt (opt.key)}
        {@const isActive = status === opt.key}
        <button
          type="button"
          onclick={() => onStatusChange(opt.key)}
          aria-pressed={isActive}
          class="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer {isActive
            ? 'bg-tt-primary text-white border-tt-primary shadow-xs'
            : 'bg-tt-surface-2/70 text-tt-text-secondary border-tt-separator/40 hover:text-tt-text hover:bg-tt-surface-2'}"
        >
          <span>{t(opt.labelKey)}</span>
          <span
            class="text-3xs font-mono px-1.5 py-0.5 rounded-md {isActive
              ? 'bg-white/20 text-white'
              : 'bg-tt-surface text-tt-text-secondary'}"
          >
            {statusCounts[opt.key]}
          </span>
        </button>
      {/each}
    </div>
  </div>

  <!-- Middle Row: Difficulty Filter Pills -->
  <div class="flex items-center justify-between gap-2 flex-wrap pt-2 border-t border-tt-separator/30">
    <div class="flex items-center gap-1.5 flex-wrap" role="group" aria-label={t('achievements.eligibleDifficulties')}>
      <span class="inline-flex items-center gap-1 text-3xs font-bold uppercase tracking-wider text-tt-text-secondary mr-1">
        <SlidersHorizontal class="w-3.5 h-3.5" />
        {t('achievements.eligibleDifficulties')}:
      </span>
      {#each difficultyOptions as opt (opt.key)}
        {@const isActive = difficulty === opt.key}
        <button
          type="button"
          onclick={() => onDifficultyChange(opt.key)}
          aria-pressed={isActive}
          class="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer {isActive
            ? opt.key === 'expert'
              ? 'bg-tt-diff-expert-bg text-tt-diff-expert-fg border-current shadow-xs'
              : opt.key === 'master'
                ? 'bg-tt-diff-master-bg text-tt-diff-master-fg border-current shadow-xs'
                : 'bg-tt-primary text-white border-tt-primary shadow-xs'
            : 'bg-tt-surface-2/70 text-tt-text-secondary border-tt-separator/40 hover:text-tt-text hover:bg-tt-surface-2'}"
        >
          {#if opt.key === 'normal'}
            <ShieldCheck class="w-3.5 h-3.5 shrink-0" />
          {:else if opt.key === 'expert'}
            <Flame class="w-3.5 h-3.5 shrink-0" />
          {:else if opt.key === 'master'}
            <Crown class="w-3.5 h-3.5 shrink-0" />
          {/if}
          <span>{t(opt.labelKey)}</span>
          <span
            class="text-3xs font-mono px-1.5 py-0.5 rounded-md {isActive
              ? opt.key === 'expert' || opt.key === 'master'
                ? 'bg-black/10 dark:bg-white/15'
                : 'bg-white/20 text-white'
              : 'bg-tt-surface text-tt-text-secondary'}"
          >
            {difficultyCounts[opt.key]}
          </span>
        </button>
      {/each}
    </div>

    <div class="flex items-center gap-2 ml-auto">
      <span class="text-2xs font-mono text-tt-text-secondary">
        {t('achievements.showingCount', { shown: filteredCount, total: totalCount })}
      </span>
      {#if hasActiveFilters}
        <button
          type="button"
          onclick={onReset}
          class="text-2xs font-semibold text-tt-primary hover:underline px-2 py-1 rounded-lg cursor-pointer"
        >
          {t('achievements.resetFilters')}
        </button>
      {/if}
    </div>
  </div>

  <!-- Bottom Row: Domain Group Tabs -->
  {#if groups.length > 1}
    <div class="flex items-center gap-1.5 flex-wrap pt-2 border-t border-tt-separator/30" role="tablist">
      {#each groups as grp (grp)}
        {@const isActive = group === grp}
        <button
          type="button"
          role="tab"
          aria-selected={isActive}
          onclick={() => onGroupChange(grp)}
          class="min-h-[34px] px-3 py-1 rounded-xl text-xs font-semibold border transition-colors cursor-pointer {isActive
            ? 'bg-tt-text text-tt-bg border-tt-text shadow-xs'
            : 'bg-tt-surface-2/60 text-tt-text-secondary border-tt-separator/40 hover:text-tt-text hover:bg-tt-surface-2'}"
        >
          {grp === 'all' ? t('achievements.allGroups') : t(`achievements.group.${grp}`)}
        </button>
      {/each}
    </div>
  {/if}
</section>

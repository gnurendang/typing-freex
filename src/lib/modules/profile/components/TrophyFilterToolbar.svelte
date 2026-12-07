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
   * Unified Trophy Filter Toolbar (Stage 4 UNIX Pipeline)
   * Connected `<AppSegmented>` & `<AppSelect>` controls — zero 17-button walls,
   * zero `text-3xs` micro-pills, zero `ALL CAPS` kickers, and `>= 44px` touch ergonomics.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppCard,
    AppSegmented,
    AppSegmentedButton,
    AppSelect,
    type SelectOption,
  } from '#lib/shared/ui/index.js';
  import type {
    TrophyDifficultyFilter,
    TrophyGroupFilter,
    TrophyStatusFilter,
  } from '../logic/trophy-filter';
  import { Crown, Flame, MagnifyingGlass, ShieldCheck, X } from 'phosphor-svelte';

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

  const groupSelectOptions = $derived<SelectOption[]>(
    groups.map((grp) => ({
      value: grp,
      label: grp === 'all' ? t('achievements.allGroups') : t(`achievements.group.${grp}`),
    })),
  );

  const hasActiveFilters = $derived(
    query.trim().length > 0 || difficulty !== 'all' || status !== 'all' || group !== 'all',
  );
</script>

<section aria-label={t('achievements.filterToolbarLabel')} class="[contain:layout_style]">
  <AppCard padding="p-4 sm:p-5">
    <div class="flex flex-col gap-3.5">
      <!-- Top Row: Search Input + Status Segmented Control -->
      <div class="flex flex-col lg:flex-row lg:items-center gap-3">
        <div class="relative flex-1 min-w-0">
          <MagnifyingGlass
            class="w-4 h-4 text-tt-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            oninput={(e) => onQueryChange((e.currentTarget as HTMLInputElement).value)}
            placeholder={t('achievements.searchPlaceholder')}
            aria-label={t('achievements.searchPlaceholder')}
            class="w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl bg-tt-surface-2 border border-tt-separator/45 text-sm text-tt-text placeholder:text-tt-untyped focus:outline-none focus:border-tt-primary motion-safe:transition-colors duration-150"
          />
          {#if query.trim().length > 0}
            <button
              type="button"
              onclick={() => onQueryChange('')}
              aria-label={t('common.clear')}
              class="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-tt-text-secondary hover:text-tt-text motion-safe:transition-colors duration-150 cursor-pointer"
            >
              <X class="w-4 h-4" aria-hidden="true" />
            </button>
          {/if}
        </div>

        <div class="overflow-x-auto max-w-full shrink-0">
          <AppSegmented
            rounded={false}
            aria-label={t('achievements.filterStatusLabel')}
            class="min-h-[44px]"
          >
            {#each statusOptions as opt (opt.key)}
              {@const isActive = status === opt.key}
              <AppSegmentedButton
                active={isActive}
                class="rounded-lg min-h-[36px] px-3 text-[0.8125rem] gap-1.5"
                onclick={() => onStatusChange(opt.key)}
              >
                <span>{t(opt.labelKey)}</span>
                <span class="tabular-nums opacity-75">({statusCounts[opt.key]})</span>
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      </div>

      <!-- Bottom Row: Difficulty Segmented Control + Category Select + Counter/Reset -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-tt-separator/30">
        <div class="overflow-x-auto max-w-full">
          <AppSegmented
            rounded={false}
            aria-label={t('achievements.eligibleDifficulties')}
            class="min-h-[44px]"
          >
            {#each difficultyOptions as opt (opt.key)}
              {@const isActive = difficulty === opt.key}
              <AppSegmentedButton
                active={isActive}
                class="rounded-lg min-h-[36px] px-3 text-[0.8125rem] gap-1.5"
                onclick={() => onDifficultyChange(opt.key)}
              >
                {#if opt.key === 'normal'}
                  <ShieldCheck class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {:else if opt.key === 'expert'}
                  <Flame class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {:else if opt.key === 'master'}
                  <Crown class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {/if}
                <span>{t(opt.labelKey)}</span>
                <span class="tabular-nums opacity-75">({difficultyCounts[opt.key]})</span>
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>

        <div class="flex items-center justify-between md:justify-end gap-3 flex-wrap shrink-0">
          {#if groups.length > 1}
            <AppSelect
              value={group}
              options={groupSelectOptions}
              ariaLabel={t('achievements.allGroups')}
              align="right"
              class="min-w-[168px] [&_button]:min-h-[44px]"
              onchange={(val) => onGroupChange(String(val) as TrophyGroupFilter)}
            />
          {/if}

          <div class="flex items-center gap-2">
            <span class="text-[0.8125rem] font-medium tabular-nums text-tt-text-secondary whitespace-nowrap">
              {t('achievements.showingCount', { shown: filteredCount, total: totalCount })}
            </span>

            {#if hasActiveFilters}
              <button
                type="button"
                onclick={onReset}
                class="min-h-[44px] px-3 rounded-xl text-[0.8125rem] font-semibold text-tt-primary hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer whitespace-nowrap"
              >
                {t('achievements.resetFilters')}
              </button>
            {/if}
          </div>
        </div>
      </div>
    </div>
  </AppCard>
</section>

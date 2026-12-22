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
   * Balanced 2-row responsive controls using `<AppSegmented wrap={true}>` + `<AppSelect>`:
   * zero horizontal scrollbars, zero clipped buttons, >= 44px touch ergonomics.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppCard,
    AppSearchbar,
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
  import { Crown, Flame, ShieldCheck } from 'phosphor-svelte';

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
      <!-- Top Row: Search + Category Select + Counter/Reset -->
      <div class="flex flex-col md:flex-row md:items-center gap-3">
        <div class="flex-1 min-w-0">
          <AppSearchbar
            surface="surface-2"
            value={query}
            placeholder={t('achievements.searchPlaceholder')}
            ariaLabel={t('achievements.searchPlaceholder')}
            oninput={(e) => onQueryChange((e.currentTarget as HTMLInputElement).value)}
            onclear={() => onQueryChange('')}
          />
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 shrink-0">
          {#if groups.length > 1}
            <AppSelect
              value={group}
              options={groupSelectOptions}
              ariaLabel={t('achievements.allGroups')}
              align="right"
              class="w-full sm:w-52 [&_button]:w-full [&_button]:min-h-[44px]"
              onchange={(val) => onGroupChange(String(val) as TrophyGroupFilter)}
            />
          {/if}

          <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0 min-h-[44px]">
            <span class="text-[0.8125rem] font-medium tabular-nums text-tt-text-secondary whitespace-nowrap">
              {t('achievements.showingCount', { shown: filteredCount, total: totalCount })}
            </span>

            <button
              type="button"
              disabled={!hasActiveFilters}
              aria-hidden={!hasActiveFilters}
              tabindex={hasActiveFilters ? 0 : -1}
              onclick={onReset}
              class="min-h-[44px] px-3 rounded-xl text-[0.8125rem] font-semibold text-tt-text-accent hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer whitespace-nowrap {hasActiveFilters
                ? 'visible'
                : 'invisible pointer-events-none'}"
            >
              {t('achievements.resetFilters')}
            </button>
          </div>
        </div>
      </div>

      <!-- Bottom Row: Status + Difficulty (Responsive Wrap, Zero Horizontal Scrollbar) -->
      <div class="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3 pt-3 border-t border-tt-separator/30">
        <AppSegmented
          wrap={true}
          rounded={false}
          aria-label={t('achievements.filterStatusLabel')}
          class="w-full xl:w-auto"
        >
          {#each statusOptions as opt (opt.key)}
            {@const isActive = status === opt.key}
            <AppSegmentedButton
              active={isActive}
              class="flex-1 sm:flex-initial rounded-lg min-h-[44px] px-3 text-[0.8125rem] gap-1.5"
              onclick={() => onStatusChange(opt.key)}
            >
              <span>{t(opt.labelKey)}</span>
              <span class="tabular-nums text-tt-text-secondary">({statusCounts[opt.key]})</span>
            </AppSegmentedButton>
          {/each}
        </AppSegmented>

        <AppSegmented
          wrap={true}
          rounded={false}
          aria-label={t('achievements.eligibleDifficulties')}
          class="w-full xl:w-auto"
        >
          {#each difficultyOptions as opt (opt.key)}
            {@const isActive = difficulty === opt.key}
            <AppSegmentedButton
              active={isActive}
              class="flex-1 sm:flex-initial rounded-lg min-h-[44px] px-3 text-[0.8125rem] gap-1.5"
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
              <span class="tabular-nums text-tt-text-secondary">({difficultyCounts[opt.key]})</span>
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
    </div>
  </AppCard>
</section>

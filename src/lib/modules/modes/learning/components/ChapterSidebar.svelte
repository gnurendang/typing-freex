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
  import type { ChapterProgressSummary, LearningChapterDef } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppCard, AppToggle } from '#lib/shared/ui/index.js';
  import { Certificate, CheckCircle, LockSimple, Star } from 'phosphor-svelte';
  import { buildChapterSidebarItemViewModels } from '../logic/curriculum-sidebar-presenter.js';

  interface Props {
    chapters: readonly LearningChapterDef[];
    summaries: readonly ChapterProgressSummary[];
    selectedChapterId: string;
    freeExploreEnabled: boolean;
    onselectchapter: (chapterId: string) => void;
    ontogglefreeexplore: (enabled: boolean) => void;
  }

  let {
    chapters,
    summaries,
    selectedChapterId,
    freeExploreEnabled,
    onselectchapter,
    ontogglefreeexplore,
  }: Props = $props();

  const { t } = useI18n();

  const items = $derived(
    buildChapterSidebarItemViewModels({
      chapters,
      summaries,
      selectedChapterId,
      freeExploreEnabled,
    }),
  );
</script>

<aside class="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col gap-3 lg:sticky lg:top-4 [contain:layout_style]">
  <AppCard padding="p-3.5 sm:p-4">
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0 flex-1">
        <div class="text-sm font-semibold text-tt-text">{t('learning.sidebar.freeExploreLabel')}</div>
        <div class="text-[0.8125rem] text-tt-text-secondary leading-snug mt-0.5">
          {t('learning.sidebar.freeExploreHint')}
        </div>
      </div>
      <AppToggle
        checked={freeExploreEnabled}
        aria-label={t('learning.sidebar.freeExploreLabel')}
        onchange={(e) => ontogglefreeexplore((e.currentTarget as HTMLInputElement).checked)}
      />
    </div>
  </AppCard>

  <div class="flex flex-col gap-1.5" role="listbox" aria-label={t('learning.sidebar.chapterListAria')}>
    {#each items as item (item.chapter.id)}
      <button
        type="button"
        role="option"
        aria-selected={item.isSelected}
        class={[
          'w-full text-left px-3.5 py-3 rounded-xl motion-safe:transition-[background-color,box-shadow] duration-150 cursor-pointer min-h-[44px] flex flex-col gap-1.5',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary',
          item.isSelected
            ? 'bg-tt-surface-elevated ring-2 ring-tt-primary'
            : 'bg-tt-surface hover:bg-tt-surface-2',
          !freeExploreEnabled && !item.isUnlocked ? 'opacity-80' : '',
        ].join(' ')}
        onclick={() => onselectchapter(item.chapter.id)}
      >
        <div class="flex items-start justify-between gap-2.5 w-full">
          <div class="flex items-start gap-2.5 min-w-0 flex-1">
            <span
              class={[
                'w-6 h-6 rounded-md text-[0.8125rem] font-mono font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums',
                item.isSelected
                  ? 'bg-tt-primary text-white'
                  : 'bg-tt-surface-2 text-tt-text-secondary',
              ].join(' ')}
            >
              {item.orderLabel}
            </span>
            <span class="text-sm font-semibold text-tt-text leading-snug break-words">
              {t(item.chapter.titleKey)}
            </span>
          </div>

          {#if !freeExploreEnabled}
            <div class="flex items-center gap-1 shrink-0 pt-0.5">
              {#if item.hasCertificate}
                <Certificate class="w-4 h-4 text-tt-primary" weight="fill" aria-hidden="true" />
              {/if}
              {#if item.isCompleted}
                <CheckCircle class="w-4 h-4 text-status-green" weight="fill" aria-hidden="true" />
              {:else if !item.isUnlocked}
                <LockSimple class="w-4 h-4 text-tt-text-secondary" weight="bold" aria-hidden="true" />
              {/if}
            </div>
          {/if}
        </div>

        {#if freeExploreEnabled}
          <div class="pl-8 text-[0.8125rem] text-tt-text-secondary leading-snug">
            {t('learning.sidebar.lessonsCountOnly', { total: item.chapter.levels.length })}
          </div>
        {:else}
          <div class="pl-8 flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[0.8125rem] text-tt-text-secondary">
            <span class="leading-snug">
              {t('learning.sidebar.stageAndStarProgress', {
                completedLevels: item.completedLevels,
                totalLevels: item.totalLevels,
                completedStages: item.completedStages,
                totalStages: item.totalStages,
              })}
            </span>
            <span class="inline-flex items-center gap-1 font-mono font-semibold text-tt-text shrink-0 tabular-nums">
              <Star class="w-3.5 h-3.5 text-status-yellow" weight="fill" aria-hidden="true" />
              {item.earnedStars}/{item.maxStars}
            </span>
          </div>

          <div class="ml-8 h-1 rounded-full bg-tt-surface-2 overflow-hidden">
            <div
              class="h-full w-full origin-left bg-tt-primary motion-safe:transition-transform duration-200"
              style:transform={`scaleX(${item.progressScale})`}
            ></div>
          </div>
        {/if}
      </button>
    {/each}
  </div>
</aside>

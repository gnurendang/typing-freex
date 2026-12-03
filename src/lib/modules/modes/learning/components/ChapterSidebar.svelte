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

  const summaryById = $derived.by(() => {
    const map: Record<string, ChapterProgressSummary> = {};
    for (const s of summaries) {
      map[s.chapterId] = s;
    }
    return map;
  });
</script>

<aside class="w-full lg:w-72 xl:w-80 shrink-0 flex flex-col gap-3 lg:sticky lg:top-4 [contain:layout_style]">
  <AppCard padding="p-3.5 sm:p-4">
    <div class="flex items-center justify-between gap-3">
      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold text-tt-text">{t('learning.sidebar.freeExploreLabel')}</div>
        <div class="text-xs text-tt-text-secondary leading-snug mt-0.5">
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
    {#each chapters as chapter (chapter.id)}
      {@const summary = summaryById[chapter.id]}
      {@const isSelected = chapter.id === selectedChapterId}
      {@const isUnlocked = summary?.isUnlocked ?? true}
      {@const isCompleted = summary?.isCompleted ?? false}
      {@const hasCertificate = summary?.hasCertificate ?? false}
      {@const earnedStars = summary?.earnedStars ?? 0}
      {@const fallbackSubCount = chapter.levels.reduce((acc, lv) => acc + lv.subLevels.length, 0)}
      {@const maxStars = summary?.maxStars ?? (fallbackSubCount > 0 ? fallbackSubCount * 3 : chapter.levels.length * 3)}
      {@const completedStages = summary?.completedSubLevels ?? 0}
      {@const totalStages = summary?.totalSubLevels ?? fallbackSubCount}
      {@const pct = maxStars > 0 ? Math.round((earnedStars / maxStars) * 100) : 0}
      {@const orderLabel = String(chapter.order).padStart(2, '0')}

      <button
        type="button"
        role="option"
        aria-selected={isSelected}
        class={[
          'w-full text-left px-3.5 py-3 rounded-xl motion-safe:transition-colors cursor-pointer min-h-[44px] flex flex-col gap-1.5',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary',
          isSelected
            ? 'bg-tt-surface-elevated ring-2 ring-tt-primary/70'
            : 'bg-tt-surface hover:bg-tt-surface-2',
          !freeExploreEnabled && !isUnlocked ? 'opacity-80' : '',
        ].join(' ')}
        onclick={() => onselectchapter(chapter.id)}
      >
        <div class="flex items-center justify-between gap-2.5 w-full">
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              class={[
                'w-6 h-6 rounded-md text-xs font-mono font-bold flex items-center justify-center shrink-0',
                isSelected
                  ? 'bg-tt-primary text-white'
                  : 'bg-tt-surface-2 text-tt-text-secondary',
              ].join(' ')}
            >
              {orderLabel}
            </span>
            <span class="text-sm font-semibold text-tt-text truncate">
              {t(chapter.titleKey)}
            </span>
          </div>

          {#if !freeExploreEnabled}
            <div class="flex items-center gap-1 shrink-0">
              {#if hasCertificate}
                <Certificate class="w-4 h-4 text-tt-primary" weight="fill" aria-hidden="true" />
              {/if}
              {#if isCompleted}
                <CheckCircle class="w-4 h-4 text-status-green" weight="fill" aria-hidden="true" />
              {:else if !isUnlocked}
                <LockSimple class="w-4 h-4 text-tt-text-secondary" weight="bold" aria-hidden="true" />
              {/if}
            </div>
          {/if}
        </div>

        {#if freeExploreEnabled}
          <div class="pl-8 text-xs text-tt-text-secondary">
            {t('learning.sidebar.lessonsCountOnly', { total: chapter.levels.length })}
          </div>
        {:else}
          <div class="pl-8 flex items-center justify-between gap-2 text-xs text-tt-text-secondary">
            <span class="truncate">
              {t('learning.sidebar.stageAndStarProgress', {
                completedLevels: summary?.completedLevels ?? 0,
                totalLevels: summary?.totalLevels ?? chapter.levels.length,
                completedStages,
                totalStages,
              })}
            </span>
            <span class="inline-flex items-center gap-1 font-mono font-semibold text-tt-text shrink-0 tabular-nums">
              <Star class="w-3.5 h-3.5 text-status-yellow" weight="fill" aria-hidden="true" />
              {earnedStars}/{maxStars}
            </span>
          </div>

          <div class="ml-8 h-1 rounded-full bg-tt-surface-2 overflow-hidden">
            <div
              class="h-full w-full origin-left bg-tt-primary motion-safe:transition-transform duration-200"
              style:transform={`scaleX(${Math.max(0, Math.min(1, pct / 100))})`}
            ></div>
          </div>
        {/if}
      </button>
    {/each}
  </div>
</aside>

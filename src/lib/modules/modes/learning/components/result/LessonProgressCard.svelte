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
  import type { LearningProgressDto } from '@/core/ipc/contracts';
  import type { LearningSubLevelDef } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppCard } from '#lib/shared/ui/index.js';
  import { FlagCheckered, GraduationCap, Trophy } from 'phosphor-svelte';
  import SubLevelStepper from '../SubLevelStepper.svelte';

  interface Props {
    subLevels: readonly LearningSubLevelDef[];
    levelTitle: string;
    activeSubLevelId: string | null;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    isFreeExplore: boolean;
    completedScreensCount: number;
    totalScreensCount: number;
    isFinalExamCompleted: boolean;
    isChapterFinaleLevel?: boolean;
    onselectsublevel: (subLevel: LearningSubLevelDef) => void;
  }

  let {
    subLevels,
    levelTitle,
    activeSubLevelId,
    subLevelProgressById,
    subLevelUnlockMap,
    isFreeExplore,
    completedScreensCount,
    totalScreensCount,
    isFinalExamCompleted,
    isChapterFinaleLevel = false,
    onselectsublevel,
  }: Props = $props();

  const { t } = useI18n();
</script>

<AppCard padding="p-4 sm:p-5">
  <div class="flex flex-col gap-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-sm sm:text-base font-bold text-tt-text">
        {t('learning.sublevels.lessonProgressTitle')}
      </h2>

      {#if !isFreeExplore}
        <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.8125rem] font-mono text-tt-text-secondary tabular-nums">
          <span>
            {t('learning.sublevels.screensCompletedCount', {
              completed: completedScreensCount,
              total: totalScreensCount,
            })}
          </span>
          {#if isFinalExamCompleted}
            <span aria-hidden="true">·</span>
            <span class="inline-flex items-center gap-1 font-sans font-semibold text-tt-primary">
              <Trophy class="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
              <span>{t('learning.sublevels.stepper.finalExamPassed')}</span>
            </span>
          {/if}
        </div>
      {/if}
    </div>

    <SubLevelStepper
      {subLevels}
      {levelTitle}
      {activeSubLevelId}
      {subLevelProgressById}
      {subLevelUnlockMap}
      freeExploreEnabled={isFreeExplore}
      {isChapterFinaleLevel}
      variant="result"
      {onselectsublevel}
    />

    <div class="border-t border-tt-separator/25 pt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[0.8125rem] text-tt-text-secondary">
      <span>
        {t('learning.sublevels.stepper.legendPractice', {
          count: Math.max(1, totalScreensCount - 1),
        })}
      </span>
      <span class="inline-flex items-center gap-1.5 font-medium text-tt-text">
        {#if isChapterFinaleLevel}
          <GraduationCap
            class="w-3.5 h-3.5 text-[var(--tt-chapter-finale-accent)] shrink-0"
            weight="fill"
            aria-hidden="true"
          />
          <span>
            {t('learning.sublevels.stepper.legendChapterFinale', {
              order: totalScreensCount,
            })}
          </span>
        {:else}
          <FlagCheckered class="w-3.5 h-3.5 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
          <span>
            {t('learning.sublevels.stepper.legendFinalExam', {
              order: totalScreensCount,
            })}
          </span>
        {/if}
      </span>
    </div>
  </div>
</AppCard>

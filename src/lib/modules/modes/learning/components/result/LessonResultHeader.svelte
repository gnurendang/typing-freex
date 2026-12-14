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
  import { CheckCircle, FlagCheckered, GraduationCap, Target, WarningCircle } from 'phosphor-svelte';
  import type { LessonResultHeaderViewModel } from '../../types/learning-ui.types.js';

  interface Props {
    header: LessonResultHeaderViewModel;
  }

  let { header }: Props = $props();

  const { t } = useI18n();
</script>

<div class="flex flex-col items-center text-center gap-2.5">
  <div class="flex items-center justify-center gap-2.5">
    {#if header.statusKind === 'retry'}
      <WarningCircle class="w-7 h-7 text-status-red shrink-0" weight="fill" aria-hidden="true" />
      <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-status-red">
        {t(header.titleKey, header.titleParams)}
      </h1>
    {:else if header.isChapterFinalStage}
      <GraduationCap
        class="w-7 h-7 text-[var(--tt-chapter-finale-accent)] shrink-0"
        weight="fill"
        aria-hidden="true"
      />
      <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-tt-text">
        {t(header.titleKey, header.titleParams)}
      </h1>
    {:else if header.statusKind === 'free_explore'}
      <Target class="w-7 h-7 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
      <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-tt-text">
        {t(header.titleKey, header.titleParams)}
      </h1>
    {:else}
      <CheckCircle class="w-7 h-7 text-status-green shrink-0" weight="fill" aria-hidden="true" />
      <h1 class="text-2xl sm:text-3xl font-bold tracking-tight text-tt-text">
        {t(header.titleKey, header.titleParams)}
      </h1>
    {/if}
  </div>

  {#if header.levelTitleKey}
    <p class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-tt-text-secondary tabular-nums">
      {#if header.chapterOrder !== null && header.chapterTitleKey}
        <span>
          {t('learning.result.chapterContext', {
            order: header.chapterOrder,
            title: t(header.chapterTitleKey),
          })}
        </span>
        <span aria-hidden="true">·</span>
      {/if}
      <span class="font-medium text-tt-text">{t(header.levelTitleKey)}</span>
      {#if header.showStageCounter}
        <span aria-hidden="true">·</span>
        <span>
          {t('learning.result.stageContext', {
            order: header.stageOrder,
            total: header.totalStages,
          })}
        </span>
      {/if}
      {#if header.isChapterFinalStage}
        <span aria-hidden="true">·</span>
        <span class="inline-flex items-center gap-1.5 font-semibold text-[var(--tt-chapter-finale-accent)]">
          <GraduationCap class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
          <span>{t('learning.result.chapterFinalStageTag')}</span>
        </span>
      {:else if header.isFinalExamStage}
        <span aria-hidden="true">·</span>
        <span class="inline-flex items-center gap-1.5 font-semibold text-tt-primary">
          <FlagCheckered class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
          <span>{t('learning.result.finalStageTag')}</span>
        </span>
      {/if}
    </p>
  {/if}

  {#if header.isFreeExplore}
    <div
      class="mt-1.5 w-full max-w-xl border-l-[3px] border-l-tt-primary bg-tt-surface-2/70 rounded-r-xl px-4 py-2.5 text-left text-[0.875rem] text-tt-text-secondary leading-relaxed"
      role="status"
    >
      {t('learning.result.freeExploreNotice')}
    </div>
  {/if}
</div>

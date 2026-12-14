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
  import { GraduationCap, Trophy } from 'phosphor-svelte';
  import type {
    LessonResultChapterFinaleViewModel,
    LessonResultStatusKind,
  } from '../../types/learning-ui.types.js';

  interface Props {
    chapterFinale: LessonResultChapterFinaleViewModel;
    statusKind: LessonResultStatusKind;
  }

  let { chapterFinale, statusKind }: Props = $props();

  const { t } = useI18n();

  const currentOrder = $derived(chapterFinale.currentChapterOrder ?? 1);
</script>

<div class="border-t border-tt-separator/35 pt-4">
  <div
    data-chapter-transition-banner="true"
    class="border-l-[3px] border-l-[var(--tt-chapter-finale-bar)] bg-[var(--tt-chapter-finale-bg)] rounded-r-xl px-4 py-3 flex items-start gap-3 text-left"
  >
    {#if chapterFinale.isCurriculumGrandFinale}
      <Trophy
        class="w-5 h-5 text-[var(--tt-chapter-finale-accent)] shrink-0 mt-0.5"
        weight="fill"
        aria-hidden="true"
      />
      <div class="flex flex-col gap-0.5 min-w-0">
        <p class="text-sm font-bold text-tt-text leading-snug">
          {t('learning.result.grandFinaleHeading')}
        </p>
        <p class="text-[0.8125rem] text-tt-text-secondary leading-relaxed">
          {t('learning.result.grandFinaleDesc')}
        </p>
      </div>
    {:else if chapterFinale.nextChapter}
      <GraduationCap
        class="w-5 h-5 text-[var(--tt-chapter-finale-accent)] shrink-0 mt-0.5"
        weight="fill"
        aria-hidden="true"
      />
      <div class="flex flex-col gap-0.5 min-w-0">
        <p class="text-sm font-bold text-tt-text leading-snug">
          {t('learning.result.nextChapterHeading', {
            order: chapterFinale.nextChapter.order,
            title: t(chapterFinale.nextChapter.titleKey),
          })}
        </p>
        <p class="text-[0.8125rem] text-tt-text-secondary leading-relaxed">
          {#if statusKind === 'free_explore'}
            {t('learning.result.nextChapterFreeExploreDesc', {
              nextOrder: chapterFinale.nextChapter.order,
            })}
          {:else if statusKind === 'passed'}
            {t('learning.result.nextChapterReadyDesc', {
              order: currentOrder,
              nextOrder: chapterFinale.nextChapter.order,
            })}
          {:else}
            {t('learning.result.nextChapterRetryDesc', {
              nextOrder: chapterFinale.nextChapter.order,
            })}
          {/if}
        </p>
      </div>
    {/if}
  </div>
</div>

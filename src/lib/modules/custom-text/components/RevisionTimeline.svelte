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
  import { GitDiff as PhGitDiff } from 'phosphor-svelte';
  import { AppCard, AppButton } from '#lib/shared/ui/index.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { formatShortCalendarDate } from '#lib/shared/utils/date-format.js';
  import type { TextRevision } from '@/core/ipc';
  import { resolveRevisionAgeSpec } from '../logic/editor-state.logic';

  interface Props {
    revisions: TextRevision[];
    activeRevision?: number;
    onopenDiff: (rev: number) => void;
    onrestore: (rev: number) => void;
  }

  let {
    revisions,
    activeRevision,
    onopenDiff,
    onrestore,
  }: Props = $props();

  const { t } = useI18n();

  function formatRevisionAge(isoString: string): string {
    const spec = resolveRevisionAgeSpec(isoString);
    switch (spec.kind) {
      case 'justNow':
        return t('customText.timeJustNow');
      case 'minutes':
        return t('customText.timeMinutesAgo', { count: spec.count });
      case 'hours':
        return t('customText.timeHoursAgo', { count: spec.count });
      case 'yesterday':
        return t('customText.timeYesterday');
      case 'days':
        return t('customText.timeDaysAgo', { count: spec.count });
      case 'date':
        return formatShortCalendarDate(spec.isoString);
    }
  }
</script>

<AppCard padding="p-5" class="[contain:layout_style]">
  <div class="space-y-3">
    <div class="flex items-baseline justify-between pb-2.5 border-b border-tt-separator/45">
      <h2 class="text-sm font-semibold text-tt-text">
        {t('customText.revisionsTitle')}
      </h2>
      <span class="text-[0.8125rem] font-medium tabular-nums text-tt-text-secondary">
        {revisions.length}
      </span>
    </div>

    {#if revisions.length > 0}
      <div class="space-y-3.5 max-h-[460px] overflow-y-auto pr-1">
        {#each revisions as rev, idx (rev.revision_number)}
          {@const isCurrent = activeRevision ? rev.revision_number === activeRevision : idx === 0}
          <div
            class={[
              'pl-3.5 border-l-2 space-y-2 py-0.5',
              isCurrent ? 'border-tt-primary' : 'border-tt-separator',
            ].join(' ')}
          >
            <!-- Revision Header & Diff Counts -->
            <div class="flex items-baseline justify-between gap-2 flex-wrap">
              <div class="flex items-baseline gap-2 flex-wrap">
                <span class="font-bold text-sm text-tt-text tabular-nums">
                  #{rev.revision_number}
                </span>

                {#if isCurrent}
                  <span class="text-[0.8125rem] font-semibold text-tt-primary">
                    {t('customText.revisionCurrent')}
                  </span>
                {/if}
              </div>

              {#if (rev.additions ?? 0) > 0 || (rev.deletions ?? 0) > 0}
                <div class="flex items-center gap-2 text-[0.8125rem] font-semibold tabular-nums">
                  {#if (rev.additions ?? 0) > 0}
                    <span
                      class="text-tt-gitdiff-add-accent"
                      title={t('customText.diffAdditionsLabel')}
                    >
                      +{rev.additions}
                    </span>
                  {/if}
                  {#if (rev.deletions ?? 0) > 0}
                    <span
                      class="text-tt-gitdiff-del-accent"
                      title={t('customText.diffDeletionsLabel')}
                    >
                      −{rev.deletions}
                    </span>
                  {/if}
                </div>
              {/if}
            </div>

            <!-- Timestamp & Word Count -->
            <div class="flex items-center justify-between text-[0.8125rem] text-tt-text-secondary">
              <span>{formatRevisionAge(rev.created_at)}</span>
              <span class="tabular-nums">
                {rev.word_count.toLocaleString()} {t('customText.words')}
              </span>
            </div>

            <!-- Snippet Preview -->
            <div class="text-[0.8125rem] text-tt-text-secondary line-clamp-2 leading-relaxed font-mono bg-tt-surface-2/60 px-3 py-2 rounded-lg">
              {rev.preview}
            </div>

            <!-- Accessible Actions -->
            <div class="flex items-center gap-2 pt-0.5">
              <AppButton
                outline
                inline
                class="min-h-[44px] px-3 text-[0.8125rem] font-semibold flex-1"
                title={t('customText.viewDiff')}
                onclick={() => onopenDiff(rev.revision_number)}
              >
                <PhGitDiff class="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t('customText.diff')}</span>
              </AppButton>

              {#if !isCurrent}
                <AppButton
                  tonal
                  inline
                  class="min-h-[44px] px-3 text-[0.8125rem] font-semibold flex-1"
                  onclick={() => onrestore(rev.revision_number)}
                >
                  {t('customText.restore')}
                </AppButton>
              {/if}
            </div>
          </div>
        {/each}
      </div>
    {:else}
      <div class="text-[0.8125rem] text-tt-text-secondary py-4 text-center">
        {t('customText.revisionsEmpty')}
      </div>
    {/if}
  </div>
</AppCard>

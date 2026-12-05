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
  import {
    CheckCircle as PhCheckCircle,
    MagicWand as PhMagicWand,
    ArrowCounterClockwise as PhArrowCounterClockwise,
    WarningCircle as PhWarningCircle,
    Info as PhInfo,
  } from 'phosphor-svelte';
  import {
    AppCard,
    AppButton,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { TextRevision } from '@/core/ipc';
  import type { GroupedIssueSummary } from '../logic/text-analysis';
  import {
    buildEditorTelemetryRows,
    resolveEditorQualitySummary,
  } from '../logic/editor-presenter.js';
  import type { EditorSidebarTab } from '../types/editor.types';
  import RevisionTimeline from './RevisionTimeline.svelte';

  interface Props {
    isEditing: boolean;
    sidebarTab: EditorSidebarTab;
    wordCount: number;
    charCount: number;
    lineCount: number;
    estimatedDuration: number;
    longestWord: string | null;
    groupedIssues: GroupedIssueSummary[];
    totalIssuesCount: number;
    hasAutoFixable: boolean;
    canUndoFix: boolean;
    revisions: TextRevision[];
    activeRevision?: number;
    onselectTab: (tab: EditorSidebarTab) => void;
    onfixIssues: () => void;
    onundoFix: () => void;
    onopenDiff: (rev: number) => void;
    onrestore: (rev: number) => void;
  }

  let {
    isEditing,
    sidebarTab,
    wordCount,
    charCount,
    lineCount,
    estimatedDuration,
    longestWord,
    groupedIssues,
    totalIssuesCount,
    hasAutoFixable,
    canUndoFix,
    revisions,
    activeRevision,
    onselectTab,
    onfixIssues,
    onundoFix,
    onopenDiff,
    onrestore,
  }: Props = $props();

  const { t } = useI18n();

  const telemetryRows = $derived.by(() =>
    buildEditorTelemetryRows(
      {
        wordCount,
        charCount,
        lineCount,
        estimatedDurationSecs: estimatedDuration,
        longestWord,
      },
      t,
    ),
  );

  const qualitySummary = $derived.by(() =>
    resolveEditorQualitySummary(totalIssuesCount, t),
  );
</script>

<div class="flex flex-col gap-4 [contain:layout_style]">
  {#if isEditing}
    <AppSegmented class="w-full">
      <AppSegmentedButton
        active={sidebarTab === 'overview'}
        class="min-h-[38px]"
        onclick={() => onselectTab('overview')}
      >
        {t('customText.tabOverview')}
      </AppSegmentedButton>
      <AppSegmentedButton
        active={sidebarTab === 'revisions'}
        class="min-h-[38px]"
        onclick={() => onselectTab('revisions')}
      >
        {t('customText.tabRevisions', { count: revisions.length })}
      </AppSegmentedButton>
    </AppSegmented>
  {/if}

  {#if !isEditing || sidebarTab === 'overview'}
    <!-- Unified Flat Sidebar Card: Text Telemetry + Typing Quality -->
    <AppCard padding="p-5" aria-live="polite">
      <div class="divide-y divide-tt-separator/40">
        <!-- Zone 1: Text Telemetry -->
        <section class="pb-4 space-y-3" aria-label={t('customText.textTelemetry')}>
          <h2 class="text-sm font-semibold text-tt-text">
            {t('customText.textTelemetry')}
          </h2>

          <dl class="space-y-2.5">
            {#each telemetryRows as row (row.id)}
              <div class="flex items-baseline justify-between gap-3">
                <dt class="text-[0.8125rem] font-medium text-tt-text-secondary shrink-0">
                  {row.label}
                </dt>
                <dd
                  class={[
                    'text-sm font-semibold truncate max-w-[170px]',
                    row.tabular ? 'tabular-nums' : '',
                    row.accent ? 'text-tt-primary' : 'text-tt-text',
                  ].filter(Boolean).join(' ')}
                  title={row.truncateTitle}
                >
                  {row.value}
                </dd>
              </div>
            {/each}
          </dl>
        </section>

        <!-- Zone 2: Typing Quality & Issues -->
        <section class="pt-4 space-y-3" aria-label={t('customText.typingQuality')}>
          <div class="flex items-baseline justify-between gap-2">
            <h2 class="text-sm font-semibold text-tt-text">
              {t('customText.typingQuality')}
            </h2>
            <span
              class={[
                'text-[0.8125rem] font-semibold tabular-nums',
                qualitySummary.isClean ? 'text-tt-success' : 'text-tt-extra',
              ].join(' ')}
            >
              {qualitySummary.statusLabel}
            </span>
          </div>

          {#if groupedIssues.length > 0}
            <div class="space-y-3">
              <div class="divide-y divide-tt-separator/35 max-h-60 overflow-y-auto pr-1">
                {#each groupedIssues as item (item.code)}
                  <div class="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div class="flex items-center justify-between gap-2">
                      <span class="flex items-center gap-1.5 text-[0.8125rem] font-semibold text-tt-text min-w-0">
                        {#if item.severity === 'Error'}
                          <PhWarningCircle class="w-4 h-4 text-tt-incorrect shrink-0" weight="bold" aria-hidden="true" />
                        {:else if item.severity === 'Warning'}
                          <PhWarningCircle class="w-4 h-4 text-tt-extra shrink-0" weight="bold" aria-hidden="true" />
                        {:else}
                          <PhInfo class="w-4 h-4 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
                        {/if}
                        <span class="truncate">{t(item.titleKey)}</span>
                      </span>
                      <span class="text-[0.8125rem] font-semibold text-tt-text-secondary tabular-nums shrink-0">
                        {item.count}×
                      </span>
                    </div>

                    {#if item.samples.length > 0}
                      <div class="flex gap-1.5 flex-wrap">
                        {#each item.samples as sample, sIdx (sIdx)}
                          <code class="font-mono text-[0.8125rem] px-1.5 py-0.5 rounded bg-tt-surface-2 text-tt-text-secondary">
                            {sample}
                          </code>
                        {/each}
                      </div>
                    {/if}
                  </div>
                {/each}
              </div>

              {#if hasAutoFixable}
                <AppButton
                  block
                  class="min-h-[44px] font-semibold text-sm"
                  onclick={onfixIssues}
                >
                  <PhMagicWand class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
                  <span>{t('customText.fixSafeIssues')}</span>
                </AppButton>
              {:else}
                <p class="text-[0.8125rem] text-tt-text-secondary leading-relaxed">
                  {t('customText.noAutoFixableHint')}
                </p>
              {/if}
            </div>
          {:else}
            <div class="text-[0.8125rem] text-tt-text-secondary flex items-start gap-2 leading-relaxed">
              <PhCheckCircle class="w-4 h-4 text-tt-success shrink-0 mt-0.5" weight="fill" aria-hidden="true" />
              <span>{t('customText.noIssues')}</span>
            </div>
          {/if}

          {#if canUndoFix}
            <AppButton
              block
              tonal
              class="min-h-[44px] font-semibold text-sm"
              onclick={onundoFix}
            >
              <PhArrowCounterClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t('customText.undoFix')}</span>
            </AppButton>
          {/if}
        </section>
      </div>
    </AppCard>
  {:else}
    <RevisionTimeline
      {revisions}
      {activeRevision}
      {onopenDiff}
      {onrestore}
    />
  {/if}
</div>

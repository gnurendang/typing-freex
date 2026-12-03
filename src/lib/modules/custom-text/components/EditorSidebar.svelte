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
    Article as PhArticle,
    Clock as PhClock,
    Sparkle as PhSparkle,
    CheckCircle as PhCheckCircle,
    MagicWand as PhMagicWand,
    ArrowCounterClockwise as PhArrowCounterClockwise,
    WarningCircle as PhWarningCircle,
    Info as PhInfo,
  } from 'phosphor-svelte';
  import {
    AppCard,
    AppBadge,
    AppButton,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';
  import { i18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { TextRevision } from '@/core/ipc';
  import type { GroupedIssueSummary } from '../logic/text-analysis';
  import { formatEstimatedDuration } from '../logic/editor-state.logic';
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

  const t = i18n.t;
  let durationLabel = $derived(formatEstimatedDuration(estimatedDuration));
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
    <!-- Card 1: Text Telemetry -->
    <AppCard padding="p-4" aria-live="polite">
      <div class="space-y-3">
        <div class="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-tt-text-secondary pb-2 border-b border-tt-separator/50">
          <span class="flex items-center gap-1.5">
            <PhArticle class="w-4 h-4 text-tt-primary" aria-hidden="true" />
            <span>{t('customText.textTelemetry')}</span>
          </span>
        </div>

        <div class="space-y-2.5 text-xs">
          <div class="flex items-center justify-between">
            <span class="text-tt-text-secondary font-medium">{t('customText.words')}</span>
            <span class="font-mono font-bold text-tt-text tabular-nums">{wordCount.toLocaleString()}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-tt-text-secondary font-medium">{t('customText.characters')}</span>
            <span class="font-mono font-bold text-tt-text tabular-nums">{charCount.toLocaleString()}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-tt-text-secondary font-medium">{t('customText.lines')}</span>
            <span class="font-mono font-bold text-tt-text tabular-nums">{lineCount.toLocaleString()}</span>
          </div>
          {#if longestWord}
            <div class="flex items-center justify-between gap-3">
              <span class="text-tt-text-secondary font-medium shrink-0">{t('customText.longestWord')}</span>
              <span
                class="font-mono text-xs text-tt-text truncate max-w-[160px]"
                title={longestWord}
              >
                {longestWord}
              </span>
            </div>
          {/if}
          <div class="flex items-center justify-between pt-2.5 border-t border-tt-separator/50">
            <span class="text-tt-text-secondary font-medium flex items-center gap-1.5">
              <PhClock class="w-4 h-4 text-tt-text-secondary" aria-hidden="true" />
              <span>{t('customText.estDuration')}</span>
            </span>
            <span class="font-mono text-tt-primary font-bold tabular-nums">{durationLabel}</span>
          </div>
        </div>
      </div>
    </AppCard>

    <!-- Card 2: Typing Quality & Issues -->
    <AppCard padding="p-4">
      <div class="space-y-3">
        <div class="flex items-center justify-between gap-2 pb-2 border-b border-tt-separator/50">
          <div class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-tt-text-secondary">
            <PhSparkle class="w-4 h-4 text-tt-primary" aria-hidden="true" />
            <span>{t('customText.typingQuality')}</span>
          </div>

          {#if totalIssuesCount > 0}
            <AppBadge variant="warning" size="md" class="text-xs">
              {t('customText.issuesCount', { count: totalIssuesCount })}
            </AppBadge>
          {:else}
            <AppBadge variant="success" size="md" class="text-xs">
              {#snippet icon()}
                <PhCheckCircle class="w-3.5 h-3.5" weight="bold" />
              {/snippet}
              <span>{t('customText.clean')}</span>
            </AppBadge>
          {/if}
        </div>

        {#if groupedIssues.length > 0}
          <div class="space-y-2.5">
            <div class="space-y-2 max-h-60 overflow-y-auto pr-1">
              {#each groupedIssues as item (item.code)}
                <div class="p-2.5 rounded-xl bg-tt-surface-2 border border-tt-separator/60 text-xs space-y-1.5">
                  <div class="flex items-center justify-between gap-2">
                    <span class="flex items-center gap-1.5 font-semibold text-tt-text min-w-0">
                      {#if item.severity === 'Error'}
                        <PhWarningCircle class="w-4 h-4 text-tt-incorrect shrink-0" weight="bold" aria-hidden="true" />
                      {:else if item.severity === 'Warning'}
                        <PhWarningCircle class="w-4 h-4 text-tt-extra shrink-0" weight="bold" aria-hidden="true" />
                      {:else}
                        <PhInfo class="w-4 h-4 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
                      {/if}
                      <span class="truncate">{t(item.titleKey)}</span>
                    </span>
                    <AppBadge variant="surface" size="sm" class="font-mono text-xs shrink-0">
                      {item.count}×
                    </AppBadge>
                  </div>

                  {#if item.samples.length > 0}
                    <div class="flex gap-1.5 flex-wrap">
                      {#each item.samples as sample, sIdx (sIdx)}
                        <code class="font-mono text-xs px-1.5 py-0.5 rounded bg-tt-surface border border-tt-separator/50 text-tt-text-secondary">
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
                rounded
                class="min-h-[44px] font-semibold text-xs sm:text-sm"
                onclick={onfixIssues}
              >
                <PhMagicWand class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
                <span>{t('customText.fixSafeIssues')}</span>
              </AppButton>
            {:else}
              <p class="text-xs text-tt-text-secondary leading-relaxed">
                {t('customText.noAutoFixableHint')}
              </p>
            {/if}
          </div>
        {:else}
          <div class="text-xs text-tt-text-secondary py-1 flex items-center gap-2 leading-relaxed">
            <PhCheckCircle class="w-4 h-4 text-tt-success shrink-0" weight="fill" aria-hidden="true" />
            <span>{t('customText.noIssues')}</span>
          </div>
        {/if}

        {#if canUndoFix}
          <AppButton
            block
            tonal
            rounded
            class="min-h-[44px] font-semibold text-xs sm:text-sm"
            onclick={onundoFix}
          >
            <PhArrowCounterClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('customText.undoFix')}</span>
          </AppButton>
        {/if}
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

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
    ArrowsLeftRight as PhArrowsLeftRight,
    ArrowsOutLineVertical as PhArrowsOutLineVertical,
    ArrowsInLineVertical as PhArrowsInLineVertical,
    Copy as PhCopy,
    Check as PhCheck,
    TextAlignLeft as PhTextAlignLeft,
  } from 'phosphor-svelte';
  import {
    AppSelect,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { RevisionDiffResult } from '@/core/ipc';
  import {
    buildDiffStatsSummary,
    isReversedDiffComparison,
    resolveDiffWrapButtonClass,
    toDiffCompareSelectOptions,
  } from '../../logic/diff-presenter.js';
  import type { DiffViewMode } from '../../types/diff.types';
  import type { RevisionCompareOption } from '../../types/editor.types';

  interface Props {
    diff: RevisionDiffResult | null;
    baseRevision: number;
    targetRevision: number;
    baseOptions: RevisionCompareOption[];
    targetOptions: RevisionCompareOption[];
    viewMode: DiffViewMode;
    wrapLines: boolean;
    hasCollapsibleContext: boolean;
    allContextExpanded: boolean;
    copiedPatch: boolean;
    onselectComparison: (baseRev: number, targetRev: number) => void;
    onswapRevisions: () => void;
    onviewModeChange: (mode: DiffViewMode) => void;
    ontoggleWrap: () => void;
    ontoggleExpandAll: () => void;
    oncopyPatch: () => void;
  }

  let {
    diff,
    baseRevision,
    targetRevision,
    baseOptions,
    targetOptions,
    viewMode,
    wrapLines,
    hasCollapsibleContext,
    allContextExpanded,
    copiedPatch,
    onselectComparison,
    onswapRevisions,
    onviewModeChange,
    ontoggleWrap,
    ontoggleExpandAll,
    oncopyPatch,
  }: Props = $props();

  const { t } = useI18n();

  const baseSelectOptions = $derived(toDiffCompareSelectOptions(baseOptions));
  const targetSelectOptions = $derived(toDiffCompareSelectOptions(targetOptions));
  const canSwap = $derived(baseRevision >= 1 && baseRevision !== targetRevision);
  const statsSummary = $derived(diff ? buildDiffStatsSummary(diff, t) : null);
  const isReversed = $derived(isReversedDiffComparison(baseRevision, targetRevision));
  const baseSelectId = 'tf-diff-base-select';
  const targetSelectId = 'tf-diff-target-select';
</script>

<div class="space-y-3.5 pb-4 border-b border-tt-separator/45 [contain:layout_style]">
  <!-- Top Controls Row: Base/Target Pickers + View/Action Controls -->
  <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
    <!-- Revision Selectors -->
    <div class="flex flex-wrap items-end gap-2.5">
      <div class="space-y-1 min-w-[156px]">
        <label for={baseSelectId} class="block text-[0.8125rem] font-medium text-tt-text-secondary">
          {t('customText.diffBaseLabel')}
        </label>
        <AppSelect
          id={baseSelectId}
          size="md"
          value={String(baseRevision)}
          options={baseSelectOptions}
          ariaLabel={t('customText.diffBaseLabel')}
          onchange={(val) => onselectComparison(Number(val), targetRevision)}
        />
      </div>

      <button
        type="button"
        class="min-h-[44px] min-w-[44px] rounded-lg bg-tt-surface hover:bg-tt-surface-2 border border-tt-separator/70 text-tt-text flex items-center justify-center motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed shrink-0"
        disabled={!canSwap}
        title={t('customText.diffSwapRevisions')}
        aria-label={t('customText.diffSwapRevisions')}
        onclick={onswapRevisions}
      >
        <PhArrowsLeftRight class="w-4 h-4" aria-hidden="true" />
      </button>

      <div class="space-y-1 min-w-[156px]">
        <label for={targetSelectId} class="block text-[0.8125rem] font-medium text-tt-text-secondary">
          {t('customText.diffTargetLabel')}
        </label>
        <AppSelect
          id={targetSelectId}
          size="md"
          value={String(targetRevision)}
          options={targetSelectOptions}
          ariaLabel={t('customText.diffTargetLabel')}
          onchange={(val) => onselectComparison(baseRevision, Number(val))}
        />
      </div>
    </div>

    <!-- View Mode & Diff Tools -->
    <div class="flex flex-wrap items-center gap-2">
      <AppSegmented rounded={false} strong>
        <AppSegmentedButton
          active={viewMode === 'unified'}
          class="min-h-[44px] text-[0.8125rem] px-3.5"
          onclick={() => onviewModeChange('unified')}
        >
          {t('customText.diffViewUnified')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={viewMode === 'split'}
          class="min-h-[44px] text-[0.8125rem] px-3.5"
          onclick={() => onviewModeChange('split')}
        >
          {t('customText.diffViewSplit')}
        </AppSegmentedButton>
      </AppSegmented>

      <button
        type="button"
        aria-pressed={wrapLines}
        class={[
          'min-h-[44px] px-3.5 rounded-lg border text-[0.8125rem] font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer',
          resolveDiffWrapButtonClass(wrapLines),
        ].join(' ')}
        onclick={ontoggleWrap}
      >
        <PhTextAlignLeft class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t('customText.diffWrapLines')}</span>
      </button>

      {#if hasCollapsibleContext}
        <button
          type="button"
          class="min-h-[44px] px-3.5 rounded-lg bg-tt-surface hover:bg-tt-surface-2 border border-tt-separator/70 text-tt-text text-[0.8125rem] font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer"
          onclick={ontoggleExpandAll}
        >
          {#if allContextExpanded}
            <PhArrowsInLineVertical class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('customText.diffCollapseAll')}</span>
          {:else}
            <PhArrowsOutLineVertical class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('customText.diffExpandAll')}</span>
          {/if}
        </button>
      {/if}

      {#if diff?.raw_diff}
        <button
          type="button"
          class="min-h-[44px] px-3.5 rounded-lg bg-tt-surface hover:bg-tt-surface-2 border border-tt-separator/70 text-tt-text text-[0.8125rem] font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer"
          onclick={oncopyPatch}
        >
          {#if copiedPatch}
            <PhCheck class="w-4 h-4 text-tt-success shrink-0" weight="bold" aria-hidden="true" />
            <span>{t('customText.diffPatchCopied')}</span>
          {:else}
            <PhCopy class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('customText.diffCopyPatch')}</span>
          {/if}
        </button>
      {/if}
    </div>
  </div>

  <!-- Bottom Row: Flat Semantic Summary Counts & Beginner Visual Legend -->
  <div class="pt-3 border-t border-tt-separator/35 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
    {#if statsSummary}
      <div class="flex items-center gap-3 flex-wrap text-[0.8125rem] font-semibold tabular-nums">
        <span class="text-tt-gitdiff-add-accent">{statsSummary.additionsText}</span>
        <span class="text-tt-separator" aria-hidden="true">·</span>
        <span class="text-tt-gitdiff-del-accent">{statsSummary.deletionsText}</span>
        <span class="text-tt-separator" aria-hidden="true">·</span>
        <span class="text-tt-text-secondary font-medium">{statsSummary.unchangedText}</span>
      </div>
    {/if}

    <!-- Beginner Legend (WCAG 1.4.1 non-color + label indicators) -->
    <div class="flex items-center gap-4 flex-wrap text-[0.8125rem] text-tt-text-secondary">
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-flex items-center justify-center w-5 h-5 rounded font-mono font-bold bg-tt-gitdiff-del-bg text-tt-gitdiff-del-fg border border-tt-gitdiff-del-accent/40" aria-hidden="true">−</span>
        <span>{t('customText.diffLegendRemoved')}</span>
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-flex items-center justify-center w-5 h-5 rounded font-mono font-bold bg-tt-gitdiff-add-bg text-tt-gitdiff-add-fg border border-tt-gitdiff-add-accent/40" aria-hidden="true">+</span>
        <span>{t('customText.diffLegendAdded')}</span>
      </span>
      <span class="inline-flex items-center gap-1.5">
        <del class="px-1.5 py-0.5 rounded font-mono font-semibold no-underline line-through bg-tt-gitdiff-del-word-bg text-tt-gitdiff-del-fg" aria-hidden="true">abc</del>
        <span>{t('customText.diffLegendModifiedOld')}</span>
      </span>
      <span class="inline-flex items-center gap-1.5">
        <ins class="px-1.5 py-0.5 rounded font-mono font-semibold no-underline underline decoration-2 underline-offset-2 bg-tt-gitdiff-add-word-bg text-tt-gitdiff-add-fg" aria-hidden="true">xyz</ins>
        <span>{t('customText.diffLegendModifiedNew')}</span>
      </span>
    </div>
  </div>

  {#if isReversed}
    <p
      role="status"
      class="text-[0.8125rem] text-tt-text bg-tt-surface-2 border-l-[3px] border-l-tt-primary px-3 py-2 rounded-r-md leading-relaxed"
    >
      {t('customText.diffReversedHint', { base: baseRevision, target: targetRevision })}
    </p>
  {/if}

  <p class="text-[0.8125rem] text-tt-text-secondary leading-relaxed max-w-[65ch]">
    {t('customText.diffBeginnerHint')}
  </p>
</div>

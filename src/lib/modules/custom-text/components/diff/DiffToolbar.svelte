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
    AppBadge,
    type SelectOption,
  } from '#lib/shared/ui/index.js';
  import { i18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { RevisionDiffResult } from '@/core/ipc';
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

  const t = i18n.t;

  function toSelectOptions(items: RevisionCompareOption[]): SelectOption[] {
    return items.map((opt) => ({
      value: opt.value,
      label: opt.label,
      badgeText: opt.isCurrent ? t('customText.revisionCurrent') : undefined,
      badgeTone: opt.isCurrent ? 'primary' : undefined,
    }));
  }

  let baseSelectOptions = $derived(toSelectOptions(baseOptions));
  let targetSelectOptions = $derived(toSelectOptions(targetOptions));
  let canSwap = $derived(baseRevision >= 1 && baseRevision !== targetRevision);
</script>

<div class="space-y-3 p-3.5 rounded-2xl bg-tt-surface-2 border border-tt-separator/70 [contain:layout_style]">
  <!-- Top Controls Row: Base/Target Pickers + View/Action Controls -->
  <div class="flex flex-col xl:flex-row xl:items-end justify-between gap-3">
    <!-- Revision Selectors -->
    <div class="flex flex-wrap items-end gap-2">
      <div class="space-y-1 min-w-[140px]">
        <span class="block text-xs font-semibold text-tt-text-secondary">
          {t('customText.diffBaseLabel')}
        </span>
        <AppSelect
          size="sm"
          value={String(baseRevision)}
          options={baseSelectOptions}
          ariaLabel={t('customText.diffBaseLabel')}
          onchange={(val) => onselectComparison(Number(val), targetRevision)}
        />
      </div>

      <button
        type="button"
        class="min-h-[40px] min-w-[40px] rounded-xl bg-tt-surface hover:bg-tt-surface-3 border border-tt-separator/70 text-tt-text flex items-center justify-center motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
        disabled={!canSwap}
        title={t('customText.diffSwapRevisions')}
        aria-label={t('customText.diffSwapRevisions')}
        onclick={onswapRevisions}
      >
        <PhArrowsLeftRight class="w-4 h-4" aria-hidden="true" />
      </button>

      <div class="space-y-1 min-w-[140px]">
        <span class="block text-xs font-semibold text-tt-text-secondary">
          {t('customText.diffTargetLabel')}
        </span>
        <AppSelect
          size="sm"
          value={String(targetRevision)}
          options={targetSelectOptions}
          ariaLabel={t('customText.diffTargetLabel')}
          onchange={(val) => onselectComparison(baseRevision, Number(val))}
        />
      </div>
    </div>

    <!-- View Mode & Diff Tools -->
    <div class="flex flex-wrap items-center gap-2">
      <AppSegmented class="bg-tt-surface border border-tt-separator/60">
        <AppSegmentedButton
          active={viewMode === 'unified'}
          class="min-h-[34px] text-xs px-3"
          onclick={() => onviewModeChange('unified')}
        >
          {t('customText.diffViewUnified')}
        </AppSegmentedButton>
        <AppSegmentedButton
          active={viewMode === 'split'}
          class="min-h-[34px] text-xs px-3"
          onclick={() => onviewModeChange('split')}
        >
          {t('customText.diffViewSplit')}
        </AppSegmentedButton>
      </AppSegmented>

      <button
        type="button"
        aria-pressed={wrapLines}
        class={[
          'min-h-[40px] px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer',
          wrapLines
            ? 'bg-tt-primary text-white border-tt-primary'
            : 'bg-tt-surface hover:bg-tt-surface-3 text-tt-text border-tt-separator/70',
        ].join(' ')}
        onclick={ontoggleWrap}
      >
        <PhTextAlignLeft class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t('customText.diffWrapLines')}</span>
      </button>

      {#if hasCollapsibleContext}
        <button
          type="button"
          class="min-h-[40px] px-3 rounded-xl bg-tt-surface hover:bg-tt-surface-3 border border-tt-separator/70 text-tt-text text-xs font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer"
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
          class="min-h-[40px] px-3 rounded-xl bg-tt-surface hover:bg-tt-surface-3 border border-tt-separator/70 text-tt-text text-xs font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer"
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

  <!-- Bottom Row: Summary Counts & Beginner Visual Legend -->
  <div class="pt-2.5 border-t border-tt-separator/50 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
    {#if diff}
      <div class="flex items-center gap-2 flex-wrap font-mono text-xs font-bold">
        <span class="px-2.5 py-1 rounded-md bg-tt-gitdiff-add-bg text-tt-gitdiff-add-fg">
          + {t('customText.diffAdditions', { count: diff.additions })}
        </span>
        <span class="px-2.5 py-1 rounded-md bg-tt-gitdiff-del-bg text-tt-gitdiff-del-fg">
          − {t('customText.diffDeletions', { count: diff.deletions })}
        </span>
        <AppBadge variant="surface" size="md" class="font-mono text-xs">
          {t('customText.diffUnchangedCount', { count: diff.equal })}
        </AppBadge>
      </div>
    {/if}

    <!-- Beginner Legend (WCAG 1.4.1 non-color + label indicators) -->
    <div class="flex items-center gap-3 flex-wrap text-xs text-tt-text-secondary">
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-flex items-center justify-center w-5 h-5 rounded font-mono font-bold bg-tt-gitdiff-del-bg text-tt-gitdiff-del-fg">−</span>
        <span>{t('customText.diffLegendRemoved')}</span>
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="inline-flex items-center justify-center w-5 h-5 rounded font-mono font-bold bg-tt-gitdiff-add-bg text-tt-gitdiff-add-fg">+</span>
        <span>{t('customText.diffLegendAdded')}</span>
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="px-1.5 py-0.5 rounded font-mono font-semibold bg-tt-gitdiff-add-word-bg text-tt-gitdiff-add-fg">abc</span>
        <span>{t('customText.diffLegendModified')}</span>
      </span>
    </div>
  </div>

  <p class="text-xs text-tt-text-secondary leading-relaxed">
    {t('customText.diffBeginnerHint')}
  </p>
</div>

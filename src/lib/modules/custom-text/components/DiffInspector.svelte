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
    ClockCounterClockwise as PhClockCounterClockwise,
  } from 'phosphor-svelte';
  import { AppDialog, AppButton } from '#lib/shared/ui/index.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { RevisionDiffResult, TextRevision } from '@/core/ipc';
  import {
    pairModifiedLines,
    groupIntoHunks,
  } from '../logic/diff-tokenizer';
  import {
    areAllContextHunksExpanded,
    buildRevisionCompareOptions,
    canRestoreRevision,
    formatComparisonLabel,
    hasCollapsibleContextHunks,
  } from '../logic/diff-presenter';
  import type { DiffDisplayLine, DiffViewMode } from '../types/diff.types';
  import DiffToolbar from './diff/DiffToolbar.svelte';
  import DiffUnifiedView from './diff/DiffUnifiedView.svelte';
  import DiffSplitView from './diff/DiffSplitView.svelte';

  interface Props {
    opened: boolean;
    diff: RevisionDiffResult | null;
    revisions: TextRevision[];
    activeRevision?: number;
    baseRevision: number;
    targetRevision: number;
    isLoading: boolean;
    onselectComparison: (baseRev: number, targetRev: number) => void;
    onswapRevisions: () => void;
    onclose: () => void;
    onrestore: (rev: number) => void;
  }

  let {
    opened,
    diff,
    revisions,
    activeRevision,
    baseRevision,
    targetRevision,
    isLoading,
    onselectComparison,
    onswapRevisions,
    onclose,
    onrestore,
  }: Props = $props();

  const { t } = useI18n();

  let viewMode = $state<DiffViewMode>('unified');
  let wrapLines = $state(true);
  let expandedHunks = $state<Record<string, boolean>>({});
  let copiedPatch = $state(false);
  let copyError = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | null = null;

  let displayLines = $derived.by<DiffDisplayLine[]>(() => {
    if (!diff || !diff.lines || diff.lines.length === 0) return [];
    return pairModifiedLines(diff.lines);
  });

  let hunks = $derived.by(() => groupIntoHunks(displayLines, 3));
  let hasCollapsibleContext = $derived(hasCollapsibleContextHunks(hunks));
  let allContextExpanded = $derived(areAllContextHunksExpanded(hunks, expandedHunks));

  let baseOptions = $derived(
    buildRevisionCompareOptions(revisions, activeRevision, {
      includeInitialZero: true,
      initialEmptyLabel: t('customText.diffInitialEmpty'),
      currentTagLabel: t('customText.revisionCurrent'),
    })
  );

  let targetOptions = $derived(
    buildRevisionCompareOptions(revisions, activeRevision, {
      includeInitialZero: false,
      initialEmptyLabel: t('customText.diffInitialEmpty'),
      currentTagLabel: t('customText.revisionCurrent'),
    })
  );

  let canRestoreTarget = $derived(
    canRestoreRevision(diff?.target_revision, activeRevision)
  );

  let isSameRevision = $derived(
    diff !== null && diff.base_revision === diff.target_revision
  );

  let hasLineChanges = $derived(
    diff !== null && (diff.additions > 0 || diff.deletions > 0)
  );

  $effect(() => {
    // Reset expanded hunk state and copy indicator whenever the compared pair changes
    void diff?.base_revision;
    void diff?.target_revision;
    expandedHunks = {};
    copiedPatch = false;
    copyError = false;
  });

  $effect(() => {
    return () => {
      if (copyTimer) {
        clearTimeout(copyTimer);
        copyTimer = null;
      }
    };
  });

  function toggleHunk(hunkId: string) {
    expandedHunks = {
      ...expandedHunks,
      [hunkId]: !expandedHunks[hunkId],
    };
  }

  function toggleExpandAll() {
    const nextState = !allContextExpanded;
    const nextMap: Record<string, boolean> = {};
    for (const h of hunks) {
      if (h.type === 'context') {
        nextMap[h.id] = nextState;
      }
    }
    expandedHunks = nextMap;
  }

  async function handleCopyPatch() {
    if (!diff?.raw_diff) return;
    copyError = false;
    try {
      await navigator.clipboard.writeText(diff.raw_diff);
      copiedPatch = true;
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copiedPatch = false;
        copyTimer = null;
      }, 2000);
    } catch {
      copiedPatch = false;
      copyError = true;
    }
  }
</script>

<AppDialog
  {opened}
  maxWidth="max-w-5xl"
  showCloseButton={true}
  onbackdropClick={onclose}
>
  {#snippet titleSlot()}
    <span class="flex flex-col">
      <span>{t('customText.diffTitle')}</span>
      <span class="text-[0.8125rem] font-normal text-tt-text-secondary tabular-nums mt-0.5">
        {formatComparisonLabel(baseRevision, targetRevision, t('customText.diffInitialEmpty'), t)}
      </span>
    </span>
  {/snippet}

  <div class="space-y-4 [contain:layout_style]">
    <DiffToolbar
      {diff}
      {baseRevision}
      {targetRevision}
      {baseOptions}
      {targetOptions}
      {viewMode}
      {wrapLines}
      {hasCollapsibleContext}
      {allContextExpanded}
      {copiedPatch}
      {onselectComparison}
      {onswapRevisions}
      onviewModeChange={(mode) => (viewMode = mode)}
      ontoggleWrap={() => (wrapLines = !wrapLines)}
      ontoggleExpandAll={toggleExpandAll}
      oncopyPatch={handleCopyPatch}
    />

    {#if copiedPatch}
      <p role="status" aria-live="polite" class="sr-only">
        {t('customText.diffPatchCopied')}
      </p>
    {/if}

    {#if copyError}
      <p
        role="alert"
        class="text-[0.8125rem] font-medium text-tt-incorrect bg-tt-gitdiff-del-bg border border-tt-gitdiff-del-accent/40 rounded-lg px-3.5 py-2"
      >
        {t('customText.diffCopyFailed')}
      </p>
    {/if}

    {#if isLoading}
      <div
        role="status"
        aria-live="polite"
        class="py-16 text-center text-tt-text-secondary text-sm flex flex-col items-center justify-center gap-3"
      >
        <div class="w-6 h-6 border-2 border-tt-primary border-t-transparent rounded-full animate-spin" aria-hidden="true"></div>
        <span>{t('common.loading')}</span>
      </div>
    {:else if diff && displayLines.length > 0 && hasLineChanges}
      {#if viewMode === 'split'}
        <DiffSplitView
          baseRevision={diff.base_revision}
          targetRevision={diff.target_revision}
          {hunks}
          {expandedHunks}
          {wrapLines}
          ontoggleHunk={toggleHunk}
        />
      {:else}
        <DiffUnifiedView
          baseRevision={diff.base_revision}
          targetRevision={diff.target_revision}
          {hunks}
          {expandedHunks}
          {wrapLines}
          ontoggleHunk={toggleHunk}
        />
      {/if}
    {:else}
      <div class="py-12 text-center text-sm text-tt-text-secondary space-y-2">
        <PhCheckCircle class="w-8 h-8 text-tt-success mx-auto" weight="bold" aria-hidden="true" />
        <div class="font-bold text-tt-text">{t('customText.diffNoChanges')}</div>
        {#if isSameRevision}
          <p class="text-[0.8125rem] text-tt-text-secondary max-w-md mx-auto leading-relaxed">
            {t('customText.diffSameRevisionsHint')}
          </p>
        {/if}
      </div>
    {/if}
  </div>

  {#snippet buttonsSlot()}
    <div class="w-full flex items-center justify-between gap-3">
      <AppButton
        tonal
        inline
        class="min-h-[44px] px-5 font-semibold text-sm"
        onclick={onclose}
      >
        {t('customText.closeDiff')}
      </AppButton>

      {#if diff && canRestoreTarget}
        <AppButton
          inline
          class="min-h-[44px] px-5 font-semibold text-sm"
          onclick={() => onrestore(diff.target_revision)}
        >
          <PhClockCounterClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('customText.restoreThisRevisionWithNum', { rev: diff.target_revision })}</span>
        </AppButton>
      {/if}
    </div>
  {/snippet}
</AppDialog>

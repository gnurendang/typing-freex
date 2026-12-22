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
  import { buildSplitDiffRows } from '../../logic/diff-tokenizer';
  import {
    formatRevisionToken,
    getDiffLineAriaPrefix,
  } from '../../logic/diff-presenter.js';
  import type { DiffHunk } from '../../types/diff.types';
  import DiffHunkToggle from './DiffHunkToggle.svelte';
  import DiffInlineSegments from './DiffInlineSegments.svelte';

  interface Props {
    baseRevision: number;
    targetRevision: number;
    hunks: DiffHunk[];
    expandedHunks: Readonly<Record<string, boolean>>;
    wrapLines: boolean;
    ontoggleHunk: (hunkId: string) => void;
  }

  let {
    baseRevision,
    targetRevision,
    hunks,
    expandedHunks,
    wrapLines,
    ontoggleHunk,
  }: Props = $props();

  const { t } = useI18n();
  const contentClass = $derived(
    wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
  );
  const gridWidthClass = $derived(wrapLines ? 'min-w-full' : 'min-w-[680px] w-max md:min-w-full');
  const baseToken = $derived(formatRevisionToken(baseRevision, t('customText.diffInitialEmpty')));
  const targetToken = $derived(formatRevisionToken(targetRevision, t('customText.diffInitialEmpty')));
</script>

<div class="rounded-xl border border-tt-separator/70 bg-tt-surface overflow-hidden font-mono text-[0.8125rem] sm:text-sm max-h-[55vh] overflow-y-auto overflow-x-auto flex flex-col">
  <div class={gridWidthClass}>
    <!-- Sticky Dual-Pane Header -->
    <div class="sticky top-0 z-10 grid grid-cols-1 md:grid-cols-2 bg-tt-surface-2 border-b border-tt-separator text-[0.8125rem] font-semibold text-tt-text-secondary select-none font-sans">
      <div class="px-3.5 py-2 md:border-r border-tt-separator/70 flex items-center justify-between gap-2">
        <span>{t('customText.diffOldPane', { rev: baseToken })}</span>
        <span class="md:hidden text-[0.8125rem] font-normal text-tt-text-secondary">
          / {t('customText.diffNewPane', { rev: targetToken })}
        </span>
      </div>
      <div class="px-3.5 py-2 hidden md:flex items-center justify-between">
        <span>{t('customText.diffNewPane', { rev: targetToken })}</span>
      </div>
    </div>

    <!-- Split Hunks -->
    <div class="divide-y divide-tt-separator/30">
      {#each hunks as hunk (hunk.id)}
        {#if hunk.type === 'context' && !expandedHunks[hunk.id]}
          <DiffHunkToggle
            headerLabel={hunk.headerLabel}
            hiddenCount={hunk.collapsedCount ?? hunk.lines.length}
            ontoggle={() => ontoggleHunk(hunk.id)}
          />
        {:else}
          {@const splitRows = buildSplitDiffRows(hunk.lines)}
          {#if hunk.type === 'change'}
            <div class="px-3.5 py-1.5 bg-tt-gitdiff-hunk-bg text-tt-gitdiff-hunk-fg border-y border-tt-gitdiff-hunk-border text-[0.8125rem] font-mono select-none">
              {hunk.headerLabel}
            </div>
          {/if}

          {#each splitRows as row (row.id)}
            <div class="grid grid-cols-1 md:grid-cols-2 select-text">
              <!-- Left Pane (Old / Base) -->
              <div
                class={[
                  'flex items-stretch md:border-r border-tt-separator/50 min-w-0 leading-relaxed',
                  row.left.kind === 'delete' || row.left.kind === 'modified'
                    ? 'bg-tt-gitdiff-del-bg border-l-[3px] border-l-tt-gitdiff-del-accent'
                    : row.left.kind === 'empty'
                      ? 'bg-tt-gitdiff-empty-bg hidden md:flex'
                      : 'hover:bg-tt-surface-2/50',
                ].join(' ')}
              >
                <div
                  class={[
                    'w-12 shrink-0 text-right pr-2 py-1 text-[0.8125rem] select-none tabular-nums font-mono border-r border-tt-separator/40',
                    row.left.kind === 'delete' || row.left.kind === 'modified'
                      ? 'bg-tt-gitdiff-del-gutter-bg text-tt-gitdiff-del-fg font-semibold'
                      : 'text-tt-text-secondary',
                  ].join(' ')}
                >
                  {row.left.lineNum ?? ''}
                </div>
                <div
                  class={[
                    'w-7 shrink-0 text-center py-1 text-[0.8125rem] font-mono font-bold select-none border-r border-tt-separator/40',
                    row.left.kind === 'delete' || row.left.kind === 'modified'
                      ? 'bg-tt-gitdiff-del-gutter-bg text-tt-gitdiff-del-fg'
                      : 'text-tt-text-secondary',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  {row.left.kind === 'delete' || row.left.kind === 'modified' ? '−' : ''}
                </div>
                <div
                  class={[
                    'flex-1 py-1 px-3 text-[0.8125rem] sm:text-sm font-mono min-w-0',
                    contentClass,
                    row.left.kind === 'delete' || row.left.kind === 'modified'
                      ? 'text-tt-gitdiff-del-fg'
                      : 'text-tt-text',
                  ].join(' ')}
                >
                  {#if row.left.kind !== 'empty'}
                    <span class="md:hidden text-[0.8125rem] font-sans font-medium text-tt-text-secondary mr-1.5 select-none">
                      {baseToken}
                    </span>
                    <span class="sr-only">{getDiffLineAriaPrefix(
                        row.left.kind === 'modified'
                          ? 'modified_old'
                          : row.left.kind === 'delete'
                            ? 'removed'
                            : 'unchanged',
                        t,
                      )} </span>
                    <DiffInlineSegments
                      segments={row.left.segments}
                      fallbackText={row.left.text}
                      highlightKind="delete"
                    />
                  {:else}
                    &nbsp;
                  {/if}
                </div>
              </div>

              <!-- Right Pane (New / Target) -->
              <div
                class={[
                  'flex items-stretch min-w-0 leading-relaxed border-t md:border-t-0 border-tt-separator/30',
                  row.right.kind === 'insert' || row.right.kind === 'modified'
                    ? 'bg-tt-gitdiff-add-bg border-l-[3px] border-l-tt-gitdiff-add-accent md:border-l-0'
                    : row.right.kind === 'empty'
                      ? 'bg-tt-gitdiff-empty-bg hidden md:flex'
                      : 'hover:bg-tt-surface-2/50',
                ].join(' ')}
              >
                <div
                  class={[
                    'w-12 shrink-0 text-right pr-2 py-1 text-[0.8125rem] select-none tabular-nums font-mono border-r border-tt-separator/40',
                    row.right.kind === 'insert' || row.right.kind === 'modified'
                      ? 'bg-tt-gitdiff-add-gutter-bg text-tt-gitdiff-add-fg font-semibold'
                      : 'text-tt-text-secondary',
                  ].join(' ')}
                >
                  {row.right.lineNum ?? ''}
                </div>
                <div
                  class={[
                    'w-7 shrink-0 text-center py-1 text-[0.8125rem] font-mono font-bold select-none border-r border-tt-separator/40',
                    row.right.kind === 'insert' || row.right.kind === 'modified'
                      ? 'bg-tt-gitdiff-add-gutter-bg text-tt-gitdiff-add-fg'
                      : 'text-tt-text-secondary',
                  ].join(' ')}
                  aria-hidden="true"
                >
                  {row.right.kind === 'insert' || row.right.kind === 'modified' ? '+' : ''}
                </div>
                <div
                  class={[
                    'flex-1 py-1 px-3 text-[0.8125rem] sm:text-sm font-mono min-w-0',
                    contentClass,
                    row.right.kind === 'insert' || row.right.kind === 'modified'
                      ? 'text-tt-gitdiff-add-fg'
                      : 'text-tt-text',
                  ].join(' ')}
                >
                  {#if row.right.kind !== 'empty'}
                    <span class="md:hidden text-[0.8125rem] font-sans font-medium text-tt-text-secondary mr-1.5 select-none">
                      {targetToken}
                    </span>
                    <span class="sr-only">{getDiffLineAriaPrefix(
                        row.right.kind === 'modified'
                          ? 'modified_new'
                          : row.right.kind === 'insert'
                            ? 'added'
                            : 'unchanged',
                        t,
                      )} </span>
                    <DiffInlineSegments
                      segments={row.right.segments}
                      fallbackText={row.right.text}
                      highlightKind="insert"
                    />
                  {:else}
                    &nbsp;
                  {/if}
                </div>
              </div>
            </div>
          {/each}
        {/if}
      {/each}
    </div>
  </div>
</div>

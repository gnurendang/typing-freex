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
  import { ArrowsDownUp as PhArrowsDownUp } from 'phosphor-svelte';
  import { i18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { DiffHunk } from '../../types/diff.types';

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

  const t = i18n.t;
  let contentClass = $derived(
    wrapLines ? 'whitespace-pre-wrap break-words' : 'whitespace-pre'
  );
</script>

<div class="rounded-xl border border-tt-separator/70 bg-tt-surface overflow-hidden font-mono text-[0.8125rem] sm:text-sm max-h-[55vh] overflow-y-auto overflow-x-auto flex flex-col">
  <!-- Sticky Column Header -->
  <div class="sticky top-0 z-10 flex items-stretch bg-tt-surface-2 border-b border-tt-separator text-[0.8125rem] font-semibold text-tt-text-secondary select-none font-sans min-w-full">
    <div class="w-12 shrink-0 text-right pr-2.5 py-2 border-r border-tt-separator/60 font-mono tabular-nums">
      #{baseRevision}
    </div>
    <div class="w-12 shrink-0 text-right pr-2.5 py-2 border-r border-tt-separator/60 font-mono tabular-nums">
      #{targetRevision}
    </div>
    <div class="w-8 shrink-0 text-center py-2 border-r border-tt-separator/60 font-mono">
      +/-
    </div>
    <div class="flex-1 px-3.5 py-2">
      {t('customText.diffContentHeader')}
    </div>
  </div>

  <!-- Hunks -->
  <div class="divide-y divide-tt-separator/30 min-w-full">
    {#each hunks as hunk (hunk.id)}
      {#if hunk.type === 'context' && !expandedHunks[hunk.id]}
        <button
          type="button"
          class="w-full min-h-[44px] py-2 px-4 bg-tt-gitdiff-hunk-bg hover:brightness-95 text-tt-gitdiff-hunk-fg text-[0.8125rem] font-sans font-semibold flex items-center justify-center gap-2.5 cursor-pointer select-none border-y border-tt-gitdiff-hunk-border"
          onclick={() => ontoggleHunk(hunk.id)}
        >
          <PhArrowsDownUp class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span class="font-mono text-[0.8125rem]">{hunk.headerLabel}</span>
          <span>·</span>
          <span>{t('customText.diffShowHidden', { count: hunk.collapsedCount ?? hunk.lines.length })}</span>
        </button>
      {:else}
        {#if hunk.type === 'change'}
          <div class="flex items-center gap-3 px-3.5 py-1.5 bg-tt-gitdiff-hunk-bg text-tt-gitdiff-hunk-fg border-y border-tt-gitdiff-hunk-border text-[0.8125rem] font-mono select-none">
            <span>{hunk.headerLabel}</span>
          </div>
        {/if}

        {#each hunk.lines as line, lIdx (lIdx)}
          {#if line.tag === 'modified'}
            <!-- Old Line Portion -->
            <div class="flex items-stretch select-text leading-relaxed bg-tt-gitdiff-del-bg border-l-[3px] border-tt-gitdiff-del-accent">
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-del-gutter-bg text-tt-gitdiff-del-fg font-bold">
                {line.oldLineNum ?? ''}
              </div>
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-del-gutter-bg/60 text-tt-gitdiff-del-fg"></div>
              <div class="w-8 shrink-0 text-center py-1 text-xs font-mono font-bold select-none border-r border-tt-separator/40 bg-tt-gitdiff-del-gutter-bg text-tt-gitdiff-del-fg">
                −
              </div>
              <div class="flex-1 {contentClass} py-1 px-3.5 text-xs sm:text-sm font-mono text-tt-gitdiff-del-fg min-w-0">
                {#if line.oldSegments && line.oldSegments.length > 0}
                  {#each line.oldSegments as seg, sIdx (sIdx)}
                    {#if seg.type === 'delete'}
                      <span class="bg-tt-gitdiff-del-word-bg text-tt-gitdiff-del-fg font-bold px-0.5 rounded-xs">{seg.text}</span>
                    {:else}
                      <span>{seg.text}</span>
                    {/if}
                  {/each}
                {:else}
                  {line.text && line.text.length > 0 ? line.text : '\u00A0'}
                {/if}
              </div>
            </div>

            <!-- New Line Portion -->
            <div class="flex items-stretch select-text leading-relaxed bg-tt-gitdiff-add-bg border-l-[3px] border-tt-gitdiff-add-accent">
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-add-gutter-bg/60 text-tt-gitdiff-add-fg"></div>
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-add-gutter-bg text-tt-gitdiff-add-fg font-bold">
                {line.newLineNum ?? ''}
              </div>
              <div class="w-8 shrink-0 text-center py-1 text-xs font-mono font-bold select-none border-r border-tt-separator/40 bg-tt-gitdiff-add-gutter-bg text-tt-gitdiff-add-fg">
                +
              </div>
              <div class="flex-1 {contentClass} py-1 px-3.5 text-xs sm:text-sm font-mono text-tt-gitdiff-add-fg min-w-0">
                {#if line.newSegments && line.newSegments.length > 0}
                  {#each line.newSegments as seg, sIdx (sIdx)}
                    {#if seg.type === 'insert'}
                      <span class="bg-tt-gitdiff-add-word-bg text-tt-gitdiff-add-fg font-bold px-0.5 rounded-xs">{seg.text}</span>
                    {:else}
                      <span>{seg.text}</span>
                    {/if}
                  {/each}
                {:else}
                  {line.text && line.text.length > 0 ? line.text : '\u00A0'}
                {/if}
              </div>
            </div>
          {:else if line.tag === 'insert'}
            <div class="flex items-stretch select-text leading-relaxed bg-tt-gitdiff-add-bg border-l-[3px] border-tt-gitdiff-add-accent">
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-add-gutter-bg/60"></div>
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-add-gutter-bg text-tt-gitdiff-add-fg font-bold">
                {line.newLineNum ?? ''}
              </div>
              <div class="w-8 shrink-0 text-center py-1 text-xs font-mono font-bold select-none border-r border-tt-separator/40 bg-tt-gitdiff-add-gutter-bg text-tt-gitdiff-add-fg">
                +
              </div>
              <div class="flex-1 {contentClass} py-1 px-3.5 text-xs sm:text-sm font-mono text-tt-gitdiff-add-fg min-w-0">
                {line.text && line.text.length > 0 ? line.text : '\u00A0'}
              </div>
            </div>
          {:else if line.tag === 'delete'}
            <div class="flex items-stretch select-text leading-relaxed bg-tt-gitdiff-del-bg border-l-[3px] border-tt-gitdiff-del-accent">
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-del-gutter-bg text-tt-gitdiff-del-fg font-bold">
                {line.oldLineNum ?? ''}
              </div>
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 bg-tt-gitdiff-del-gutter-bg/60"></div>
              <div class="w-8 shrink-0 text-center py-1 text-xs font-mono font-bold select-none border-r border-tt-separator/40 bg-tt-gitdiff-del-gutter-bg text-tt-gitdiff-del-fg">
                −
              </div>
              <div class="flex-1 {contentClass} py-1 px-3.5 text-xs sm:text-sm font-mono text-tt-gitdiff-del-fg min-w-0">
                {line.text && line.text.length > 0 ? line.text : '\u00A0'}
              </div>
            </div>
          {:else}
            <div class="flex items-stretch select-text leading-relaxed hover:bg-tt-surface-2/50">
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 text-tt-text-secondary">
                {line.oldLineNum ?? ''}
              </div>
              <div class="w-12 shrink-0 text-right pr-2.5 py-1 text-xs select-none tabular-nums font-mono border-r border-tt-separator/40 text-tt-text-secondary">
                {line.newLineNum ?? ''}
              </div>
              <div class="w-8 shrink-0 text-center py-1 text-xs font-mono select-none border-r border-tt-separator/40 text-tt-text-secondary" aria-hidden="true">
                ·
              </div>
              <div class="flex-1 {contentClass} py-1 px-3.5 text-xs sm:text-sm font-mono text-tt-text min-w-0">
                {line.text && line.text.length > 0 ? line.text : '\u00A0'}
              </div>
            </div>
          {/if}
        {/each}
      {/if}
    {/each}
  </div>
</div>

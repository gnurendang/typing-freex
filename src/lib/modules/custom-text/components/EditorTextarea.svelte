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
  import { onDestroy, onMount } from 'svelte';
  import {
    TextT as PhTextT,
    Copy as PhCopy,
    Eraser as PhEraser,
  } from 'phosphor-svelte';
  import { i18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    readMirrorLineHeights,
    readTextareaMetrics,
  } from '../logic/gutter-dom-reader';
  import {
    calculateGutterLinesFromHeights,
    calculateMirrorWidth,
    type GutterItem,
  } from '../logic/gutter-measurer';
  import { computeCursorPosition } from '../logic/editor-state.logic';

  interface Props {
    body: string;
    lineCount: number;
    charCount: number;
    maxChars?: number;
    oncopied?: () => void;
  }

  let {
    body = $bindable(),
    lineCount,
    charCount,
    maxChars = 50000,
    oncopied,
  }: Props = $props();

  const t = i18n.t;
  const MIRROR_CHAR_LIMIT = 15_000;
  const MIRROR_LINE_LIMIT = 600;

  let textareaEl = $state<HTMLTextAreaElement | null>(null);
  let gutterEl = $state<HTMLDivElement | null>(null);
  let mirrorEl = $state<HTMLDivElement | null>(null);
  let mirrorWidth = $state(500);
  let activeLineNumber = $state(1);
  let activeColumnNumber = $state(1);
  let resizeObserver: ResizeObserver | null = null;
  let updateScheduled = false;

  let gutterLines = $state<GutterItem[]>([
    { lineNum: 1, isWrap: false },
  ]);

  let logicalLines = $derived(body.length > 0 ? body.split('\n') : ['']);
  let useMirrorWrapMeasurement = $derived(
    body.length <= MIRROR_CHAR_LIMIT && logicalLines.length <= MIRROR_LINE_LIMIT
  );

  function syncScroll() {
    if (textareaEl && gutterEl) {
      gutterEl.scrollTop = textareaEl.scrollTop;
    }
  }

  function handleGutterWheel(e: WheelEvent) {
    if (textareaEl) {
      textareaEl.scrollTop += e.deltaY;
    }
  }

  function updateCursorTelemetry() {
    if (!textareaEl) return;
    const pos = computeCursorPosition(body, textareaEl.selectionStart ?? 0);
    activeLineNumber = pos.line;
    activeColumnNumber = pos.column;
  }

  function buildLogicalGutterFallback(count: number): GutterItem[] {
    const safeCount = Math.max(1, count);
    const items: GutterItem[] = new Array(safeCount);
    for (let i = 0; i < safeCount; i++) {
      items[i] = { lineNum: i + 1, isWrap: false };
    }
    return items;
  }

  function scheduleGutterUpdate() {
    if (!useMirrorWrapMeasurement) {
      gutterLines = buildLogicalGutterFallback(logicalLines.length);
      return;
    }
    if (updateScheduled) return;
    updateScheduled = true;
    requestAnimationFrame(() => {
      updateScheduled = false;
      measureAndSync();
    });
  }

  function measureAndSync() {
    if (!textareaEl) return;
    if (!useMirrorWrapMeasurement) {
      gutterLines = buildLogicalGutterFallback(logicalLines.length);
      return;
    }
    const metrics = readTextareaMetrics(textareaEl);
    const w = metrics
      ? calculateMirrorWidth(metrics.clientWidth, metrics.paddingLeft, metrics.paddingRight)
      : 500;
    if (w > 0 && Math.abs(w - mirrorWidth) > 1) {
      mirrorWidth = w;
      requestAnimationFrame(doMeasure);
    } else {
      doMeasure();
    }
  }

  function doMeasure() {
    if (!useMirrorWrapMeasurement) {
      gutterLines = buildLogicalGutterFallback(logicalLines.length);
      return;
    }
    const heights = readMirrorLineHeights(mirrorEl);
    gutterLines = calculateGutterLinesFromHeights(heights, 24);
  }

  $effect(() => {
    void body;
    void mirrorWidth;
    void useMirrorWrapMeasurement;
    scheduleGutterUpdate();
  });

  function handleTextareaInput() {
    syncScroll();
    updateCursorTelemetry();
    scheduleGutterUpdate();
  }

  async function handleCopyBody() {
    if (!body) return;
    try {
      await navigator.clipboard.writeText(body);
      oncopied?.();
    } catch {
      // Clipboard API unavailable in non-secure context
    }
  }

  function handleClearBody() {
    if (!body) return;
    body = '';
    activeLineNumber = 1;
    activeColumnNumber = 1;
    textareaEl?.focus();
  }

  onMount(() => {
    if (textareaEl) {
      resizeObserver = new ResizeObserver(() => {
        measureAndSync();
        syncScroll();
      });
      resizeObserver.observe(textareaEl);
    }

    if (typeof document !== 'undefined' && document.fonts) {
      document.fonts.ready.then(() => {
        scheduleGutterUpdate();
      });
    }

    scheduleGutterUpdate();
  });

  onDestroy(() => {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
  });
</script>

<div class="space-y-2 [contain:layout_style]">
  <div class="flex items-center justify-between gap-2 px-0.5">
    <label
      for="custom-text-body-textarea"
      class="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-tt-text-secondary"
    >
      <PhTextT class="w-4 h-4 text-tt-text-secondary" aria-hidden="true" />
      <span>{t('customText.bodyLabel')}</span>
    </label>
    <span
      class={[
        'font-mono text-xs px-2.5 py-0.5 rounded-md border tabular-nums',
        charCount > maxChars - 1000
          ? 'bg-tt-gitdiff-del-bg border-tt-gitdiff-del-accent/50 text-tt-gitdiff-del-fg font-bold'
          : 'bg-tt-surface-2 border-tt-separator/60 text-tt-text-secondary font-medium',
      ].join(' ')}
    >
      {t('customText.charsLimit', { current: charCount.toLocaleString(), max: maxChars.toLocaleString() })}
    </span>
  </div>

  <!-- Editor Surface -->
  <div
    class="relative flex flex-col rounded-2xl bg-tt-surface border border-tt-separator overflow-hidden shadow-xs focus-within:border-tt-primary focus-within:ring-2 focus-within:ring-tt-primary/20 motion-safe:transition-[border-color,box-shadow] duration-150"
  >
    <div class="relative flex min-h-[340px] h-[clamp(360px,54vh,640px)]">
      <!-- Line Number Gutter -->
      <div
        bind:this={gutterEl}
        class="shrink-0 pt-4 pb-4 bg-tt-surface-2/70 border-r border-tt-separator/60 select-none overflow-hidden h-full"
        aria-hidden="true"
        style="min-width: {Math.max(3.25, (String(lineCount || 1).length + 1.5) * 0.65)}rem;"
        onwheel={handleGutterWheel}
      >
        {#each gutterLines as item, i (i)}
          <div
            class={[
              'flex items-center justify-end px-2.5 text-xs font-mono select-none tabular-nums',
              item.lineNum === activeLineNumber && !item.isWrap
                ? 'bg-tt-surface-3 text-tt-text font-bold'
                : item.lineNum === activeLineNumber && item.isWrap
                  ? 'bg-tt-surface-3/40 text-tt-text-secondary'
                  : 'text-tt-text-secondary',
            ].join(' ')}
            style="height: 24px; line-height: 24px;"
          >
            {#if item.isWrap}
              <span class="text-tt-text-secondary text-xs leading-none select-none font-mono">↳</span>
            {:else}
              <span>{item.lineNum}</span>
            {/if}
          </div>
        {/each}
      </div>

      <!-- Textarea -->
      <textarea
        id="custom-text-body-textarea"
        bind:value={body}
        bind:this={textareaEl}
        spellcheck="false"
        autocapitalize="off"
        maxlength={maxChars}
        placeholder={t('customText.bodyPlaceholder')}
        class="flex-1 p-4 text-sm font-mono leading-6 focus:outline-none resize-none text-tt-text placeholder:text-tt-untyped bg-transparent h-full overflow-y-auto select-text"
        style="line-height: 24px; word-break: break-word; overflow-wrap: break-word;"
        oninput={handleTextareaInput}
        onscroll={syncScroll}
        onclick={updateCursorTelemetry}
        onkeyup={updateCursorTelemetry}
        onselect={updateCursorTelemetry}
      ></textarea>
    </div>

    <!-- Bottom Status & Quick Actions Bar -->
    <div
      class="px-3.5 py-2 bg-tt-surface-2/80 border-t border-tt-separator/60 flex items-center justify-between gap-3 text-xs text-tt-text-secondary"
    >
      <div class="flex items-center gap-3 font-mono tabular-nums">
        <span>{t('customText.cursorPosition', { line: activeLineNumber, col: activeColumnNumber })}</span>
      </div>

      <div class="flex items-center gap-1.5">
        <button
          type="button"
          class="min-h-[36px] px-2.5 rounded-lg hover:bg-tt-surface-3 text-tt-text-secondary hover:text-tt-text text-xs font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!body}
          onclick={handleCopyBody}
        >
          <PhCopy class="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('customText.copyText')}</span>
        </button>

        <button
          type="button"
          class="min-h-[36px] px-2.5 rounded-lg hover:bg-tt-gitdiff-del-bg text-tt-text-secondary hover:text-tt-gitdiff-del-fg text-xs font-semibold flex items-center gap-1.5 motion-safe:transition-colors duration-150 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          disabled={!body}
          onclick={handleClearBody}
        >
          <PhEraser class="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('customText.clearText')}</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Hidden Mirror Element for exact line-wrap measurement (<= 15k chars / <= 600 lines) -->
  {#if useMirrorWrapMeasurement}
    <div
      bind:this={mirrorEl}
      aria-hidden="true"
      class="pointer-events-none opacity-0 invisible fixed -left-[9999px] top-0 overflow-hidden font-mono text-sm leading-6"
      style="width: {mirrorWidth}px; box-sizing: content-box; line-height: 24px; word-break: break-word; overflow-wrap: break-word; white-space: pre-wrap;"
    >
      {#each logicalLines as line, idx (idx)}
        <div style="min-height: 24px; line-height: 24px; word-break: break-word; overflow-wrap: break-word; white-space: pre-wrap;">
          {line.length > 0 ? line : '\u200B'}
        </div>
      {/each}
    </div>
  {/if}
</div>

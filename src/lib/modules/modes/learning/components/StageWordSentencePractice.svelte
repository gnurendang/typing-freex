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
  import type { ArenaDrillDisplayMode } from '@/core/learning/stage-instruction';
  import type { StageTypographySpec } from '@/core/learning/stage-typography';
  import type { EngineState, WordState } from '@/core/typing-engine';
  import {
    normalizeSmoothCaretSpeed,
    type CaretVisualStyle,
    type SmoothCaretSpeed,
  } from '@/core/caret';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import Caret from '#lib/modules/typing-shared/components/Caret.svelte';
  import WordStream from '#lib/modules/typing-shared/components/WordStream.svelte';
  import {
    detectCaretImmediateSnap,
    type CaretPlacementSnapshot,
  } from '#lib/modules/typing-shared/logic/caret-placement-policy.js';
  import {
    computeOffsetRelativeToAncestor,
    resolveWordStripCaretBox,
    type OffsetBox,
    type WordStripCaretLayout,
  } from '../logic/word-strip-caret-layout.js';

  interface Props {
    displayMode: ArenaDrillDisplayMode;
    words: WordState[];
    currentWordIndex: number;
    currentCharIndex: number;
    engineState: EngineState;
    showStartTypingCallout: boolean;
    lastMistypedChar: string | null;
    errorFlashSeq: number;
    caretStyle: CaretVisualStyle;
    smoothCaret: SmoothCaretSpeed | boolean;
    resetKey?: number;
    typography: StageTypographySpec;
  }

  let {
    displayMode,
    words,
    currentWordIndex,
    currentCharIndex,
    engineState,
    showStartTypingCallout,
    lastMistypedChar,
    errorFlashSeq,
    caretStyle,
    smoothCaret,
    resetKey = 0,
    typography,
  }: Props = $props();

  const { t } = useI18n();

  let normalizedSmoothSpeed = $derived(normalizeSmoothCaretSpeed(smoothCaret));

  // Stable window of words for 'word_strip' display mode (5 or 6 words based on token density)
  const wordStripSlice = $derived.by(() => {
    const pageSize = typography.wordStripPageSize;
    const page = Math.floor(currentWordIndex / pageSize);
    const start = page * pageSize;
    return {
      start,
      items: words.slice(start, start + pageSize),
    };
  });

  let stripViewportEl: HTMLDivElement | undefined = $state();
  let stripCaret: Caret | undefined = $state();
  let hasStripCaretTarget = $state(false);
  let prevStripSliceStart = -1;
  let prevStripPlacement: CaretPlacementSnapshot | null = null;

  function measureStripTarget(
    viewportEl: HTMLElement,
    targetEl: HTMLElement,
  ): WordStripCaretLayout {
    const chain: OffsetBox[] = [];
    let cur: HTMLElement | null = targetEl;
    let reachedViewport = false;
    while (cur && cur !== viewportEl) {
      chain.push({
        offsetLeft: cur.offsetLeft,
        offsetTop: cur.offsetTop,
        offsetWidth: cur.offsetWidth,
        offsetHeight: cur.offsetHeight,
      });
      const parent = cur.offsetParent as HTMLElement | null;
      if (parent === viewportEl) {
        reachedViewport = true;
        break;
      }
      cur = parent;
    }
    if (reachedViewport && chain.length > 0) {
      return computeOffsetRelativeToAncestor(chain);
    }
    const vRect = viewportEl.getBoundingClientRect();
    const tRect = targetEl.getBoundingClientRect();
    return resolveWordStripCaretBox(
      tRect.left - vRect.left,
      tRect.top - vRect.top,
      tRect.width,
      tRect.height,
    );
  }

  function syncWordStripCaret(forceImmediate = false): void {
    if (displayMode !== 'word_strip' || !stripViewportEl || !stripCaret) {
      hasStripCaretTarget = false;
      return;
    }

    const activeWord = words[currentWordIndex];
    if (!activeWord) {
      hasStripCaretTarget = false;
      return;
    }

    const isSpace = currentCharIndex >= activeWord.target.length;
    const selector = isSpace
      ? `[data-ws-target="${currentWordIndex}:space"]`
      : `[data-ws-target="${currentWordIndex}:${currentCharIndex}"]`;
    const targetEl = stripViewportEl.querySelector(selector) as HTMLElement | null;
    if (!targetEl) {
      hasStripCaretTarget = false;
      return;
    }

    const windowSlid =
      prevStripSliceStart !== -1 && wordStripSlice.start !== prevStripSliceStart;
    prevStripSliceStart = wordStripSlice.start;

    const box = measureStripTarget(stripViewportEl, targetEl);
    const nextSnapshot: Omit<CaretPlacementSnapshot, 'hasPlacedOnce'> = {
      wordIndex: currentWordIndex,
      charIndex: currentCharIndex,
      firstWordTarget: words[0]?.target ?? null,
      wordsLength: words.length,
      caretStyle,
      smoothSpeed: normalizedSmoothSpeed,
      showCaret: true,
      resetKey,
    };

    const immediate = detectCaretImmediateSnap(prevStripPlacement, nextSnapshot, {
      forceImmediate,
      windowSlid,
    });
    prevStripPlacement = { ...nextSnapshot, hasPlacedOnce: true };
    hasStripCaretTarget = true;
    stripCaret.place(box.caretX, box.caretY, box.caretW, box.caretH, immediate);
  }

  $effect(() => {
    if (displayMode !== 'word_strip') {
      hasStripCaretTarget = false;
      prevStripSliceStart = -1;
      prevStripPlacement = null;
      return;
    }
    void caretStyle;
    void normalizedSmoothSpeed;
    void resetKey;
    void words;
    void currentWordIndex;
    void currentCharIndex;
    void typography.cacheKey;
    syncWordStripCaret();
  });

  $effect(() => {
    if (displayMode !== 'word_strip' || !stripViewportEl) return;
    let lastWidth = stripViewportEl.clientWidth;
    const ro = new ResizeObserver(() => {
      if (!stripViewportEl) return;
      const w = stripViewportEl.clientWidth;
      if (w === lastWidth) return;
      lastWidth = w;
      syncWordStripCaret(true);
    });
    ro.observe(stripViewportEl);
    const handleFontReady = () => syncWordStripCaret(true);
    document.fonts?.ready.then(handleFontReady);
    return () => {
      ro.disconnect();
    };
  });
</script>

{#if displayMode === 'word_strip'}
  <div
    class="w-full flex flex-col items-center [contain:layout_style]"
    style:--stage-word-font={typography.wordStripFontSizeCss}
    style:--stage-word-lh={typography.wordStripLineHeightCss}
    style:--stage-chip-px={typography.wordStripPadXCss}
    style:--stage-chip-py={typography.wordStripPadYCss}
    style:--stage-space-w={typography.wordStripSpaceWCss}
    style:--stage-space-h={typography.wordStripSpaceHCss}
    style:--stage-space-font={typography.wordStripSpaceFontCss}
  >
    <div
      bind:this={stripViewportEl}
      class="relative pt-7 pb-1 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
    >
      <Caret
        bind:this={stripCaret}
        styleType={caretStyle}
        visible={hasStripCaretTarget}
        isTyping={engineState === 'Running'}
        smooth={normalizedSmoothSpeed}
      />
      {#each wordStripSlice.items as word, localIdx (wordStripSlice.start + localIdx)}
        {@const globalWordIdx = wordStripSlice.start + localIdx}
        {@const isWordActive = globalWordIdx === currentWordIndex}
        {@const isWordDone = globalWordIdx < currentWordIndex}
        {@const isSpaceActive = isWordActive && currentCharIndex >= word.target.length}
        {@const hasWordActiveChar = isWordActive && !isSpaceActive}
        {@const hasSpaceMistype = isSpaceActive && Boolean(lastMistypedChar)}
        {@const hasTrailingSpace = globalWordIdx < words.length - 1}

        <div class="relative flex items-center">
          {#if hasWordActiveChar}
            <div
              class={[
                'absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-tt-surface-elevated border border-tt-separator/70 text-xs font-semibold text-tt-text shadow-xs pointer-events-none transition-opacity duration-150',
                showStartTypingCallout && !lastMistypedChar ? 'opacity-100' : 'opacity-0',
              ].join(' ')}
              aria-hidden={!showStartTypingCallout || Boolean(lastMistypedChar)}
            >
              {t('learning.stageInstruction.startTypingCallout')}
              <span
                class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-tt-surface-elevated border-r border-b border-tt-separator/70"
                aria-hidden="true"
              ></span>
            </div>
          {/if}

          <div
            class={[
              'tf-word-strip-chip rounded-xl border font-mono flex items-center',
              hasWordActiveChar
                ? 'bg-tt-surface border-tt-primary shadow-2xs'
                : isWordActive
                  ? 'bg-tt-surface border-tt-separator/60'
                  : isWordDone
                    ? word.hasError
                      ? 'bg-status-red/10 border-status-red/40'
                      : 'bg-tt-surface/60 border-tt-separator/35'
                    : 'bg-tt-surface/75 border-tt-separator/45',
            ].join(' ')}
          >
            {#each word.chars as ch, cIdx (cIdx)}
              {@const isCharActive = isWordActive && cIdx === currentCharIndex}
              {@const hasCharMistype = isCharActive && Boolean(lastMistypedChar)}
              <span
                class={[
                  'px-0.5 rounded relative inline-flex flex-col items-center',
                  hasCharMistype
                    ? `bg-status-red/20 text-status-red font-bold ${errorFlashSeq % 2 === 0 ? 'tf-char-shake-a' : 'tf-char-shake-b'}`
                    : isCharActive
                      ? 'text-tt-primary font-bold'
                      : ch.status === 'correct'
                        ? 'text-status-green'
                        : ch.status === 'incorrect'
                          ? 'bg-status-red/15 text-status-red'
                          : 'text-tt-text',
                ].join(' ')}
              >
                <span data-ws-target={`${globalWordIdx}:${cIdx}`}>{ch.char}</span>
                {#if hasCharMistype && lastMistypedChar}
                  <span class="absolute -bottom-3 text-2xs font-mono font-bold text-status-red leading-none">
                    {lastMistypedChar}
                  </span>
                {/if}
              </span>
            {/each}
          </div>
        </div>

        {#if hasTrailingSpace}
          <div class="relative flex items-center">
            {#if isSpaceActive}
              <div
                class={[
                  'absolute -top-8 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-0.5 rounded-md bg-tt-surface-elevated border border-tt-separator/70 text-xs font-semibold text-tt-text shadow-xs pointer-events-none transition-opacity duration-150',
                  showStartTypingCallout && !hasSpaceMistype ? 'opacity-100' : 'opacity-0',
                ].join(' ')}
                aria-hidden={!showStartTypingCallout || hasSpaceMistype}
              >
                {t('learning.stageInstruction.startTypingCallout')}
                <span
                  class="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-tt-surface-elevated border-r border-b border-tt-separator/70"
                  aria-hidden="true"
                ></span>
              </div>
            {/if}

            <div
              class={[
                'tf-word-strip-space rounded-lg border-2 font-mono font-bold flex items-center justify-center select-none relative',
                hasSpaceMistype
                  ? `bg-status-red/15 text-status-red border-status-red ${errorFlashSeq % 2 === 0 ? 'tf-tile-error-shake-a' : 'tf-tile-error-shake-b'}`
                  : isSpaceActive
                    ? 'bg-tt-surface text-tt-text border-tt-primary shadow-2xs'
                    : isWordDone
                      ? word.hasError
                        ? 'bg-status-red/10 text-status-red border-status-red/40'
                        : 'bg-status-green/10 text-status-green border-status-green/35'
                      : 'bg-tt-surface/50 text-tt-text-secondary/65 border-tt-separator/40',
              ].join(' ')}
              aria-hidden="true"
            >
              <span data-ws-target={`${globalWordIdx}:space`}>␣</span>
              {#if hasSpaceMistype && lastMistypedChar}
                <span
                  class="absolute -bottom-2.5 right-0.5 px-1 rounded bg-status-red text-white font-mono text-2xs font-bold leading-tight shadow-2xs"
                >
                  {lastMistypedChar}
                </span>
              {/if}
            </div>
          </div>
        {/if}
      {/each}
    </div>
  </div>
{:else}
  <div class="w-full max-w-5xl mx-auto px-2 py-0.5 [contain:layout_style]">
    <WordStream
      {words}
      {currentWordIndex}
      {currentCharIndex}
      {caretStyle}
      showCaret={true}
      mode="words"
      isTyping={engineState === 'Running'}
      arenaFontSizeCss={typography.arenaFontSizeCss}
      arenaLineHeightCss={typography.arenaLineHeightCss}
      typographyKey={typography.cacheKey}
      visibleLines={3}
      rowGapPx={4}
      compactPadding={true}
      smoothCaret={normalizedSmoothSpeed}
      {resetKey}
      highlightActiveWord={true}
      tapeEnabled={false}
    />
  </div>
{/if}

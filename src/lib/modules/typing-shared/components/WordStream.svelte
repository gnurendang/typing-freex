<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, version 3 of the License.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  import type { WordState, TypingMode } from "@/core/typing-engine";
  import {
    normalizeSmoothCaretSpeed,
    type SmoothCaretSpeed,
  } from "@/core/caret";
  import type { FontSizePreset } from "#lib/modules/settings/stores/settings.store.svelte.js";
  import { useI18n } from "#lib/shared/stores/i18n.svelte.js";
  import Caret from "./Caret.svelte";
  import {
    detectCaretImmediateSnap,
    type CaretPlacementSnapshot,
  } from "../logic/caret-placement-policy";
  import { computeTapeLayout, TAPE_LINE_PADDING_Y } from "../logic/tape-sync";
  import {
    segmentIntoTapeLines,
    findLineForWord,
  } from "../logic/tape-line-segmenter";
  import { readTapeMeasurement } from "../logic/tape-dom-reader";
  import {
    groupBoxesIntoVisualLines,
    computeNormalLayout,
    type VisualLine,
  } from "../logic/normal-line-layout";

  const { t } = useI18n();

  interface Props {
    words: WordState[];
    currentWordIndex: number;
    currentCharIndex: number;
    caretStyle?: "line" | "block" | "underline" | "outline";
    showCaret?: boolean;
    mode?: TypingMode;
    isTyping?: boolean;
    fontSizePreset?: FontSizePreset;
    arenaFontSizeCss?: string;
    arenaLineHeightCss?: string;
    rowGapPx?: number;
    compactPadding?: boolean;
    typographyKey?: string;
    visibleLines?: number;
    smoothCaret?: SmoothCaretSpeed | boolean;
    resetKey?: number;
    highlightActiveWord?: boolean;
    tapeEnabled?: boolean;
    tapeMode?: "letter" | "word";
    tapeMargin?: number;
  }

  let {
    words,
    currentWordIndex,
    currentCharIndex,
    caretStyle = "line",
    showCaret = true,
    mode = "time",
    isTyping = false,
    fontSizePreset = "md",
    arenaFontSizeCss,
    arenaLineHeightCss,
    rowGapPx = 10,
    compactPadding = false,
    typographyKey,
    visibleLines = 3,
    smoothCaret = false,
    resetKey = 0,
    highlightActiveWord = false,
    tapeEnabled = false,
    tapeMode = "letter",
    tapeMargin = 50,
  }: Props = $props();

  const LOOKBEHIND = 25; // past words kept in DOM for scroll context
  const LOOKAHEAD = 120; // future words rendered ahead of cursor (ensures full 5 lines on wide viewports)
  const CHUNK_SIZE = 15; // chunk window slide to prevent DOM churn on every word

  const CHAR_CLASS: Record<string, string> = {
    untyped: "char-untyped",
    correct: "char-correct",
    incorrect: "char-incorrect font-semibold",
    missed: "char-missed font-semibold",
  };

  // Sliding window: only words near the cursor are in the DOM.
  // Chunking by 15 words ensures that for 15 words at a time, no nodes are removed
  // from the start of the DOM, eliminating 93% of flex reflows and layout churn.
  // In tape mode, windowStart remains 0 so word coordinates on the horizontal line never shift.
  const windowStart = $derived(
    tapeEnabled
      ? 0
      : Math.floor(Math.max(0, currentWordIndex - LOOKBEHIND) / CHUNK_SIZE) *
          CHUNK_SIZE,
  );
  const visibleWords = $derived(
    words.slice(windowStart, currentWordIndex + LOOKAHEAD),
  );
  const tapeLines = $derived.by(() => {
    if (!tapeEnabled) return null;
    return segmentIntoTapeLines(words);
  });
  const activeTapeLineIndex = $derived.by(() => {
    if (!tapeEnabled || !tapeLines) return 0;
    return findLineForWord(tapeLines, currentWordIndex);
  });

  // Plain (non-reactive) refs and caches: all layout work is imperative, so a
  // keystroke never triggers a second reactive flush.
  let viewport: HTMLDivElement | undefined;
  let track: HTMLDivElement | undefined;
  let stream: HTMLDivElement | undefined;
  let caret: ReturnType<typeof Caret> | undefined;

  let metrics: { top: number; step: number } | null = null;
  let cachedTapeLineHeight: number | null = null;
  let cachedNormalLineHeight: number | null = null;
  let cachedVisualLines: VisualLine[] | null = null;
  let cachedWordEls: Record<number, HTMLElement> | null = null;
  let cachedWordRects: Record<number, { top: number; width: number }> | null =
    null;
  let prevWordsLength = -1;
  let prevWordsRef: WordState[] | null = null;
  let prevActiveExtraCount = -1;
  let appliedHeight = -1;
  let appliedScroll = -1;
  let appliedScrollX = -1;
  let appliedScrollY = -1;
  let prevWindowStart = -1;
  let relayoutMounted = false;
  let prevPlacementSnapshot: CaretPlacementSnapshot | null = null;

  let normalizedSmoothSpeed = $derived(normalizeSmoothCaretSpeed(smoothCaret));

  function rebuildNormalCaches() {
    if (!stream) return;
    const kids = stream.children;
    const boxes: { offsetTop: number; offsetHeight: number }[] = [];
    const wordMap: Record<number, HTMLElement> = Object.create(null);
    const wordRects: Record<number, { top: number; width: number }> = Object.create(null);

    for (let i = 0; i < kids.length; i++) {
      const el = kids[i] as HTMLElement;
      const idxAttr = el.getAttribute("data-word-idx");
      if (idxAttr !== null) {
        const wIdx = Number(idxAttr);
        if (!Number.isNaN(wIdx)) {
          wordMap[wIdx] = el;
          wordRects[wIdx] = { top: el.offsetTop, width: el.offsetWidth };
        }
      }
      if (el.offsetHeight > 0) {
        boxes.push({ offsetTop: el.offsetTop, offsetHeight: el.offsetHeight });
      }
    }

    const firstEl = kids[0] as HTMLElement | undefined;
    const estLineH = cachedNormalLineHeight ?? firstEl?.offsetHeight ?? 32;
    const tolerance = Math.min(16, Math.max(8, estLineH * 0.32));
    cachedVisualLines = groupBoxesIntoVisualLines(boxes, tolerance);
    cachedWordEls = wordMap;
    cachedWordRects = wordRects;
  }

  function measure(): { top: number; step: number } {
    if (metrics) return metrics;
    const kids = stream!.children;
    const first = kids[0] as HTMLElement | undefined;
    if (!first) return { top: 0, step: 48 };
    const top = first.offsetTop;
    for (let i = 1; i < kids.length; i++) {
      const el = kids[i] as HTMLElement;
      if (el.offsetHeight > 0 && el.offsetTop > top + 4) {
        return (metrics = { top, step: el.offsetTop - top });
      }
    }
    // Single line so far: usable estimate, but don't cache it.
    if (cachedNormalLineHeight === null && typeof window !== "undefined") {
      const comp = window.getComputedStyle(stream!);
      const lh = parseFloat(comp.lineHeight);
      if (!isNaN(lh) && lh > 0) cachedNormalLineHeight = lh;
    }
    const estStep =
      cachedNormalLineHeight && cachedNormalLineHeight > 0
        ? Math.round(cachedNormalLineHeight + rowGapPx)
        : Math.max(first.offsetHeight + rowGapPx, 44);
    return { top, step: estStep };
  }

  function placeCaretWithPolicy(
    caretX: number,
    caretY: number,
    caretW: number,
    caretH: number,
    forceImmediate: boolean,
    windowSlid: boolean,
  ): void {
    const nextSnapshot: Omit<CaretPlacementSnapshot, "hasPlacedOnce"> = {
      wordIndex: currentWordIndex,
      charIndex: currentCharIndex,
      firstWordTarget: words[0]?.target ?? null,
      wordsLength: words.length,
      caretStyle,
      smoothSpeed: normalizedSmoothSpeed,
      showCaret,
      resetKey,
    };
    const immediate = detectCaretImmediateSnap(
      prevPlacementSnapshot,
      nextSnapshot,
      { forceImmediate, windowSlid },
    );
    prevPlacementSnapshot = { ...nextSnapshot, hasPlacedOnce: true };
    caret?.place(caretX, caretY, caretW, caretH, immediate);
  }

  let transitionRaf1: number | null = null;
  let transitionRaf2: number | null = null;

  function cancelTransitionRestore() {
    if (typeof cancelAnimationFrame === "function") {
      if (transitionRaf1 !== null) cancelAnimationFrame(transitionRaf1);
      if (transitionRaf2 !== null) cancelAnimationFrame(transitionRaf2);
    }
    transitionRaf1 = null;
    transitionRaf2 = null;
  }

  function suppressTransitionForWindowSlide() {
    if (!track) return;
    track.style.transition = "none";
    cancelTransitionRestore();
    if (typeof requestAnimationFrame !== "function") {
      track.style.transition = "";
      return;
    }
    transitionRaf1 = requestAnimationFrame(() => {
      transitionRaf1 = null;
      transitionRaf2 = requestAnimationFrame(() => {
        transitionRaf2 = null;
        if (track) track.style.transition = "";
      });
    });
  }

  function syncNormal(forceImmediate = false) {
    if (!viewport || !track || !stream) return;

    const isFreshReset =
      words !== prevWordsRef &&
      currentWordIndex === 0 &&
      currentCharIndex === 0;
    const activeWordObj = words[currentWordIndex];
    const activeExtraCount = activeWordObj
      ? activeWordObj.extraChars.length
      : 0;

    let needsCacheRebuild =
      cachedVisualLines === null ||
      cachedWordEls === null ||
      cachedWordRects === null ||
      isFreshReset ||
      words.length !== prevWordsLength ||
      mode === "zen" ||
      activeExtraCount !== prevActiveExtraCount;

    // Invalidate line metrics when the DOM window slides
    let windowSlid = false;
    if (windowStart !== prevWindowStart) {
      windowSlid = true;
      metrics = null;
      needsCacheRebuild = true;
      prevWindowStart = windowStart;
      suppressTransitionForWindowSlide();
    }

    prevWordsRef = words;
    prevWordsLength = words.length;
    prevActiveExtraCount = activeExtraCount;

    if (needsCacheRebuild) {
      rebuildNormalCaches();
    }

    let word =
      cachedWordEls?.[currentWordIndex] ??
      (stream.children[currentWordIndex - windowStart] as
        HTMLElement | undefined);

    if (!word && words.length) return;

    // Detect edge-case word wrap (e.g., bold error glyph widening on tight margin) in O(1).
    const expectedRect = cachedWordRects?.[currentWordIndex];
    if (
      word &&
      !needsCacheRebuild &&
      (!expectedRect ||
        word.offsetTop !== expectedRect.top ||
        word.offsetWidth !== expectedRect.width)
    ) {
      rebuildNormalCaches();
      word = cachedWordEls?.[currentWordIndex] ?? word;
    }

    const lines = cachedVisualLines ?? [];
    const fallbackMetrics =
      lines.length >= 2
        ? { top: lines[0]!.top, step: lines[1]!.top - lines[0]!.top }
        : measure();
    metrics = fallbackMetrics;

    let activeChar: {
      charLeft: number;
      charTop: number;
      charWidth: number;
      charHeight: number;
      isOverflow: boolean;
    } | null = null;

    if (word) {
      const n = word.children.length;
      const i = currentCharIndex;
      const el = (word.children[Math.min(i, n - 1)] ?? word) as HTMLElement;
      activeChar = {
        charLeft: el.offsetLeft,
        charTop: el.offsetTop,
        charWidth: el.offsetWidth,
        charHeight: el.offsetHeight,
        isOverflow: i >= n && n > 0,
      };
    }

    if (
      cachedNormalLineHeight === null &&
      lines.length === 0 &&
      typeof window !== "undefined"
    ) {
      const compStyle = window.getComputedStyle(stream);
      const parsedLineHeight = parseFloat(compStyle.lineHeight);
      if (!isNaN(parsedLineHeight) && parsedLineHeight > 0) {
        cachedNormalLineHeight = parsedLineHeight;
      }
    }

    const firstWordEl = stream.children[0] as HTMLElement | undefined;
    const layout = computeNormalLayout({
      lines,
      measuredTop: fallbackMetrics.top,
      measuredStep: fallbackMetrics.step,
      streamLineHeight: cachedNormalLineHeight ?? 0,
      firstWordHeight: firstWordEl?.offsetHeight ?? 32,
      visibleLines,
      hasActiveWord: Boolean(word),
      activeChar,
    });

    metrics = { top: layout.lineTop, step: layout.lineStep };

    // WRITE phase (direct DOM, only when changed)
    if (layout.viewportHeight !== appliedHeight) {
      appliedHeight = layout.viewportHeight;
      viewport.style.height = `${layout.viewportHeight}px`;
    }
    if (layout.scrollY !== appliedScroll) {
      appliedScroll = layout.scrollY;
      track.style.transform = `translateY(-${layout.scrollY}px)`;
    }
    placeCaretWithPolicy(
      layout.caretX,
      layout.caretY,
      layout.caretW,
      layout.caretH,
      forceImmediate,
      windowSlid,
    );
  }

  function syncTape(forceImmediate = false) {
    if (!viewport || !track || !stream) return;

    // Invalidate stale scroll and disable transition when the DOM sliding window shifts
    let windowSlid = false;
    if (windowStart !== prevWindowStart) {
      windowSlid = true;
      prevWindowStart = windowStart;
      appliedScrollX = -1;
      appliedScrollY = -1;
      suppressTransitionForWindowSlide();
    }

    const word = stream.querySelector(
      `[data-word-idx="${currentWordIndex}"]`,
    ) as HTMLElement | undefined;
    if (!word && words.length) return;

    // READ phase: gather normalized layout metrics from DOM (using cached lineHeight after first read)
    const measurement = readTapeMeasurement(
      word,
      stream,
      track,
      viewport,
      currentCharIndex,
      cachedTapeLineHeight,
    );
    if (measurement.streamLineHeight > 0) {
      cachedTapeLineHeight = measurement.streamLineHeight;
    }

    // COMPUTE phase: pure arithmetic via headless tape-sync module
    const layout = computeTapeLayout(measurement, tapeMode, tapeMargin);

    // WRITE phase: apply changes to DOM only when mutated
    if (layout.viewportHeight !== appliedHeight) {
      appliedHeight = layout.viewportHeight;
      viewport.style.height = `${layout.viewportHeight}px`;
    }

    if (
      layout.scrollX !== appliedScrollX ||
      layout.scrollY !== appliedScrollY
    ) {
      appliedScrollX = layout.scrollX;
      appliedScrollY = layout.scrollY;
      track.style.transform = `translate3d(-${layout.scrollX}px, -${layout.scrollY}px, 0)`;
    }

    placeCaretWithPolicy(
      layout.caretX,
      layout.caretY,
      layout.caretW,
      layout.caretH,
      forceImmediate,
      windowSlid,
    );
  }

  function sync(forceImmediate = false) {
    if (tapeEnabled) {
      syncTape(forceImmediate);
    } else {
      syncNormal(forceImmediate);
    }
  }

  function relayout() {
    metrics = null;
    cachedTapeLineHeight = null;
    cachedNormalLineHeight = null;
    cachedVisualLines = null;
    cachedWordEls = null;
    cachedWordRects = null;
    appliedScroll = -1;
    appliedScrollX = -1;
    appliedScrollY = -1;
    appliedHeight = -1;
    if (track) {
      track.style.transform = "";
    }
    sync(true);
  }

  // Runs after Svelte has patched the DOM, in the same flush as the keystroke.
  $effect(() => {
    void caretStyle;
    void normalizedSmoothSpeed;
    void showCaret;
    void resetKey;
    void words;
    void currentWordIndex;
    void currentCharIndex;
    sync();
  });

  // Re-layout when customization presets, dynamic typography, or tape settings change.
  $effect(() => {
    void fontSizePreset;
    void arenaFontSizeCss;
    void arenaLineHeightCss;
    void rowGapPx;
    void typographyKey;
    void visibleLines;
    void tapeEnabled;
    void tapeMode;
    void tapeMargin;
    if (!relayoutMounted) {
      relayoutMounted = true;
      return;
    }
    relayout();
  });

  // Resize / font-load invalidate cached line metrics (rAF-coalesced, zero layout thrashing).
  $effect(() => {
    if (!track) return;
    let destroyed = false;
    let relayoutRafId: number | null = null;
    let lastWidth = track.clientWidth;
    let lastViewportH = typeof window !== "undefined" ? window.innerHeight : 0;

    const scheduleRelayout = () => {
      if (destroyed) return;
      if (typeof requestAnimationFrame !== "function") {
        relayout();
        return;
      }
      if (relayoutRafId !== null) return;
      relayoutRafId = requestAnimationFrame(() => {
        relayoutRafId = null;
        if (!destroyed) {
          relayout();
        }
      });
    };

    const ro = new ResizeObserver(() => {
      if (!track) return;
      const width = track.clientWidth;
      if (width === lastWidth) return;
      lastWidth = width;
      scheduleRelayout();
    });
    ro.observe(track);

    const onWindowResize = () => {
      if (!arenaFontSizeCss) return;
      const vh = window.innerHeight;
      if (vh === lastViewportH) return;
      lastViewportH = vh;
      scheduleRelayout();
    };
    if (arenaFontSizeCss && typeof window !== "undefined") {
      window.addEventListener("resize", onWindowResize, { passive: true });
    }

    document.fonts?.ready.then(() => {
      if (!destroyed) {
        relayout();
      }
    });
    return () => {
      destroyed = true;
      ro.disconnect();
      cancelTransitionRestore();
      if (relayoutRafId !== null && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(relayoutRafId);
        relayoutRafId = null;
      }
      if (typeof window !== "undefined") {
        window.removeEventListener("resize", onWindowResize);
      }
    };
  });
</script>

<div
  class={[
    "typing-arena-container relative px-4 sm:px-6 break-words select-none overflow-hidden",
    compactPadding ? "py-1" : "py-1.5 sm:py-2",
  ].join(" ")}
  style="contain: layout paint style; --tt-text-arena: {arenaFontSizeCss ??
    `var(--tt-text-arena-${fontSizePreset})`}; --tt-line-height-arena: {arenaLineHeightCss ??
    `var(--tt-line-height-arena-${fontSizePreset})`};"
>
  <!-- Clipping viewport (height is managed imperatively based on visibleLines) -->
  <div
    bind:this={viewport}
    class="relative overflow-hidden w-full min-h-[32px]"
  >
    <!-- Caret positioned at viewport level (immune to track transform jitter in tape mode) -->
    <Caret
      bind:this={caret}
      styleType={caretStyle}
      visible={showCaret}
      {isTyping}
      smooth={normalizedSmoothSpeed}
    />

    <!-- Scrolling track (translateY in normal mode, translateX in tape mode) -->
    <div
      bind:this={track}
      class="relative transition-transform duration-150 ease-out"
      style="will-change: transform;"
    >
      {#if mode === "zen" && words.length === 0}
        <div
          class="text-tt-text-secondary/40 italic select-none py-1 pointer-events-none"
        >
          {t("arena.zenStartPrompt")}
        </div>
      {/if}

      {#snippet renderWord(word: WordState, wIdx: number, isTape: boolean)}
        {@const isCurrentWord = wIdx === currentWordIndex}
        {@const isFirstOnLine = wIdx === 0 || words[wIdx - 1]?.target === "\n"}
        {#if word.target === "\n"}
          <span
            data-word-idx={wIdx}
            class={[
              "inline-flex items-baseline rounded-md px-1 -mx-1",
              isFirstOnLine ? "" : "-ml-2",
              highlightActiveWord && isCurrentWord
                ? "bg-tt-primary/10 shadow-[inset_0_-2px_0_var(--tt-primary)]"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <span
              class={[
                "char-node char-enter inline-block",
                word.isCompleted ? "char-correct" : "char-untyped opacity-50",
              ].join(" ")}>↵</span
            >
          </span>
          {#if !isTape}
            <!-- Line break to force next word onto next line without double gap -->
            <span
              class="w-full basis-full pointer-events-none select-none"
              style="height: 0; line-height: 0; margin-bottom: -{rowGapPx}px;"
              aria-hidden="true"
            ></span>
          {/if}
        {:else}
          <span
            data-word-idx={wIdx}
            class={[
              "inline-flex items-baseline rounded-md px-1 -mx-1",
              isTape
                ? "flex-nowrap whitespace-nowrap"
                : "flex-wrap max-w-full break-all",
              highlightActiveWord && isCurrentWord
                ? "bg-tt-primary/10 shadow-[inset_0_-2px_0_var(--tt-primary)]"
                : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {#each word.chars as c, cIdx (cIdx)}
              <span class="char-node inline-block {CHAR_CLASS[c.status] ?? ''}"
                >{c.char}</span
              >
            {/each}

            {#each word.extraChars as extra, eIdx (eIdx)}
              <span class="char-node char-extra inline-block font-semibold"
                >{extra.char}</span
              >
            {/each}

            <!-- Zero-width baseline strut for an empty active word (Zen) -->
            {#if word.chars.length === 0 && word.extraChars.length === 0}
              <span
                class="inline-block w-0 select-none pointer-events-none"
                aria-hidden="true">&#8203;</span
              >
            {/if}
          </span>
        {/if}
      {/snippet}

      <div
        bind:this={stream}
        class={tapeEnabled
          ? "flex flex-col gap-y-4 w-full overflow-visible"
          : "flex flex-wrap items-baseline gap-x-3.5"}
        style:row-gap={tapeEnabled ? undefined : `${rowGapPx}px`}
      >
        {#if tapeEnabled && tapeLines}
          {#each tapeLines as line, lineIdx (lineIdx)}
            {@const isLineActive = lineIdx === activeTapeLineIndex}
            <div
              class={[
                "flex flex-nowrap whitespace-nowrap items-baseline gap-x-3.5 w-full overflow-visible transition-opacity duration-150 ease-out",
                isLineActive
                  ? "opacity-100"
                  : "opacity-0 pointer-events-none select-none",
              ].join(" ")}
              style="padding-left: {tapeMargin}%; padding-right: {100 -
                tapeMargin}%; padding-top: {TAPE_LINE_PADDING_Y}px; padding-bottom: {TAPE_LINE_PADDING_Y}px;"
              data-tape-line={lineIdx}
              data-tape-line-active={isLineActive ? "true" : "false"}
            >
              {#each words.slice(line.startIndex, line.endIndex) as word, wi (line.startIndex + wi)}
                {@render renderWord(word, line.startIndex + wi, true)}
              {/each}
            </div>
          {/each}
        {:else if !tapeEnabled}
          {#each visibleWords as word, i (windowStart + i)}
            {@render renderWord(word, windowStart + i, false)}
          {/each}
        {/if}
      </div>
    </div>
  </div>
</div>

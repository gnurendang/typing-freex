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
  import type { CaretStyle } from '#lib/modules/settings/logic/settings-defaults.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import WordStream from '#lib/modules/typing-shared/components/WordStream.svelte';

  interface Props {
    displayMode: ArenaDrillDisplayMode;
    words: WordState[];
    currentWordIndex: number;
    currentCharIndex: number;
    engineState: EngineState;
    showStartTypingCallout: boolean;
    lastMistypedChar: string | null;
    errorFlashSeq: number;
    caretStyle: CaretStyle;
    smoothCaret: boolean;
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
    typography,
  }: Props = $props();

  const { t } = useI18n();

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
    <div class="pt-7 pb-1 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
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
                      ? 'text-tt-primary font-bold underline decoration-2 underline-offset-4'
                      : ch.status === 'correct'
                        ? 'text-status-green'
                        : ch.status === 'incorrect'
                          ? 'bg-status-red/15 text-status-red'
                          : 'text-tt-text',
                ].join(' ')}
              >
                <span>{ch.char}</span>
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
                    ? 'bg-tt-primary text-white border-tt-primary shadow-2xs'
                    : isWordDone
                      ? word.hasError
                        ? 'bg-status-red/10 text-status-red border-status-red/40'
                        : 'bg-status-green/10 text-status-green border-status-green/35'
                      : 'bg-tt-surface/50 text-tt-text-secondary/65 border-tt-separator/40',
              ].join(' ')}
              aria-hidden="true"
            >
              <span>␣</span>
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
      {smoothCaret}
      highlightActiveWord={true}
      tapeEnabled={false}
    />
  </div>
{/if}

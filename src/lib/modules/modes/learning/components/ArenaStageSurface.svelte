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
  import './LearningStagePractice.css';
  import type { IntroGateState } from '@/core/learning/intro-gate';
  import type { StageInstructionState, TileBoxWindow } from '@/core/learning/stage-instruction';
  import type { StageTypographySpec } from '@/core/learning/stage-typography';
  import type { EngineState, WordState } from '@/core/typing-engine';
  import type { CaretVisualStyle, SmoothCaretSpeed } from '@/core/caret';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBadge } from '#lib/shared/ui/index.js';
  import StageIntroGateCard from './StageIntroGateCard.svelte';
  import StageTileBoxesPractice from './StageTileBoxesPractice.svelte';
  import StageWordSentencePractice from './StageWordSentencePractice.svelte';
  import { Cursor, Lock } from 'phosphor-svelte';

  interface Props {
    introGate: IntroGateState;
    instruction: StageInstructionState;
    tileBoxWindow: TileBoxWindow;
    words: WordState[];
    currentWordIndex: number;
    currentCharIndex: number;
    engineState: EngineState;
    progressPct: number;
    isCapsLock: boolean;
    showFocusOverlay: boolean;
    lastMistypedChar: string | null;
    errorFlashSeq: number;
    caretStyle: CaretVisualStyle;
    smoothCaret: SmoothCaretSpeed | boolean;
    resetKey?: number;
    typography: StageTypographySpec;
    onfocusinput: () => void;
    onconfirmintro: () => void;
  }

  let {
    introGate,
    instruction,
    tileBoxWindow,
    words,
    currentWordIndex,
    currentCharIndex,
    engineState,
    progressPct,
    isCapsLock,
    showFocusOverlay,
    lastMistypedChar,
    errorFlashSeq,
    caretStyle,
    smoothCaret,
    resetKey = 0,
    typography,
    onfocusinput,
    onconfirmintro,
  }: Props = $props();

  const { t } = useI18n();

  const fingerCueText = $derived(
    instruction.fingerLabelKey ? t(instruction.fingerLabelKey) : null,
  );
  const shiftCueText = $derived(
    instruction.shiftLabelKey ? t(instruction.shiftLabelKey) : null,
  );
</script>

<div
  role="button"
  tabindex={0}
  aria-label={t('learning.arena.focusAreaAria')}
  class="relative w-full px-2 sm:px-4 pt-1 pb-1 cursor-text outline-none focus-visible:ring-2 focus-visible:ring-tt-primary [contain:layout_style]"
  onpointerdown={(e) => {
    e.preventDefault();
    onfocusinput();
  }}
  onclick={onfocusinput}
  onkeydown={(e) => {
    if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onfocusinput();
    }
  }}
>
  <!-- Slim Progress Track (GPU-only scaleX transform — zero layout reflow) -->
  <div class="w-full max-w-3xl mx-auto h-1 rounded-full bg-tt-surface-2 overflow-hidden mb-2">
    <div
      class="h-full w-full origin-left bg-tt-primary motion-safe:transition-transform duration-150"
      style:transform={`scaleX(${Math.max(0, Math.min(1, progressPct / 100))})`}
    ></div>
  </div>

  {#if isCapsLock}
    <div class="mb-1.5 flex justify-center">
      <AppBadge variant="warning" size="md">
        {#snippet icon()}
          <Lock class="w-3.5 h-3.5" weight="bold" />
        {/snippet}
        <span>{t('learning.arena.capsLockOn')}</span>
      </AppBadge>
    </div>
  {/if}

  <div
    class={[
      'transition-[filter,opacity] duration-200',
      showFocusOverlay ? 'blur-[3px] opacity-25 select-none pointer-events-none' : '',
    ].filter(Boolean).join(' ')}
  >
    {#if introGate.phase !== 'none'}
      <StageIntroGateCard {introGate} {typography} onconfirm={onconfirmintro} />
    {:else}
      <!-- Typing.com-parity fixed-height sub-level instruction & finger cue strip (CLS = 0) -->
      <div class="w-full max-w-3xl mx-auto min-h-[30px] mb-1 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-tt-text-secondary [contain:layout_style]">
        <span class="text-center leading-snug">
          {t(instruction.subtextKey, instruction.subtextParams)}
        </span>
        {#if fingerCueText && instruction.targetKeyLabel}
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-tt-surface-2 text-xs font-mono text-tt-text shrink-0">
            {#if instruction.requiresShift && shiftCueText}
              <span>{shiftCueText} +</span>
            {/if}
            <span>{fingerCueText}</span>
            <span class="text-tt-text-secondary" aria-hidden="true">→</span>
            <span class="font-bold text-tt-primary">{instruction.targetKeyLabel}</span>
          </span>
        {/if}
      </div>

      {#if instruction.displayMode === 'tile_boxes'}
        <StageTileBoxesPractice
          {tileBoxWindow}
          showStartTypingCallout={instruction.showStartTypingCallout}
          {lastMistypedChar}
          {errorFlashSeq}
          {typography}
        />
      {:else}
        <StageWordSentencePractice
          displayMode={instruction.displayMode}
          {words}
          {currentWordIndex}
          {currentCharIndex}
          {engineState}
          showStartTypingCallout={instruction.showStartTypingCallout}
          {lastMistypedChar}
          {errorFlashSeq}
          {caretStyle}
          {smoothCaret}
          {resetKey}
          {typography}
        />
      {/if}
    {/if}
  </div>

  {#if showFocusOverlay}
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class="absolute inset-0 z-30 flex items-center justify-center cursor-pointer select-none animate-fade-in"
      onclick={(e) => {
        e.stopPropagation();
        onfocusinput();
      }}
    >
      <div
        class="flex items-center gap-2.5 font-mono text-sm sm:text-base text-tt-text-secondary hover:text-tt-text transition-colors duration-150 select-none"
      >
        <Cursor size={18} weight="fill" class="shrink-0 text-tt-text-secondary" aria-hidden="true" />
        <span>{t('learning.arena.clickToFocus')}</span>
      </div>
    </div>
  {/if}
</div>

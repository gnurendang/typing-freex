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
  import '#lib/shared/styles/typing-arena.css';
  import { onMount } from 'svelte';
  import type { LearningProgressDto } from '@/core/ipc/contracts';
  import {
    resolveStageTypography,
    type LearningLevelDef,
    type LearningSubLevelDef,
  } from '@/core/learning';
  import { DEFAULT_KEYBOARD_LAYOUT } from '@/core/keymap';
  import type { SelectOption } from '#lib/shared/ui/index.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useCapsLock } from '#lib/shared/actions/index.js';
  import type { useLearningSessionController } from '../controllers/learning-session.controller.svelte.js';
  import { useLearningSettingsStore } from '../stores/learning-settings.store.svelte.js';
  import ArenaStageSurface from './ArenaStageSurface.svelte';
  import LearningKeyboardDeck from './LearningKeyboardDeck.svelte';
  import { usePreviewShift } from '#lib/modules/typing-shared/logic/use-preview-shift.svelte.js';

  interface Props {
    controller: ReturnType<typeof useLearningSessionController>;
    level: LearningLevelDef | null;
    languageOptions: SelectOption[];
    levelLanguage: string;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    freeExploreEnabled: boolean;
    onselectsublevel: (subLevel: LearningSubLevelDef) => void;
    onlevellanguagechange: (lang: string) => void;
    onrestart: () => void;
    onexit: () => void;
    onopensettings: () => void;
    onopenshortcuts?: () => void;
  }

  let {
    controller,
    level,
    onrestart,
    onexit,
    onopensettings,
    onopenshortcuts,
  }: Props = $props();

  const { t } = useI18n();
  const learningSettings = useLearningSettingsStore();
  const capsLock = useCapsLock();
  const liveShift = usePreviewShift();

  let inputEl = $state<HTMLInputElement | null>(null);
  let deckRef = $state<{ pulse: (code: string, isCorrect: boolean) => void } | null>(null);
  let isWindowBlurred = $state<boolean>(false);
  let isInputBlurredDebounced = $state<boolean>(false);
  let isQuickSettingsOpen = $state<boolean>(false);
  let blurTimer: ReturnType<typeof setTimeout> | null = null;

  const totalWords = $derived(controller.words.length);
  const completedWords = $derived(
    Math.min(totalWords, controller.currentWordIndex),
  );
  const progressPct = $derived(
    totalWords > 0 ? Math.round((completedWords / totalWords) * 100) : 0,
  );

  const activeSubLevel = $derived(controller.activeSubLevel);
  const minWpmTarget = $derived(activeSubLevel?.criteria.minWpm ?? level?.criteria.minWpm ?? 25);
  const minAccTarget = $derived(activeSubLevel?.criteria.minAccuracy ?? level?.criteria.minAccuracy ?? 94);
  const hasStartedTyping = $derived(
    controller.engineState === 'Running' ||
    controller.engineState === 'Suspended' ||
    controller.metrics.totalKeystrokes > 0,
  );

  // Debounced focus-lost blur overlay matching Classic Mode behavior
  $effect(() => {
    if (controller.isFocused) {
      if (blurTimer) {
        clearTimeout(blurTimer);
        blurTimer = null;
      }
      isInputBlurredDebounced = false;
    } else if (isWindowBlurred) {
      isInputBlurredDebounced = true;
    } else if (!blurTimer) {
      blurTimer = setTimeout(() => {
        if (!controller.isFocused) {
          isInputBlurredDebounced = true;
        }
        blurTimer = null;
      }, 100);
    }

    return () => {
      if (blurTimer) {
        clearTimeout(blurTimer);
        blurTimer = null;
      }
    };
  });

  const showFocusOverlay = $derived(
    controller.engineState !== 'Finished' &&
    controller.introGate.phase === 'none' &&
    !isQuickSettingsOpen &&
    (isWindowBlurred || isInputBlurredDebounced),
  );

  const hasVisualGuide = $derived(
    learningSettings.keymapEnabled || learningSettings.handGuideEnabled,
  );

  const stageTypography = $derived.by(() =>
    resolveStageTypography({
      level,
      subLevel: activeSubLevel,
      displayMode: controller.stageInstruction.displayMode,
      density: controller.drillDensity,
      hasVisualGuide,
    }),
  );

  export function focusArenaInput() {
    inputEl?.focus({ preventScroll: true });
  }

  function handleWindowBlur() {
    isWindowBlurred = true;
    controller.setFocus(false);
  }

  function handleWindowFocus() {
    isWindowBlurred = false;
  }

  function hasBlockingArenaOverlay(): boolean {
    if (isQuickSettingsOpen) return true;
    if (typeof document === 'undefined') return false;
    return Boolean(
      document.querySelector(
        '[role="dialog"], [aria-modal="true"], #window-header-menu, #fab-capsule-menu, [data-app-select-menu="true"]',
      ),
    );
  }

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.defaultPrevented || hasBlockingArenaOverlay()) return;
    if (e.target === inputEl) return;
    if (e.isComposing || e.key === 'Dead' || e.key === 'Process') return;

    if (e.key === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onexit();
      return;
    }

    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      onrestart();
      focusArenaInput();
      return;
    }

    const target = e.target;
    if (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    ) {
      return;
    }

    if (
      target instanceof HTMLButtonElement &&
      (e.key === ' ' || e.code === 'Space' || e.key === 'Enter' || e.code === 'NumpadEnter')
    ) {
      return;
    }

    const isAltGr = Boolean(
      (typeof e.getModifierState === 'function' && e.getModifierState('AltGraph')) ||
        (e.ctrlKey && e.altKey && !e.metaKey),
    );
    const hasBlockingModifier =
      e.metaKey || ((e.ctrlKey || e.altKey) && !(isAltGr && e.key.length === 1));

    if (
      !hasBlockingModifier &&
      (e.key.length === 1 || e.code === 'Space' || e.key === 'Enter')
    ) {
      focusArenaInput();
      controller.handleKeyDown(e);
    }
  }

  function handleArenaKeydown(e: KeyboardEvent) {
    if (e.defaultPrevented || hasBlockingArenaOverlay()) return;
    if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      onrestart();
      focusArenaInput();
      return;
    }
    if (e.key === 'Escape' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      onexit();
      return;
    }
    controller.handleKeyDown(e);
  }

  $effect(() => {
    controller.setKeymapPulseHandler((code, isCorrect) => {
      deckRef?.pulse(code, isCorrect);
    });
    return () => {
      controller.setKeymapPulseHandler(null);
    };
  });

  onMount(() => {
    focusArenaInput();
  });
</script>

<svelte:window onblur={handleWindowBlur} onfocus={handleWindowFocus} onkeydown={handleWindowKeydown} />

<div
  class={[
    'flex-1 min-h-0 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-2 pb-1.5 flex flex-col justify-between overflow-hidden [contain:layout_style]',
  ].join(' ')}
>
  <!-- Hidden Typing Capture Input -->
  <input
    bind:this={inputEl}
    type="text"
    data-typing-arena-input="true"
    aria-label={t('learning.arena.hiddenInputAria')}
    autocomplete="off"
    autocapitalize="off"
    autocorrect="off"
    spellcheck="false"
    class="sr-only fixed top-0 left-0"
    onkeydown={handleArenaKeydown}
    oncompositionend={(e) => controller.handleCompositionEnd(e.data ?? '')}
    onfocus={() => controller.setFocus(true)}
    onblur={() => controller.setFocus(false)}
  />

  <!-- Balanced Main Workspace: Automatically centers Stage + Keyboard/Hands vertically between Header and Footer -->
  <div
    class={[
      'flex-1 min-h-0 w-full flex flex-col items-center justify-center',
      hasVisualGuide ? 'gap-2 sm:gap-3.5' : 'gap-6',
    ].join(' ')}
  >
    <!-- Zone 1: Clean Distraction-Free Instruction & Typing Stage -->
    <div class="flex-none w-full flex items-center justify-center">
      <ArenaStageSurface
        introGate={controller.introGate}
        instruction={controller.stageInstruction}
        tileBoxWindow={controller.tileBoxWindow}
        words={controller.words}
        currentWordIndex={controller.currentWordIndex}
        currentCharIndex={controller.currentCharIndex}
        engineState={controller.engineState}
        {progressPct}
        isCapsLock={capsLock.isCapsLock}
        {showFocusOverlay}
        lastMistypedChar={controller.lastMistypedChar}
        errorFlashSeq={controller.errorFlashSeq}
        caretStyle={learningSettings.caretStyle}
        smoothCaret={learningSettings.smoothCaret}
        resetKey={controller.sessionRevision}
        typography={stageTypography}
        onfocusinput={focusArenaInput}
        onconfirmintro={() => {
          controller.confirmIntroGateClick();
          focusArenaInput();
        }}
      />
    </div>

    <!-- Zone 2: Balanced Cardless Responsive Keyboard + Anatomical ASCII Hands Deck -->
    <LearningKeyboardDeck
      bind:this={deckRef}
      layout={DEFAULT_KEYBOARD_LAYOUT}
      keymapEnabled={learningSettings.keymapEnabled}
      handGuideEnabled={learningSettings.handGuideEnabled}
      keymapMode={learningSettings.keymapMode}
      keymapStyle={learningSettings.keymapStyle}
      keymapLegendStyle={learningSettings.keymapLegendStyle}
      keymapShowKeys={learningSettings.keymapShowKeys}
      keymapSize={learningSettings.keymapSize}
      handVisualState={controller.handVisualState}
      handGuideStyle={learningSettings.handGuideStyle}
      handGuideLegendStyle={learningSettings.handGuideLegendStyle}
      handGuideHands={learningSettings.handGuideHands}
      handGuideSize={learningSettings.handGuideSize}
      handGuideTipGlow={learningSettings.handGuideTipGlow}
      handGuideFingerLabels={learningSettings.handGuideFingerLabels}
      nextExpectedChar={controller.nextExpectedChar}
      nextKeyCode={controller.nextKeyHint}
      isShiftActive={liveShift.active}
      wpm={controller.displayWpm}
      speedUnit={learningSettings.speedUnit}
      accuracy={controller.displayAccuracy}
      {minWpmTarget}
      {minAccTarget}
      hasStarted={hasStartedTyping}
      isTypingActive={controller.engineState === 'Running'}
      showLiveTargets={learningSettings.showLiveTargets}
      isFreeExplore={controller.isFreeExploreSession}
      onselectcoachmode={(mode) => {
        void learningSettings.setCoachDisplayState(mode);
        focusArenaInput();
      }}
      ontogglehandguide={() => {
        void learningSettings.toggleHandGuide();
        focusArenaInput();
      }}
      ontogglekeymap={() => {
        void learningSettings.toggleKeymap();
        focusArenaInput();
      }}
      {onopensettings}
      onfocusarena={focusArenaInput}
      onquicksettingsopenchange={(open) => {
        isQuickSettingsOpen = open;
      }}
    />
  </div>

  <!-- Zone 3: Quiet Shortcut Hint Footer (Classic Mode Parity) -->
  <div
    class={[
      'flex-none w-full flex flex-wrap items-center justify-center gap-y-1 text-[0.8125rem] text-tt-text-secondary py-1 motion-safe:transition-opacity duration-150 select-none',
      controller.engineState === 'Running' ? 'opacity-20 hover:opacity-100' : 'opacity-85',
    ].join(' ')}
  >
    <span>{t('learning.arena.shortcuts.press')}</span>
    <kbd class="mx-1 px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator/70 text-[0.8125rem] tabular-nums">
      Tab
    </kbd>
    <span>{t('learning.arena.shortcuts.restart')}</span>
    <span class="mx-2 text-tt-text-secondary/50" aria-hidden="true">·</span>
    <kbd class="mx-1 px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator/70 text-[0.8125rem] tabular-nums">
      Enter
    </kbd>
    <span>{t('learning.arena.shortcuts.continue')}</span>
    <span class="mx-2 text-tt-text-secondary/50" aria-hidden="true">·</span>
    <kbd class="mx-1 px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator/70 text-[0.8125rem] tabular-nums">
      Esc
    </kbd>
    <span>{t('learning.arena.shortcuts.exitCurriculum')}</span>
    {#if onopenshortcuts}
      <span class="mx-2 text-tt-text-secondary/50" aria-hidden="true">·</span>
      <button
        type="button"
        class="inline-flex items-center gap-1 text-tt-text-secondary hover:text-tt-text cursor-pointer focus-visible:outline-2 focus-visible:outline-tt-primary rounded-md px-1"
        onclick={onopenshortcuts}
      >
        <kbd class="px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator/70 text-[0.8125rem] tabular-nums">
          Ctrl + /
        </kbd>
        <span>{t('learning.arena.shortcuts.allShortcuts')}</span>
      </button>
    {/if}
  </div>
</div>

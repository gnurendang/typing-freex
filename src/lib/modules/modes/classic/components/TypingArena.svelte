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
  import "#lib/shared/styles/typing-arena.css";
  import { onMount } from "svelte";
  import { useTypingStore } from "#lib/modules/modes/classic/stores/typing.store.svelte.js";
  import type { ArenaWidthPreset } from "#lib/modules/settings/stores/settings.store.svelte.js";
  import { useTypingArenaController } from "#lib/modules/modes/classic/controllers/typing-arena.controller.svelte.js";
  import { useHandGuideController } from "#lib/modules/modes/classic/controllers/hand-guide.controller.svelte.js";
  import { useTypingSoundController } from "#lib/modules/typing-sound/controllers/typing-sound.controller.svelte.js";
  import { useSettingsStore } from "#lib/modules/settings/stores/settings.store.svelte.js";
  import { useI18n } from "#lib/shared/stores/i18n.svelte.js";
  import { useCapsLock, useMouseCursorHider } from "#lib/shared/actions/index.js";
  import type { CustomTextDetail } from "@/core/ipc";
  import ModeBar from "./ModeBar.svelte";
  import WordStream from "#lib/modules/typing-shared/components/WordStream.svelte";
  import CustomTextSelector from "./CustomTextSelector.svelte";
  import HandGuide from "#lib/modules/typing-shared/components/HandGuide.svelte";
  import Keymap from "#lib/modules/typing-shared/components/Keymap.svelte";
  import ArenaSurfaceFrame from "./arena/ArenaSurfaceFrame.svelte";
  import ArenaShortcutFooter from "./arena/ArenaShortcutFooter.svelte";
  import {
    buildCardlessHeaderViewModel,
    resolveArenaSurfaceVariant,
  } from "#lib/modules/modes/classic/logic/arena-surface-presenter.js";
  import { classifyArenaKeyInput } from "#lib/modules/modes/classic/logic/arena-key-filter.js";
  import { usePreviewShift } from "#lib/modules/typing-shared/logic/use-preview-shift.svelte.js";
  import {
    resolveClassicArenaLayout,
    resolveClassicStagePlacement,
    type ArenaVisualAssist,
  } from "@/core/classic";
  import { useArenaViewportBudget } from "#lib/modules/modes/classic/logic/use-arena-viewport-budget.svelte.js";
  import {
    DEFAULT_KEYBOARD_LAYOUT as keymapLayout,
    resolveNextKeyCode,
    evaluateReactPulse,
  } from "@/core/keymap";

  const store = useTypingStore();
  const controller = useTypingArenaController();
  const handController = useHandGuideController();
  const soundController = useTypingSoundController();
  const settingsStore = useSettingsStore();
  const { t } = useI18n();
  const capsLock = useCapsLock();
  const liveShift = usePreviewShift();
  const viewportBudget = useArenaViewportBudget();

  const arenaWidthClasses: Record<ArenaWidthPreset, string> = {
    sm: "max-w-2xl",
    md: "max-w-3xl",
    lg: "max-w-5xl",
    xl: "max-w-7xl",
  };

  let inputElement = $state<HTMLInputElement | null>(null);
  let isSelectingCustomText = $state(false);
  let isWindowBlurred = $state(false);
  let isModeBarModalOpen = $state(false);
  let isCustomBarOpen = $state(false);
  let isInputBlurredDebounced = $state(false);
  let showCapsLockWarning = $derived(capsLock.isCapsLock);
  let keymapRef = $state<{ pulse: (code: string, isCorrect: boolean) => void } | null>(null);
  let isComposing = false;
  let lastTabTimestamp = 0;

  const isRunning = $derived(controller.engineState === "Running");

  let blurTimer: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    if (controller.isFocused) {
      if (blurTimer) {
        clearTimeout(blurTimer);
        blurTimer = null;
      }
      isInputBlurredDebounced = false;
    } else {
      if (isWindowBlurred) {
        isInputBlurredDebounced = true;
      } else {
        if (!blurTimer) {
          blurTimer = setTimeout(() => {
            if (!controller.isFocused) {
              isInputBlurredDebounced = true;
            }
            blurTimer = null;
          }, 100);
        }
      }
    }
    return () => {
      if (blurTimer) {
        clearTimeout(blurTimer);
        blurTimer = null;
      }
    };
  });

  const showFocusOverlay = $derived(
    !isModeBarModalOpen &&
    !isSelectingCustomText &&
    !(store.mode === "custom" && !store.customText) &&
    (isWindowBlurred || isInputBlurredDebounced)
  );

  const cursorHider = useMouseCursorHider({
    canHide: () =>
      !showFocusOverlay &&
      !isModeBarModalOpen &&
      !isSelectingCustomText,
  });

  $effect(() => {
    if (showFocusOverlay || isModeBarModalOpen || isSelectingCustomText) {
      cursorHider.showCursor();
    }
  });

  let warningPlayedForSession = false;

  $effect(() => {
    if (controller.engineState !== "Running") {
      cursorHider.showCursor();
      warningPlayedForSession = false;
    } else if (
      (store.mode === "time" || (store.mode === "custom" && !!store.customTimeLimit)) &&
      !warningPlayedForSession &&
      controller.timeRemainingSeconds > 0 &&
      controller.timeRemainingSeconds <= settingsStore.soundWarningSeconds
    ) {
      warningPlayedForSession = true;
      soundController.playWarning();
    }
  });

  const checkModifier = capsLock.checkModifier;

  $effect(() => {
    if (store.mode === "custom" && !store.customText) {
      isSelectingCustomText = true;
    } else if (store.mode !== "custom") {
      isSelectingCustomText = false;
    }
  });

  $effect(() => {
    if (inputElement) {
      controller.setInputRef(inputElement);
      if (!isModeBarModalOpen && !isSelectingCustomText) {
        controller.focusInput();
      }
    }
  });

  function handleWindowKeyDown(e: KeyboardEvent) {
    if (e.defaultPrevented) return;
    if (isModeBarModalOpen || isSelectingCustomText) return;
    if (e.target === inputElement) return;
    if (isComposing || e.isComposing || e.key === "Dead" || e.key === "Process") return;

    // Shift + Enter in Zen mode must ALWAYS trigger completion, even if a button or container was focused
    if (
      store.mode === "zen" &&
      (e.key === "Enter" || e.code === "Enter" || e.code === "NumpadEnter") &&
      e.shiftKey
    ) {
      e.preventDefault();
      controller.handleKeyDown(e);
      return;
    }

    if (e.key === "Escape") {
      e.preventDefault();
      controller.focusInput();
      controller.handleKeyDown(e);
      return;
    }

    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement ||
      e.target instanceof HTMLSelectElement
    ) {
      return;
    }

    // Tab captures the Tab -> Enter quick-restart sequence only when navigating from
    // the arena input / non-interactive background and never traps Shift+Tab or controls.
    if (e.key === "Tab" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      const targetEl = e.target instanceof Element ? e.target : null;
      const isExternalControl =
        targetEl !== null &&
        targetEl !== inputElement &&
        targetEl.closest('button, a[href], [contenteditable="true"], [tabindex]:not([tabindex="-1"])') !== null;
      if (!isExternalControl) {
        e.preventDefault();
        lastTabTimestamp = typeof performance !== "undefined" ? performance.now() : Date.now();
        controller.focusInput();
        controller.handleKeyDown(e);
        return;
      }
    }

    // If a button is focused, only let Space/Enter activate the button;
    // any printable character key should immediately refocus the arena and start typing.
    if (
      e.target instanceof HTMLButtonElement &&
      (e.key === " " || e.code === "Space" || e.key === "Enter" || e.code === "NumpadEnter")
    ) {
      return;
    }

    const isAltGr = Boolean(
      (typeof e.getModifierState === "function" && e.getModifierState("AltGraph")) ||
        (e.ctrlKey && e.altKey && !e.metaKey),
    );
    const hasBlockingModifier =
      e.metaKey || ((e.ctrlKey || e.altKey) && !(isAltGr && e.key.length === 1));

    if (
      !hasBlockingModifier &&
      (e.key.length === 1 || e.code === "Space" || e.key === "Enter")
    ) {
      controller.focusInput();
      handleKeyInput(e);
    }
  }

  function handleWindowBlur() {
    cursorHider.showCursor();
    if (!isModeBarModalOpen && !isSelectingCustomText) {
      isWindowBlurred = true;
      controller.handleBlur();
    }
  }

  function handleWindowFocus() {
    isWindowBlurred = false;
  }

  let lastConfigVersion = store.arenaConfigVersion;

  $effect(() => {
    const ver = store.arenaConfigVersion;
    if (ver !== lastConfigVersion) {
      lastConfigVersion = ver;
      controller.initTest();
      if (!(store.mode === "custom" && !store.customText)) {
        controller.focusInput();
      }
    }
  });

  onMount(() => {
    controller.initTest();
    return () => {
      controller.destroy();
      handController.destroy();
      cursorHider.destroy();
    };
  });

  function handleSelectCustomText(detail: CustomTextDetail) {
    store.setCustomPractice(detail.body, detail.title, detail.id);
    isSelectingCustomText = false;
    controller.initTest();
    controller.focusInput();
  }

  function openCustomTextSelector() {
    if (store.mode === "custom") {
      isSelectingCustomText = true;
    }
  }

  function closeCustomTextSelector() {
    isSelectingCustomText = false;
    controller.focusInput();
  }

  const nextExpectedChar = $derived.by(() => {
    if (store.mode === "zen") {
      const currentWord = controller.words[controller.currentWordIndex];
      // Zen mode: guided to press space once 36 characters are typed
      if (currentWord && currentWord.chars.length >= 36) {
        return " ";
      }
      return null;
    }
    const words = controller.words;
    const wIdx = controller.currentWordIndex;
    const cIdx = controller.currentCharIndex;

    if (wIdx < words.length) {
      const currentWord = words[wIdx];
      if (currentWord) {
        if (currentWord.target === '\n') {
          return '\n';
        }
        if (cIdx < currentWord.chars.length) {
          return currentWord.chars[cIdx]?.char ?? null;
        }
        const nextWord = words[wIdx + 1];
        if (nextWord && nextWord.target === '\n') {
          return '\n';
        }
        return " ";
      }
    }
    return null;
  });

  const handVisualState = $derived.by(() => {
    if (!store.handGuideEnabled) return null;
    return handController.getVisualState(
      nextExpectedChar,
      controller.engineState,
      store.handGuideMode,
    );
  });

  const keymapNextKeyCode = $derived.by(() => {
    if (store.keymapMode !== "next" || !nextExpectedChar) return null;
    return resolveNextKeyCode(nextExpectedChar);
  });

  const visualAssist = $derived<ArenaVisualAssist>(
    store.handGuideEnabled ? "hand_guide" : store.keymapVisible ? "keymap" : "none",
  );

  const isCustomSelecting = $derived(
    store.mode === "custom" && (!store.customText || isSelectingCustomText),
  );

  const effectiveShowLiveStats = $derived(
    store.showLiveStats &&
      (store.mode !== "custom" || Boolean(store.customText)) &&
      !isSelectingCustomText,
  );

  const baseLayoutInput = $derived({
    stageWidthPx: viewportBudget.stageWidth,
    stageHeightPx: viewportBudget.stageHeight,
    fontSizePreset: store.fontSizePreset,
    visibleLines: store.visibleLines,
    tapeEnabled: store.tapeEnabled,
    showLiveStats: effectiveShowLiveStats,
    isCustomDrawerOpen: isCustomBarOpen,
    visualAssist,
    keymapSize: store.keymapSize,
    keymapStyle: store.keymapStyle,
    keymapShowKeys: store.keymapShowKeys,
    handGuideSize: store.handGuideSize,
    handGuideHands: store.handGuideHands,
  });

  const cardRefLayoutSpec = $derived(
    resolveClassicArenaLayout({
      ...baseLayoutInput,
      arenaCardless: false,
    }),
  );

  const activeLayoutSpec = $derived(
    store.arenaCardless
      ? resolveClassicArenaLayout({
          ...baseLayoutInput,
          arenaCardless: true,
        })
      : cardRefLayoutSpec,
  );

  const stagePlacement = $derived(
    resolveClassicStagePlacement(
      {
        arenaCardless: store.arenaCardless,
        showLiveStats: effectiveShowLiveStats,
        visualAssist,
      },
      cardRefLayoutSpec,
      activeLayoutSpec,
    ),
  );

  const layoutSpec = $derived(stagePlacement.effectiveLayout);

  const surfaceVariant = $derived(
    resolveArenaSurfaceVariant(store.arenaCardless, isCustomSelecting),
  );

  const cardlessHeaderVm = $derived(
    buildCardlessHeaderViewModel({
      mode: store.mode,
      difficulty: store.difficulty,
      isRunning,
      showLiveStats: effectiveShowLiveStats,
      visualAssist,
      speedDisplay: controller.speedDisplay,
      accuracyDisplay: controller.accuracyDisplay,
      speedUnit: store.speedUnit,
      timeRemainingSeconds: controller.timeRemainingSeconds,
      remainingWordsCount: controller.remainingWordsCount,
      quoteWordsCount: controller.quoteWordsCount,
      zenSpacesCount: controller.zenSpacesCount,
      customText: store.customText,
      customTextTitle: store.customTextTitle,
      customTimeLimit: store.customTimeLimit,
      isSelectingCustomText,
      wordlistLanguage:
        store.mode === "words" ? store.wordsLanguage : store.timeLanguage,
      quoteLanguage: store.quoteLanguage,
      techLanguage: store.techLanguage,
      randomLabel: t("arena.languageRandom"),
      zenLabel: t("arena.modeZen"),
      customFallbackLabel: t("arena.modeCustom"),
    }),
  );

  const difficultyLabel = $derived(
    cardlessHeaderVm.difficultyAccent === "master"
      ? t("arena.diffMaster")
      : cardlessHeaderVm.difficultyAccent === "expert"
        ? t("arena.diffExpert")
        : null,
  );

  function handleKeyInput(e: KeyboardEvent) {
    if (
      store.mode === "custom" &&
      (!store.customText || isSelectingCustomText)
    ) {
      return;
    }

    checkModifier(e);

    const nowTs = typeof performance !== "undefined" ? performance.now() : Date.now();
    const expected = nextExpectedChar;
    const isAltGraph = Boolean(
      typeof e.getModifierState === "function" && e.getModifierState("AltGraph"),
    );

    const classified = classifyArenaKeyInput(
      {
        key: e.key,
        code: e.code,
        shiftKey: e.shiftKey,
        ctrlKey: e.ctrlKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
        isComposing: isComposing || e.isComposing,
        isAltGraph,
      },
      {
        mode: store.mode,
        expectedChar: expected,
        nowMs: nowTs,
        lastTabTimestampMs: lastTabTimestamp,
      },
    );

    lastTabTimestamp = classified.nextLastTabTimestampMs;

    if (classified.kind === "ignore_composing") {
      return;
    }

    if (classified.kind === "tab") {
      controller.handleKeyDown(e);
      return;
    }

    if (classified.shouldHideCursor) {
      cursorHider.hideCursor();
    }

    // Critical path first: engine consumes the key before any secondary work.
    controller.handleKeyDown(e);

    if (!classified.shouldTriggerSecondaryEffects) {
      return;
    }

    // Fire typing sound synchronously (pure Web Audio API <0.01ms fire-and-forget, zero lag, zero delay)
    if (classified.isTypingCharOrControl) {
      if (classified.isCorrectSound) {
        soundController.playClick(e.code);
      } else {
        soundController.playError();
      }
    }

    if (classified.isCharOrSpaceOrEnter) {
      // The keydown is the single source of truth, so the browser must never
      // insert the character: no input event, no value churn, no IME work.
      if (classified.shouldPreventDefault) e.preventDefault();
      if (store.handGuideEnabled && (store.handGuideMode === "react" || store.handGuideMode === "next")) {
        handController.registerKeyPress(
          e.code,
          classified.isHandGuideError,
          nowTs,
          classified.handGuideKeyChar,
        );
      }
    }
    if (store.keymapMode === "react" && keymapRef) {
      const pulseResult = evaluateReactPulse(e, expected, store.mode);
      keymapRef.pulse(pulseResult.code, pulseResult.isCorrect);
    }
  }

  function handleCompositionStart() {
    isComposing = true;
  }

  function handleCompositionEnd(e: CompositionEvent) {
    isComposing = false;
    const target = e.currentTarget as HTMLInputElement | null;
    const data = e.data || target?.value || "";
    if (target) {
      target.value = "";
    }
    if (data) {
      cursorHider.hideCursor();
      controller.handleComposedInput(data);
    }
  }

  // Fallback only (mobile / IME paths that bypass keydown preventDefault).
  function clearBuffer(e: Event) {
    if (isComposing || (e as InputEvent).isComposing) return;
    const target = e.currentTarget as HTMLInputElement;
    if (target.value) {
      target.value = "";
    }
  }

  function handleContainerPointerDown(e: PointerEvent) {
    if (
      store.mode === "custom" &&
      (!store.customText || isSelectingCustomText)
    ) {
      return;
    }
    const target = e.target as HTMLElement | null;
    if (
      target?.closest("button") ||
      target?.closest("input") ||
      target?.closest("select") ||
      target?.closest("textarea") ||
      target?.closest("a")
    ) {
      return;
    }
    e.preventDefault();
    controller.focusInput();
  }

  function handleContainerClick() {
    if (
      store.mode === "custom" &&
      (!store.customText || isSelectingCustomText)
    ) {
      return;
    }
    controller.focusInput();
  }
</script>

<svelte:window
  onkeydown={handleWindowKeyDown}
  onblur={handleWindowBlur}
  onfocus={handleWindowFocus}
  onmousemove={cursorHider.handleMouseMove}
/>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="flex-1 min-h-0 flex flex-col h-full w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 sm:py-2 justify-between select-none relative overflow-hidden"
  onpointerdown={handleContainerPointerDown}
  onclick={handleContainerClick}
>
  <!-- Hidden keyboard capture input (pinned top-left + zero-overhead buffer clearing) -->
  <input
    bind:this={inputElement}
    data-typing-arena-input="true"
    type="text"
    autocomplete="off"
    autocorrect="off"
    autocapitalize="off"
    spellcheck="false"
    class="sr-only fixed top-0 left-0"
    aria-hidden="true"
    onkeydown={handleKeyInput}
    oncompositionstart={handleCompositionStart}
    oncompositionend={handleCompositionEnd}
    oninput={clearBuffer}
    onkeyup={checkModifier}
    onfocus={controller.handleFocus}
    onblur={controller.handleBlur}
  />

  <!-- Top Mode Bar (Stable height slot, auto-dims on Running with hover restore) -->
  <div
    class="w-full flex-shrink-0 min-h-[64px] sm:min-h-[70px] relative z-30 flex items-center justify-center transition-opacity duration-150 {isRunning
      ? 'opacity-20 hover:opacity-100'
      : 'opacity-100'}"
  >
    <ModeBar
      onchange={controller.initTest}
      onrefocus={controller.focusInput}
      bind:isAnyModalOpen={isModeBarModalOpen}
      bind:isCustomBarOpen
    />
  </div>

  <!-- Central Typing Arena Stage (Viewport-budgeted, overflow-isolated centering anchor) -->
  <div
    use:viewportBudget.observeStage
    class="flex-1 min-h-0 w-full flex flex-col items-center justify-center relative select-none overflow-hidden"
  >
    <!-- Centered Stage Anchor (Safe adaptive vertical offset) -->
    <div
      class="w-full flex flex-col items-center justify-center transition-transform duration-200 ease-out"
      style:transform={layoutSpec.opticalOffsetPx !== 0 ? `translateY(${layoutSpec.opticalOffsetPx}px)` : undefined}
    >
      <div
        class={[
          "w-full [contain:layout_style]",
          arenaWidthClasses[store.arenaWidth] ?? "max-w-5xl",
        ].join(" ")}
      >
        <ArenaSurfaceFrame
          variant={surfaceVariant}
          density={layoutSpec.density}
          surfaceSlotMinHeightPx={stagePlacement.surfaceSlotMinHeightPx}
          mode={store.mode}
          difficulty={store.difficulty}
          customText={store.customText}
          customTextTitle={store.customTextTitle}
          customTimeLimit={store.customTimeLimit}
          {isSelectingCustomText}
          {isRunning}
          showLiveStats={store.showLiveStats}
          {showFocusOverlay}
          capsLockVisible={showCapsLockWarning}
          remainingWordsCount={controller.remainingWordsCount}
          quoteWordsCount={controller.quoteWordsCount}
          zenSpacesCount={controller.zenSpacesCount}
          timeRemainingSeconds={controller.timeRemainingSeconds}
          speedDisplay={controller.speedDisplay}
          accuracyDisplay={controller.accuracyDisplay}
          {cardlessHeaderVm}
          changeTextLabel={t("arena.changeText")}
          restartLabel={t("arena.restart")}
          {difficultyLabel}
          onOpenCustomTextSelector={openCustomTextSelector}
          onRefocus={controller.focusInput}
          onRestart={controller.restartTest}
        >
          <!-- Word Stream View (Pure Focus Zone) OR Direct Passage Selector (Typing Master Flow) -->
          {#if isCustomSelecting}
            <div class="w-full my-auto">
              <CustomTextSelector
                embedded
                currentTextId={store.customTextId}
                canCancel={Boolean(store.customText)}
                onselect={handleSelectCustomText}
                onclose={closeCustomTextSelector}
              />
            </div>
          {:else}
            <div
              class={[
                "my-auto transition-opacity duration-150",
                layoutSpec.density === "compact" ? "py-0.5" : "py-1.5 sm:py-2",
                showFocusOverlay ? "opacity-25 select-none pointer-events-none" : "",
              ].filter(Boolean).join(" ")}
            >
              <WordStream
                words={controller.words}
                currentWordIndex={controller.currentWordIndex}
                currentCharIndex={controller.currentCharIndex}
                caretStyle={store.caretStyle}
                mode={store.mode}
                isTyping={isRunning}
                fontSizePreset={store.fontSizePreset}
                arenaFontSizeCss={layoutSpec.arenaFontSizeCss}
                arenaLineHeightCss={layoutSpec.arenaLineHeightCss}
                rowGapPx={layoutSpec.rowGapPx}
                compactPadding={layoutSpec.density === "compact"}
                typographyKey={layoutSpec.typographyKey}
                visibleLines={layoutSpec.effectiveVisibleLines}
                smoothCaret={store.smoothCaret}
                resetKey={controller.testSessionRevision}
                highlightActiveWord={store.highlightActiveWord}
                tapeEnabled={store.tapeEnabled}
                tapeMode={store.tapeMode}
                tapeMargin={store.tapeMargin}
              />
            </div>
          {/if}
        </ArenaSurfaceFrame>
      </div>

      <!-- Hand Guide Integrated Sub-Stage (Adaptive spacing & horizontal-safe scale) -->
      {#if store.handGuideEnabled && handVisualState}
        <div
          class="w-full flex justify-center pointer-events-none transition-opacity duration-200"
          style:margin-top="{layoutSpec.assistMarginTopPx}px"
        >
          <HandGuide
            visualState={handVisualState}
            mode={store.handGuideMode}
            style={store.handGuideStyle}
            legendStyle={store.handGuideLegendStyle}
            showHands={store.handGuideHands}
            size={layoutSpec.effectiveHandGuideScale}
          />
        </div>
      {/if}

      <!-- Keymap Visual (mutually exclusive with HandGuide; adaptive scale & margin) -->
      {#if store.keymapVisible}
        <div
          class="w-full flex justify-center pointer-events-none transition-opacity duration-200 relative z-10"
          style:margin-top="{layoutSpec.assistMarginTopPx}px"
        >
          <Keymap
            bind:this={keymapRef}
            layout={keymapLayout}
            mode={store.keymapMode}
            style={store.keymapStyle}
            legendStyle={store.keymapLegendStyle}
            showKeys={store.keymapShowKeys}
            size={layoutSpec.effectiveKeymapScale}
            nextKeyCode={keymapNextKeyCode}
            isShiftActive={liveShift.active}
          />
        </div>
      {/if}
    </div>
  </div>

  <!-- Bottom Navigation & Shortcuts Hint (Fixed-height quiet footer) -->
  <ArenaShortcutFooter mode={store.mode} {isRunning} />
</div>

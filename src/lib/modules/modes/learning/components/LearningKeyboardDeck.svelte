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
  import './LearningKeyboardDeck.css';
  import type {
    HandGuideHands,
    HandGuideLegendStyle,
    HandGuideStyle,
    HandVisualState,
    KeyboardLayoutDef,
  } from '@/core/hand-guide';
  import type {
    KeymapLegendStyle,
    KeymapMode,
    KeymapShowKeys,
    KeymapStyle,
  } from '@/core/keymap';
  import type { SpeedUnit } from '@/core/typing-engine';
  import {
    KEYMAP_GAP_RATIO,
    buildKeycapUnitLayoutMap,
    computeHandOverlayPose,
    resolveStaticOverlayEnvelopeHeightU,
    type HandOverlayGeometryResult,
  } from '@/core/learning/hand-overlay-geometry';
  import {
    computeHandSpriteBlueprint,
    resolveSpriteOverlayViewBox,
  } from '@/core/learning/hand-sprite-guide';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../logic/learning-speed-format.js';
  import {
    resolveCoachDisplayState,
    type CoachDisplayState,
  } from '../logic/learning-settings-codec.js';
  import Keymap from '#lib/modules/typing-shared/components/Keymap.svelte';
  import LearningHandOverlay from './LearningHandOverlay.svelte';
  import LearningDeckQuickSettings from './LearningDeckQuickSettings.svelte';
  import { EyeSlash, Hand, Keyboard } from 'phosphor-svelte';

  interface Props {
    layout: KeyboardLayoutDef;
    keymapEnabled: boolean;
    handGuideEnabled: boolean;
    keymapMode: KeymapMode;
    keymapStyle: KeymapStyle;
    keymapLegendStyle: KeymapLegendStyle;
    keymapShowKeys: KeymapShowKeys;
    keymapSize: number;
    handVisualState: HandVisualState;
    handGuideStyle: HandGuideStyle;
    handGuideLegendStyle?: HandGuideLegendStyle;
    handGuideHands: HandGuideHands;
    handGuideSize?: number;
    handGuideTipGlow?: boolean;
    handGuideFingerLabels?: boolean;
    nextExpectedChar: string | null;
    nextKeyCode: string | null;
    isShiftActive: boolean;
    activeKeyCode?: string | null;
    activeKeyCorrect?: boolean;
    wpm: number;
    speedUnit?: SpeedUnit;
    accuracy: number;
    minWpmTarget?: number;
    minAccTarget?: number;
    hasStarted: boolean;
    isTypingActive?: boolean;
    isFreeExplore?: boolean;
    showLiveTargets?: boolean;
    previewMode?: boolean;
    onselectcoachmode?: (mode: CoachDisplayState) => void;
    ontogglehandguide?: () => void;
    ontogglekeymap?: () => void;
    onopensettings?: () => void;
    onfocusarena?: () => void;
    onquicksettingsopenchange?: (open: boolean) => void;
    onshiftpointerchange?: (active: boolean) => void;
  }

  let {
    layout,
    keymapEnabled,
    handGuideEnabled,
    keymapMode,
    keymapStyle,
    keymapLegendStyle,
    keymapShowKeys,
    keymapSize,
    handVisualState,
    handGuideStyle,
    handGuideLegendStyle = 'dynamic',
    handGuideHands,
    handGuideSize: _handGuideSize = 1.5,
    handGuideTipGlow = true,
    handGuideFingerLabels = true,
    nextExpectedChar,
    nextKeyCode,
    isShiftActive,
    activeKeyCode = null,
    activeKeyCorrect = true,
    wpm,
    speedUnit = 'wpm',
    accuracy,
    minWpmTarget = 25,
    minAccTarget = 94,
    hasStarted,
    isTypingActive = false,
    isFreeExplore = false,
    showLiveTargets = true,
    previewMode = false,
    onselectcoachmode,
    ontogglehandguide,
    ontogglekeymap,
    onopensettings,
    onfocusarena,
    onquicksettingsopenchange,
    onshiftpointerchange,
  }: Props = $props();

  const { t } = useI18n();

  let keymapComponent = $state<{ pulse: (code: string, isCorrect: boolean) => void } | null>(null);
  let isQuickSettingsOpen = $state(false);
  let isBarHovered = $state(false);

  export function pulse(code: string, isCorrect: boolean) {
    keymapComponent?.pulse(code, isCorrect);
  }

  const coachState = $derived(resolveCoachDisplayState(keymapEnabled, handGuideEnabled));
  const hasAnyVisualGuide = $derived(keymapEnabled || handGuideEnabled);
  const shouldAutoCollapseControls = $derived(
    !previewMode && isTypingActive && !isQuickSettingsOpen && !isBarHovered,
  );

  // Static keyboard layout map (keystroke-invariant; zero rebuilds while typing).
  const layoutMap = $derived(buildKeycapUnitLayoutMap(layout, keymapStyle, keymapShowKeys));

  // Hand kinematics pose solver only runs when Hand Guide is visibly enabled.
  const overlayPose = $derived.by<HandOverlayGeometryResult | null>(() =>
    handGuideEnabled
      ? computeHandOverlayPose({
          layout,
          style: keymapStyle,
          showKeys: keymapShowKeys,
          visualState: handVisualState,
          nextExpectedChar,
          precomputedLayoutMap: layoutMap,
        })
      : null,
  );

  const gapMultiplier = KEYMAP_GAP_RATIO.toFixed(6);
  const isCoachHidden = $derived(coachState === 'off');

  function handleToggleHandsClick() {
    if (ontogglehandguide) {
      ontogglehandguide();
    } else if (onselectcoachmode) {
      onselectcoachmode(
        resolveCoachDisplayState(keymapEnabled, !handGuideEnabled),
      );
    }
    onfocusarena?.();
  }

  function handleToggleKeymapClick() {
    if (ontogglekeymap) {
      ontogglekeymap();
    } else if (onselectcoachmode) {
      onselectcoachmode(
        resolveCoachDisplayState(!keymapEnabled, handGuideEnabled),
      );
    }
    onfocusarena?.();
  }

  function handleToggleAllOffClick() {
    onselectcoachmode?.(isCoachHidden ? 'both' : 'off');
    onfocusarena?.();
  }
  const isStandaloneHands = $derived(!keymapEnabled && handGuideEnabled);
  const spriteBlueprint = $derived.by(() =>
    handGuideEnabled && overlayPose
      ? computeHandSpriteBlueprint({
          pose: overlayPose,
          visualState: handVisualState,
          layout,
          keymapLegendStyle,
          handGuideLegendStyle,
          isShiftActive,
        })
      : null,
  );
  const handViewBox = $derived(
    handGuideEnabled && spriteBlueprint && overlayPose
      ? resolveSpriteOverlayViewBox(
          spriteBlueprint,
          overlayPose,
          handGuideHands,
          isStandaloneHands,
        )
      : { widthU: layoutMap.totalWidthU, heightU: layoutMap.totalHeightU },
  );
  const staticEnvelopeHeightU = $derived(
    resolveStaticOverlayEnvelopeHeightU(layoutMap),
  );
  const deckViewHeightU = $derived(
    previewMode
      ? handGuideEnabled
        ? isStandaloneHands
          ? handViewBox.heightU + 0.15
          : staticEnvelopeHeightU
        : layoutMap.totalHeightU + 0.25
      : isStandaloneHands
        ? handViewBox.heightU + 0.15
        : staticEnvelopeHeightU,
  );
  const previewFitWidthU = $derived(
    isStandaloneHands ? handViewBox.widthU : layoutMap.totalWidthU,
  );
  const effectiveUnifiedScale = $derived(keymapSize ?? _handGuideSize);
</script>

<section
  class={[
    'learning-deck-shell w-full flex flex-col [contain:layout_style]',
    previewMode
      ? 'gap-0 py-1'
      : hasAnyVisualGuide
        ? 'gap-2 flex-1 min-h-0 justify-center'
        : 'gap-2 flex-none justify-center pt-1',
  ].join(' ')}
  aria-label={t('learning.arena.keyboardDeckAria')}
>
  <!-- Whisper-Quiet Telemetry & Auto-Collapsing Icon-Only Coach Control Strip (no transform/scale to keep fixed popover unclipped) -->
  {#if !previewMode || showLiveTargets}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="relative z-40 flex-none w-full max-w-5xl mx-auto min-h-[38px] flex items-center justify-between gap-2 px-1"
    onmouseenter={() => {
      isBarHovered = true;
    }}
    onmouseleave={() => {
      isBarHovered = false;
    }}
  >
    {#if showLiveTargets}
      <div class="flex items-center gap-4 text-xs font-mono text-tt-text-secondary">
        <div class="flex items-baseline gap-1.5" role="status">
          <span class="font-semibold text-sm text-tt-text/90 tabular-nums">
            {hasStarted ? convertLearningSpeed(wpm, speedUnit) : '—'}
          </span>
          <span class="uppercase tracking-wider text-2xs">
            {t(resolveSpeedUnitLabelKey(speedUnit))}
          </span>
          {#if !isFreeExplore && !previewMode}
            <span class="text-tt-text-secondary/65 text-2xs hidden sm:inline">
              ({t('learning.arena.targetShort', { value: convertLearningSpeed(minWpmTarget, speedUnit) })})
            </span>
          {/if}
        </div>

        <div class="flex items-baseline gap-1.5" role="status">
          <span
            class={[
              'font-semibold text-sm tabular-nums',
              !hasStarted
                ? 'text-tt-text/90'
                : accuracy >= minAccTarget
                  ? 'text-status-green'
                  : 'text-status-red',
            ].join(' ')}
          >
            {hasStarted ? `${Math.round(accuracy)}%` : '—'}
          </span>
          <span class="uppercase tracking-wider text-2xs">
            {t('learning.arena.accuracyLabel')}
          </span>
          {#if !isFreeExplore && !previewMode}
            <span class="text-tt-text-secondary/65 text-2xs hidden sm:inline">
              ({t('learning.arena.targetShort', { value: `${minAccTarget}%` })})
            </span>
          {/if}
        </div>
      </div>
    {:else}
      <div></div>
    {/if}

    {#if !previewMode}
      <div
        class={[
          'flex items-center gap-1.5 motion-safe:transition-opacity duration-200',
          shouldAutoCollapseControls
            ? 'opacity-0 pointer-events-none'
            : 'opacity-100',
        ].join(' ')}
      >
        {#if onselectcoachmode || ontogglehandguide || ontogglekeymap}
          <div
            role="group"
            aria-label={t('learning.arena.coachToggle.groupAria')}
            class="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-tt-surface/80 border border-tt-separator/45"
          >
            <button
              type="button"
              aria-pressed={handGuideEnabled}
              aria-label={t('learning.arena.toggleHands')}
              title={t('learning.arena.toggleHands')}
              class={[
                'min-h-[34px] min-w-[34px] w-9 h-8.5 rounded-lg inline-flex items-center justify-center cursor-pointer motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-tt-primary',
                handGuideEnabled
                  ? 'bg-tt-primary text-white shadow-2xs'
                  : 'text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2',
              ].join(' ')}
              onclick={handleToggleHandsClick}
            >
              <Hand class="w-4 h-4 shrink-0" weight={handGuideEnabled ? 'fill' : 'regular'} aria-hidden="true" />
            </button>

            <button
              type="button"
              aria-pressed={keymapEnabled}
              aria-label={t('learning.arena.toggleKeyboard')}
              title={t('learning.arena.toggleKeyboard')}
              class={[
                'min-h-[34px] min-w-[34px] w-9 h-8.5 rounded-lg inline-flex items-center justify-center cursor-pointer motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-tt-primary',
                keymapEnabled
                  ? 'bg-tt-primary text-white shadow-2xs'
                  : 'text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2',
              ].join(' ')}
              onclick={handleToggleKeymapClick}
            >
              <Keyboard class="w-4 h-4 shrink-0" weight={keymapEnabled ? 'fill' : 'regular'} aria-hidden="true" />
            </button>

            {#if onselectcoachmode}
              <button
                type="button"
                aria-pressed={isCoachHidden}
                aria-label={t('learning.arena.coachToggle.off')}
                title={isCoachHidden ? t('learning.arena.coachToggle.both') : t('learning.arena.coachToggle.off')}
                class={[
                  'min-h-[34px] min-w-[34px] w-9 h-8.5 rounded-lg inline-flex items-center justify-center cursor-pointer motion-safe:transition-colors focus-visible:outline-2 focus-visible:outline-tt-primary',
                  isCoachHidden
                    ? 'bg-tt-surface-elevated text-tt-text shadow-2xs border border-tt-separator/50'
                    : 'text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2',
                ].join(' ')}
                onclick={handleToggleAllOffClick}
              >
                <EyeSlash class="w-4 h-4 shrink-0" weight={isCoachHidden ? 'fill' : 'regular'} aria-hidden="true" />
              </button>
            {/if}
          </div>
        {/if}

        <LearningDeckQuickSettings
          {isTypingActive}
          onopenfullsettings={onopensettings}
          onclose={() => onfocusarena?.()}
          onopenchange={(open) => {
            isQuickSettingsOpen = open;
            onquicksettingsopenchange?.(open);
          }}
        />
      </div>
    {/if}
  </div>
  {/if}

  <!-- Orthogonal 4-State Visual Stage: Keys+Hands / Keys Only / Hands Only / Hidden -->
  {#if hasAnyVisualGuide}
    <div
      class={[
        'learning-deck-stage relative z-10 w-full flex items-center justify-center overflow-visible',
        previewMode ? 'learning-deck-stage-preview' : 'flex-1 min-h-[220px]',
      ].join(' ')}
      style:--deck-scale={effectiveUnifiedScale}
      style:--deck-total-u={layoutMap.totalWidthU}
      style:--deck-preview-fit-u={previewFitWidthU}
      style:--deck-view-height-u={deckViewHeightU}
      style:--deck-gap-ratio={gapMultiplier}
    >
      <div
        class="learning-deck-canvas relative mx-auto"
        style:width={keymapEnabled
          ? 'calc(var(--deck-unit) * var(--deck-total-u))'
          : `calc(var(--deck-unit) * ${handViewBox.widthU})`}
        style:height={keymapEnabled
          ? !previewMode
            ? `calc(var(--deck-unit) * ${staticEnvelopeHeightU})`
            : handGuideEnabled
              ? `calc(var(--deck-unit) * ${staticEnvelopeHeightU})`
              : undefined
          : `calc(var(--deck-unit) * ${handViewBox.heightU})`}
      >
        {#if keymapEnabled}
          <Keymap
            bind:this={keymapComponent}
            {layout}
            mode={keymapMode}
            style={keymapStyle}
            legendStyle={keymapLegendStyle}
            showKeys={keymapShowKeys}
            size={effectiveUnifiedScale}
            unitCss="var(--deck-unit)"
            gapCss="calc(var(--deck-unit) * var(--deck-gap-ratio))"
            {activeKeyCode}
            {activeKeyCorrect}
            {nextKeyCode}
            {isShiftActive}
            interactiveShiftPreview={previewMode}
            {onshiftpointerchange}
          />
        {/if}

        {#if handGuideEnabled && overlayPose}
          <div
            class={keymapEnabled
              ? 'absolute top-0 left-1/2 -translate-x-1/2 pointer-events-none z-10'
              : 'w-full h-full pointer-events-none z-10'}
            style:width={keymapEnabled
              ? 'calc(var(--deck-unit) * var(--deck-total-u))'
              : undefined}
          >
            <LearningHandOverlay
              pose={overlayPose}
              visualState={handVisualState}
              {layout}
              {keymapLegendStyle}
              {isShiftActive}
              blueprint={spriteBlueprint}
              showHands={handGuideHands}
              showFingertipGlow={handGuideTipGlow}
              showFingerLabels={handGuideFingerLabels}
              style={handGuideStyle}
              legendStyle={handGuideLegendStyle}
              targetChar={nextExpectedChar}
              standalone={isStandaloneHands}
            />
          </div>
        {/if}
      </div>
    </div>
  {/if}
</section>

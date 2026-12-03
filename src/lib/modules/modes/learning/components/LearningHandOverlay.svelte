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
  /**
   * Stage 7 — Pure $props() Original 2x HD Poised Hand Sprite Overlay + Knuckle-Base Labels.
   * Preserves 100% of the original poised hand artwork while adding crisp 2x HD clarity,
   * calm home-row stability, toggleable knuckle-base keycap labels, and fingertip target glow.
   */
  import './LearningHandOverlay.css';
  import { onMount } from 'svelte';
  import type {
    HandGuideHands,
    HandGuideLegendStyle,
    HandGuideStyle,
    HandVisualState,
    KeyboardLayoutDef,
    VisualFingerState,
  } from '@/core/hand-guide';
  import type { KeymapLegendStyle } from '@/core/keymap';
  import type { HandOverlayGeometryResult } from '@/core/learning/hand-overlay-geometry';
  import {
    SPRITE_SHEET_ASSET_URL,
    SPRITE_SHEET_PIXEL_HEIGHT,
    SPRITE_SHEET_PIXEL_WIDTH,
    computeHandSpriteBlueprint,
    resolveSpriteOverlayViewBox,
    type HandFingertipGlowNode,
    type HandSideSpriteBlueprint,
    type HandSpriteOverlayBlueprint,
    type LearningFingerLabelTone,
  } from '@/core/learning/hand-sprite-guide';
  import {
    areSpriteSlicesReady,
    getCachedSpriteSliceUrl,
    preloadAllHandSpriteSlices,
    subscribeSpriteSlicesReady,
  } from '../logic/hand-sprite-preloader.js';

  interface Props {
    pose: HandOverlayGeometryResult;
    visualState?: HandVisualState;
    layout?: KeyboardLayoutDef;
    keymapLegendStyle?: KeymapLegendStyle;
    isShiftActive?: boolean;
    showHands?: HandGuideHands;
    /** Toggleable per-fingertip interactive target glow (enabled by default). */
    showFingertipGlow?: boolean;
    /** Toggleable knuckle-base keycap character badges (enabled by default). */
    showFingerLabels?: boolean;
    /** Optional precomputed blueprint from LearningKeyboardDeck to avoid duplicate computation. */
    blueprint?: HandSpriteOverlayBlueprint | null;
    /** Preserved on Props for backward-compatible caller contracts; Learning Mode enforces 1 canonical sprite style. */
    style?: HandGuideStyle;
    /** Preserved on Props for backward-compatible caller contracts. */
    legendStyle?: HandGuideLegendStyle;
    targetChar?: string | null;
    standalone?: boolean;
  }

  let {
    pose,
    visualState,
    layout,
    keymapLegendStyle = 'dynamic',
    isShiftActive = false,
    showHands = 'both',
    showFingertipGlow = true,
    showFingerLabels = true,
    blueprint = null,
    style: _style = 'robot',
    legendStyle: _legendStyle = 'dynamic',
    targetChar = null,
    standalone = false,
  }: Props = $props();

  const instanceId = Math.floor(Math.random() * 1_000_000_000).toString(36);
  const gradIds = {
    idle: `lho-tip-idle-${instanceId}`,
    target: `lho-tip-target-${instanceId}`,
    shift_target: `lho-tip-shift-${instanceId}`,
    pressed: `lho-tip-pressed-${instanceId}`,
    pressed_error: `lho-tip-error-${instanceId}`,
  } as const;

  let sliceEpoch = $state(areSpriteSlicesReady() ? 1 : 0);

  onMount(() => {
    const unsubscribe = subscribeSpriteSlicesReady(() => {
      sliceEpoch += 1;
    });
    void preloadAllHandSpriteSlices();
    return unsubscribe;
  });

  const fallbackVisualState = $derived.by<HandVisualState | undefined>(() => {
    if (visualState) return visualState;
    return {
      fingerStates: {
        l_pinky: pose.leftHand.fingers[0]?.state ?? 'idle',
        l_ring: pose.leftHand.fingers[1]?.state ?? 'idle',
        l_middle: pose.leftHand.fingers[2]?.state ?? 'idle',
        l_index: pose.leftHand.fingers[3]?.state ?? 'idle',
        l_thumb: pose.leftHand.fingers[4]?.state ?? 'idle',
        r_thumb: pose.rightHand.fingers[0]?.state ?? 'idle',
        r_index: pose.rightHand.fingers[1]?.state ?? 'idle',
        r_middle: pose.rightHand.fingers[2]?.state ?? 'idle',
        r_ring: pose.rightHand.fingers[3]?.state ?? 'idle',
        r_pinky: pose.rightHand.fingers[4]?.state ?? 'idle',
      },
      targetChar: targetChar ?? null,
      isSuspended: false,
    };
  });

  const spriteBlueprint = $derived.by(() =>
    blueprint ??
    computeHandSpriteBlueprint({
      pose,
      visualState: fallbackVisualState,
      layout,
      keymapLegendStyle,
      isShiftActive,
    }),
  );

  const viewBox = $derived(
    resolveSpriteOverlayViewBox(spriteBlueprint, pose, showHands, standalone),
  );

  const visibleHands = $derived.by<readonly HandSideSpriteBlueprint[]>(() => {
    if (showHands === 'left') return [spriteBlueprint.leftHand];
    if (showHands === 'right') return [spriteBlueprint.rightHand];
    return [spriteBlueprint.leftHand, spriteBlueprint.rightHand];
  });

  function stateCssClass(state: VisualFingerState): string {
    switch (state) {
      case 'target':
        return 'lho-finger-target';
      case 'shift_target':
        return 'lho-finger-shift';
      case 'pressed':
        return 'lho-finger-pressed';
      case 'pressed_error':
        return 'lho-finger-error';
      case 'idle':
      default:
        return 'lho-finger-idle';
    }
  }

  function labelToneCssClass(tone: LearningFingerLabelTone): string {
    switch (tone) {
      case 'target':
        return 'lho-label-target';
      case 'shift':
        return 'lho-label-shift';
      case 'pressed':
        return 'lho-label-pressed';
      case 'error':
        return 'lho-label-error';
      case 'idle':
      default:
        return 'lho-label-idle';
    }
  }

  function resolveMirrorTransform(hand: HandSideSpriteBlueprint): string | undefined {
    if (!hand.sprite.source.mirrorX) return undefined;
    const centerX = hand.sprite.xU + hand.sprite.widthU * 0.5;
    return `translate(${(centerX * 2).toFixed(3)} 0) scale(-1 1)`;
  }

  function resolveMotionTransform(hand: HandSideSpriteBlueprint): string {
    const dx = hand.sprite.reachShiftXU;
    const dy = hand.sprite.reachShiftYU + hand.sprite.strikePressYU;
    return `translate(${dx.toFixed(3)}px, ${dy.toFixed(3)}px)`;
  }

  function resolveTipGradientId(tip: HandFingertipGlowNode): string {
    return gradIds[tip.state];
  }
</script>

<svg
  class={[
    'lho-svg pointer-events-none select-none overflow-visible',
    standalone ? 'lho-mode-standalone' : 'lho-mode-overlay',
  ].join(' ')}
  viewBox={viewBox.viewBoxAttr}
  preserveAspectRatio="xMidYMin meet"
  aria-hidden="true"
  data-hand-style={_style}
  data-hand-legend={_legendStyle}
  data-tip-glow={showFingertipGlow ? 'on' : 'off'}
  data-finger-labels={showFingerLabels ? 'on' : 'off'}
  data-target-char={targetChar ?? ''}
>
  {#if showFingertipGlow}
    <defs>
      <radialGradient id={gradIds.idle} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--tt-text)" stop-opacity="0.34" />
        <stop offset="55%" stop-color="var(--tt-text)" stop-opacity="0.10" />
        <stop offset="100%" stop-color="var(--tt-text)" stop-opacity="0" />
      </radialGradient>
      <radialGradient id={gradIds.target} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--tt-primary)" stop-opacity="0.88" />
        <stop offset="48%" stop-color="var(--tt-primary)" stop-opacity="0.42" />
        <stop offset="100%" stop-color="var(--tt-primary)" stop-opacity="0" />
      </radialGradient>
      <radialGradient id={gradIds.shift_target} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--color-status-orange)" stop-opacity="0.86" />
        <stop offset="48%" stop-color="var(--color-status-orange)" stop-opacity="0.38" />
        <stop offset="100%" stop-color="var(--color-status-orange)" stop-opacity="0" />
      </radialGradient>
      <radialGradient id={gradIds.pressed} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--color-status-green)" stop-opacity="0.92" />
        <stop offset="48%" stop-color="var(--color-status-green)" stop-opacity="0.45" />
        <stop offset="100%" stop-color="var(--color-status-green)" stop-opacity="0" />
      </radialGradient>
      <radialGradient id={gradIds.pressed_error} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--color-status-red)" stop-opacity="0.94" />
        <stop offset="48%" stop-color="var(--color-status-red)" stop-opacity="0.46" />
        <stop offset="100%" stop-color="var(--color-status-red)" stop-opacity="0" />
      </radialGradient>
    </defs>
  {/if}

  {#each visibleHands as hand (hand.side)}
    {@const sliceUrl = sliceEpoch >= 0 ? getCachedSpriteSliceUrl(hand.sprite.source.sliceKey) : null}
    <g
      data-hand-overlay={hand.side}
      data-hand-pose={hand.sprite.poseId}
      data-hand-mirrored={hand.sprite.source.mirrorX ? 'true' : 'false'}
      transform={hand.rotationDeg !== 0
        ? `rotate(${hand.rotationDeg} ${hand.originXU} ${hand.originYU})`
        : undefined}
    >
      <g
        class={[
          'lho-hand-motion',
          stateCssClass(hand.activeState),
        ].join(' ')}
        style:transform={resolveMotionTransform(hand)}
      >
        <g
          class={[
            'lho-hand-sprite-layer',
            hand.hasActiveFinger ? 'lho-hand-active' : 'lho-hand-resting',
          ].join(' ')}
          transform={resolveMirrorTransform(hand)}
        >
          {#if sliceUrl}
            <image
              href={sliceUrl}
              x={hand.sprite.xU.toFixed(3)}
              y={hand.sprite.yU.toFixed(3)}
              width={hand.sprite.widthU.toFixed(3)}
              height={hand.sprite.heightU.toFixed(3)}
              preserveAspectRatio="none"
              class="lho-sprite-image"
            />
          {:else}
            <svg
              x={hand.sprite.xU.toFixed(3)}
              y={hand.sprite.yU.toFixed(3)}
              width={hand.sprite.widthU.toFixed(3)}
              height={hand.sprite.heightU.toFixed(3)}
              viewBox={`${hand.sprite.pixelRect.x} ${hand.sprite.pixelRect.y} ${hand.sprite.pixelRect.width} ${hand.sprite.pixelRect.height}`}
              preserveAspectRatio="none"
              overflow="hidden"
            >
              <image
                href={SPRITE_SHEET_ASSET_URL}
                x="0"
                y="0"
                width={SPRITE_SHEET_PIXEL_WIDTH}
                height={SPRITE_SHEET_PIXEL_HEIGHT}
                preserveAspectRatio="none"
                class="lho-sprite-image"
              />
            </svg>
          {/if}
        </g>

        <!-- Toggleable Stationary Knuckle-Base Keycap Character Labels -->
        {#if showFingerLabels}
          <g class="lho-base-labels-layer" data-finger-labels-hand={hand.side}>
            {#each hand.baseLabels as label (label.fingerId)}
              <g
                data-base-label-finger={label.fingerId}
                data-label-tone={label.tone}
                data-label-emphasized={label.isEmphasized ? 'true' : 'false'}
                class={[
                  'lho-base-label',
                  labelToneCssClass(label.tone),
                  label.isEmphasized ? 'lho-label-emphasized' : 'lho-label-calm',
                ].join(' ')}
              >
                <rect
                  x={(label.localXU - label.widthU * 0.5).toFixed(3)}
                  y={(label.localYU - label.heightU * 0.5).toFixed(3)}
                  width={label.widthU.toFixed(3)}
                  height={label.heightU.toFixed(3)}
                  rx={label.radiusU.toFixed(3)}
                  class="lho-base-label-pill"
                />
                <text
                  x={label.localXU.toFixed(3)}
                  y={(label.localYU + 0.008).toFixed(3)}
                  text-anchor="middle"
                  dominant-baseline="central"
                  class={[
                    'lho-base-label-text',
                    label.isCompactGlyph ? 'lho-base-label-text-compact' : '',
                  ].join(' ')}
                >{label.text}</text>
              </g>
            {/each}
          </g>
        {/if}

        <!-- Toggleable Interactive Per-Fingertip Target Glow -->
        {#if showFingertipGlow}
          <g class="lho-fingertip-glow-layer" data-fingertip-glow-hand={hand.side}>
            {#each hand.fingertips as tip (tip.fingerId)}
              {@const isActiveTip = tip.state !== 'idle'}
              <g
                data-fingertip-role={tip.role}
                data-fingertip-state={tip.state}
                class={[
                  'lho-tip-node',
                  stateCssClass(tip.state),
                  isActiveTip ? 'lho-tip-active' : 'lho-tip-resting',
                ].join(' ')}
              >
                <circle
                  cx={tip.localXU.toFixed(3)}
                  cy={tip.localYU.toFixed(3)}
                  r={isActiveTip ? '0.32' : '0.14'}
                  fill={`url(#${resolveTipGradientId(tip)})`}
                  class="lho-tip-halo"
                />
                <circle
                  cx={tip.localXU.toFixed(3)}
                  cy={tip.localYU.toFixed(3)}
                  r={isActiveTip ? '0.095' : '0.038'}
                  class="lho-tip-core"
                />
                {#if isActiveTip}
                  <circle
                    cx={tip.localXU.toFixed(3)}
                    cy={tip.localYU.toFixed(3)}
                    r="0.165"
                    fill="none"
                    stroke-width="0.026"
                    class="lho-tip-ring"
                  />
                {/if}
              </g>
            {/each}
          </g>
        {/if}
      </g>
    </g>
  {/each}
</svg>

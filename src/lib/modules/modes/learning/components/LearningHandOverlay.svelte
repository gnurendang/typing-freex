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
   * Stage 8 — Pure $props() Orchestrator for 2x HD Poised Hand Sprite Overlay.
   * Composes HandSpriteLayer, HandFingerBaseLabelsLayer, and HandFingertipGlowLayer
   * with decoupled Reach Glide vs 0ms Strike Depth groups.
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
    computeHandSpriteBlueprint,
    resolveSpriteOverlayViewBox,
    type HandSideSpriteBlueprint,
    type HandSpriteOverlayBlueprint,
  } from '@/core/learning/hand-sprite-guide';
  import {
    areSpriteSlicesReady,
    getCachedSpriteSliceUrl,
    preloadAllHandSpriteSlices,
    subscribeSpriteSlicesReady,
  } from '../logic/hand-sprite-preloader.js';
  import HandSpriteLayer from './hand-guide/HandSpriteLayer.svelte';
  import HandFingerBaseLabelsLayer from './hand-guide/HandFingerBaseLabelsLayer.svelte';
  import HandFingertipGlowLayer from './hand-guide/HandFingertipGlowLayer.svelte';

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
    /** Active knuckle-base label mode (`dynamic`, `keys`, `finger_name`, `blank`). */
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
    legendStyle = 'dynamic',
    targetChar = null,
    standalone = false,
  }: Props = $props();

  const instanceId = $props.id();
  const gradIds = {
    target: `lho-tip-target-${instanceId}`,
    shift: `lho-tip-shift-${instanceId}`,
    pressed: `lho-tip-pressed-${instanceId}`,
    error: `lho-tip-error-${instanceId}`,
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
      handGuideLegendStyle: legendStyle,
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

  function resolveReachTransform(hand: HandSideSpriteBlueprint): string {
    return `translate(${hand.sprite.reachShiftXU.toFixed(3)}px, ${hand.sprite.reachShiftYU.toFixed(3)}px)`;
  }

  function resolveStrikeTransform(hand: HandSideSpriteBlueprint): string {
    return `translate(0px, ${hand.sprite.strikePressYU.toFixed(3)}px)`;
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
  data-hand-legend={legendStyle}
  data-tip-glow={showFingertipGlow ? 'on' : 'off'}
  data-finger-labels={showFingerLabels ? 'on' : 'off'}
  data-target-char={targetChar ?? ''}
>
  {#if showFingertipGlow}
    <defs>
      <radialGradient id={gradIds.target} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--tt-lhand-tip-target)" stop-opacity="0.46" />
        <stop offset="58%" stop-color="var(--tt-lhand-tip-target)" stop-opacity="0.18" />
        <stop offset="100%" stop-color="var(--tt-lhand-tip-target)" stop-opacity="0" />
      </radialGradient>
      <radialGradient id={gradIds.shift} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--tt-lhand-tip-shift)" stop-opacity="0.46" />
        <stop offset="58%" stop-color="var(--tt-lhand-tip-shift)" stop-opacity="0.18" />
        <stop offset="100%" stop-color="var(--tt-lhand-tip-shift)" stop-opacity="0" />
      </radialGradient>
      <radialGradient id={gradIds.pressed} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--tt-lhand-tip-pressed)" stop-opacity="0.52" />
        <stop offset="58%" stop-color="var(--tt-lhand-tip-pressed)" stop-opacity="0.20" />
        <stop offset="100%" stop-color="var(--tt-lhand-tip-pressed)" stop-opacity="0" />
      </radialGradient>
      <radialGradient id={gradIds.error} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="var(--tt-lhand-tip-error)" stop-opacity="0.54" />
        <stop offset="58%" stop-color="var(--tt-lhand-tip-error)" stop-opacity="0.22" />
        <stop offset="100%" stop-color="var(--tt-lhand-tip-error)" stop-opacity="0" />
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
      <!-- Outer Reach Layer: smooth 95ms ease-out glide even across keydown events -->
      <g
        class="lho-hand-reach"
        style:transform={resolveReachTransform(hand)}
      >
        <!-- Inner Strike Layer: instant 0ms tactile tap depth on pressed/error -->
        <g
          class={['lho-hand-strike', stateCssClass(hand.activeState)].join(' ')}
          style:transform={resolveStrikeTransform(hand)}
        >
          <HandSpriteLayer {hand} {sliceUrl} />

          {#if showFingerLabels}
            <HandFingerBaseLabelsLayer side={hand.side} labels={hand.baseLabels} />
          {/if}

          {#if showFingertipGlow}
            <HandFingertipGlowLayer
              side={hand.side}
              fingertips={hand.fingertips}
              {gradIds}
            />
          {/if}
        </g>
      </g>
    </g>
  {/each}
</svg>

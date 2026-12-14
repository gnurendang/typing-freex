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
   * Stage 8c — Pure $props() Active-Only Fingertip Target Glow Layer.
   * Uses deterministic `$props.id()`, unified semantic tokens (`--tt-lhand-tip-*`),
   * high-contrast rim separation over lit keycaps, and WCAG 1.4.1 non-color shape cues.
   */
  import type {
    FingertipGlowTone,
    HandFingertipGlowNode,
    HandSpriteSide,
  } from '@/core/learning/hand-sprite-guide';
  import type { VisualFingerState } from '@/core/hand-guide';

  interface Props {
    side: HandSpriteSide;
    fingertips: readonly HandFingertipGlowNode[];
    gradIds: {
      readonly target: string;
      readonly shift: string;
      readonly pressed: string;
      readonly error: string;
    };
  }

  let { side, fingertips, gradIds }: Props = $props();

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

  function resolveGradientId(tone: FingertipGlowTone | null): string {
    switch (tone) {
      case 'shift':
        return gradIds.shift;
      case 'pressed':
        return gradIds.pressed;
      case 'error':
        return gradIds.error;
      case 'target':
      default:
        return gradIds.target;
    }
  }
</script>

<g class="lho-fingertip-glow-layer" data-fingertip-glow-hand={side}>
  {#each fingertips as tip (tip.fingerId)}
    {#if tip.isVisible}
      <g
        data-fingertip-role={tip.role}
        data-fingertip-state={tip.state}
        data-fingertip-ring={tip.ringStyle ?? 'solid'}
        class={[
          'lho-tip-node',
          'lho-tip-active',
          stateCssClass(tip.state),
        ].join(' ')}
      >
        <!-- Calibrated ambient halo -->
        <circle
          cx={tip.localXU.toFixed(3)}
          cy={tip.localYU.toFixed(3)}
          r={tip.haloRadiusU.toFixed(3)}
          fill={`url(#${resolveGradientId(tip.tone)})`}
          class="lho-tip-halo"
        />

        <!-- Contrast rim separating indicator cleanly from lit blue/green/red keycaps -->
        <circle
          cx={tip.localXU.toFixed(3)}
          cy={tip.localYU.toFixed(3)}
          r={tip.ringRadiusU.toFixed(3)}
          fill="none"
          class="lho-tip-contrast-ring"
        />

        <!-- Semantic precision ring with WCAG 1.4.1 pattern differentiation -->
        <circle
          cx={tip.localXU.toFixed(3)}
          cy={tip.localYU.toFixed(3)}
          r={tip.ringRadiusU.toFixed(3)}
          fill="none"
          stroke-dasharray={tip.ringStyle === 'dashed' ? '0.075 0.045' : undefined}
          class="lho-tip-ring"
        />

        {#if tip.ringStyle === 'double'}
          <circle
            cx={tip.localXU.toFixed(3)}
            cy={tip.localYU.toFixed(3)}
            r={(tip.ringRadiusU * 0.66).toFixed(3)}
            fill="none"
            class="lho-tip-inner-ring"
          />
        {:else if tip.ringStyle === 'cross'}
          <path
            d={`M ${(tip.localXU - 0.052).toFixed(3)} ${(tip.localYU - 0.052).toFixed(3)} L ${(tip.localXU + 0.052).toFixed(3)} ${(tip.localYU + 0.052).toFixed(3)} M ${(tip.localXU + 0.052).toFixed(3)} ${(tip.localYU - 0.052).toFixed(3)} L ${(tip.localXU - 0.052).toFixed(3)} ${(tip.localYU + 0.052).toFixed(3)}`}
            fill="none"
            stroke-linecap="round"
            class="lho-tip-error-cross"
          />
        {/if}

        <!-- Pinpoint focal dot with high-contrast rim (hidden on error cross for clarity) -->
        {#if tip.ringStyle !== 'cross'}
          <circle
            cx={tip.localXU.toFixed(3)}
            cy={tip.localYU.toFixed(3)}
            r={tip.coreRadiusU.toFixed(3)}
            class="lho-tip-core"
          />
        {/if}
      </g>
    {/if}
  {/each}
</g>

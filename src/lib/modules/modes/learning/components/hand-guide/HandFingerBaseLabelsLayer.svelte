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
   * Stage 8b — Pure $props() Translucent Mini-Keycap Knuckle-Base Labels Layer.
   * Renders frosted translucent adaptive mini-keycaps (non-overlapping bevel rim + clean top cap +
   * 100x sub-unit optical-centered glyph group) immune to WebKitGTK <1px font-size clipping.
   */
  import {
    FINGER_BASE_LABEL_SPEC,
    type HandSpriteSide,
    type LearningFingerBaseLabelNode,
    type LearningFingerLabelTone,
  } from '@/core/learning/hand-sprite-guide';

  interface Props {
    side: HandSpriteSide;
    labels: readonly LearningFingerBaseLabelNode[];
  }

  let { side, labels }: Props = $props();

  const invScaleAttr = (1 / FINGER_BASE_LABEL_SPEC.glyphCoordinateScale).toFixed(4);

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
</script>

<g class="lho-base-labels-layer" data-finger-labels-hand={side}>
  {#each labels as label (label.fingerId)}
    {#if label.visible}
      {@const capLeft = label.localXU - label.widthU * 0.5}
      {@const capTop = label.localYU - label.heightU * 0.5}
      {@const capBottom = capTop + label.heightU}
      {@const bevelInset = label.radiusU * 0.65}
      {@const bevelY = capBottom + label.bevelDepthU * 0.65}
      {@const cx = label.localXU}
      {@const cy = label.localYU}
      {@const glyphFontUnits = (
        label.glyphFontSizeU * FINGER_BASE_LABEL_SPEC.glyphCoordinateScale
      ).toFixed(1)}
      <g
        data-base-label-finger={label.fingerId}
        data-label-tone={label.tone}
        data-label-emphasized={label.isEmphasized ? 'true' : 'false'}
        data-label-yield={label.isOccludingActiveKey ? 'true' : 'false'}
        class={[
          'lho-base-label',
          labelToneCssClass(label.tone),
          label.isEmphasized ? 'lho-label-emphasized' : 'lho-label-calm',
          label.isOccludingActiveKey ? 'lho-label-yield' : '',
        ].join(' ')}
      >
        <!-- Non-overlapping bottom keycap rim (zero double-alpha overlap beneath translucent face) -->
        <path
          d={`M ${(capLeft + bevelInset).toFixed(3)} ${bevelY.toFixed(3)} L ${(capLeft + label.widthU - bevelInset).toFixed(3)} ${bevelY.toFixed(3)}`}
          fill="none"
          class="lho-base-label-bevel"
        />
        <!-- Translucent keycap top face -->
        <rect
          x={capLeft.toFixed(3)}
          y={capTop.toFixed(3)}
          width={label.widthU.toFixed(3)}
          height={label.heightU.toFixed(3)}
          rx={label.radiusU.toFixed(3)}
          class="lho-base-label-pill"
        />

        <!-- 100x coordinate sub-group eliminates WebKitGTK <1px font quantization & baseline drift -->
        <g transform={`translate(${cx.toFixed(3)}, ${cy.toFixed(3)}) scale(${invScaleAttr})`}>
          {#if label.glyphKind === 'spacebar'}
            <path
              d="M -10.5 -2.2 L -10.5 3.0 L 10.5 3.0 L 10.5 -2.2"
              fill="none"
              stroke-width="2.8"
              stroke-linecap="round"
              stroke-linejoin="round"
              class="lho-base-label-glyph"
            />
          {:else}
            <text
              x="0"
              y="0"
              dy={`${FINGER_BASE_LABEL_SPEC.capHeightCenterDyEm}em`}
              font-size={glyphFontUnits}
              text-anchor="middle"
              class="lho-base-label-text"
            >{label.text}</text>
          {/if}
        </g>
      </g>
    {/if}
  {/each}
</g>

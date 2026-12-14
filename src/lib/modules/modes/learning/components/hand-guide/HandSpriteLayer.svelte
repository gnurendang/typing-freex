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
   * Stage 8a — Pure $props() 2x HD Hand Sprite Layer.
   * Zero store imports, zero will-change GPU layer traps (sharp vector/raster parity).
   */
  import {
    SPRITE_SHEET_ASSET_URL,
    SPRITE_SHEET_PIXEL_HEIGHT,
    SPRITE_SHEET_PIXEL_WIDTH,
    type HandSideSpriteBlueprint,
  } from '@/core/learning/hand-sprite-guide';

  interface Props {
    hand: HandSideSpriteBlueprint;
    sliceUrl: string | null;
  }

  let { hand, sliceUrl }: Props = $props();

  const mirrorTransform = $derived.by(() => {
    if (!hand.sprite.source.mirrorX) return undefined;
    const centerX = hand.sprite.xU + hand.sprite.widthU * 0.5;
    return `translate(${(centerX * 2).toFixed(3)} 0) scale(-1 1)`;
  });
</script>

<g
  class={[
    'lho-hand-sprite-layer',
    hand.hasActiveFinger ? 'lho-hand-active' : 'lho-hand-resting',
  ].join(' ')}
  transform={mirrorTransform}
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

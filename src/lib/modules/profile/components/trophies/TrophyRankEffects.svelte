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
   * Restrained Architectural Trophy Frame & Rank Plaque
   * Replaces ornate esports wings/motes/supernova rays with lightweight
   * geometric frames and crisp WebKitGTK-safe rank plaques.
   */
  import type { TierMeta } from '@/core/achievements/tier-system';
  import { resolveTrophyFrameSpec } from '../../logic/trophy-rank-frame-presenter';

  interface Props {
    meta: TierMeta;
    gradientId: string;
    isUnlocked: boolean;
    layer: 'background' | 'foreground';
  }

  let { meta, gradientId, isUnlocked, layer }: Props = $props();

  const spec = $derived(
    resolveTrophyFrameSpec(
      meta.name,
      isUnlocked,
      meta.isStarRank,
      meta.starCount,
      meta.overflowCount,
      meta.romanLevel,
    ),
  );
</script>

{#if !isUnlocked || meta.name === 'locked'}
  {#if layer === 'background'}
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      class="absolute inset-0 w-full h-full pointer-events-none opacity-45"
      aria-hidden="true"
    >
      <rect
        x="6"
        y="6"
        width="36"
        height="36"
        rx="8"
        stroke="currentColor"
        class="text-tt-separator"
        stroke-width="1"
        stroke-dasharray="3 3"
      />
    </svg>
  {/if}
{:else if layer === 'background'}
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="rank-fx-bg absolute inset-0 w-full h-full pointer-events-none"
    aria-hidden="true"
  >
    {#if spec.shape === 'brackets'}
      <g
        opacity="0.7"
        stroke={meta.accentColor}
        stroke-width={spec.strokeWidth}
        stroke-linecap="round"
      >
        <path d="M9 13 V9 A2 2 0 0 1 11 7 H15" />
        <path d="M39 13 V9 A2 2 0 0 0 37 7 H33" />
        <path d="M9 31 V35 A2 2 0 0 0 11 37 H15" />
        <path d="M39 31 V35 A2 2 0 0 1 37 37 H33" />
      </g>
    {:else if spec.shape === 'ring'}
      <circle
        cx="24"
        cy="22"
        r="18"
        stroke={meta.accentColor}
        stroke-width={spec.strokeWidth}
        stroke-dasharray={spec.dashed ? '4 2.5' : undefined}
        opacity="0.65"
      />
    {:else if spec.shape === 'octagon'}
      <polygon
        points="16,4 32,4 44,14 44,30 32,40 16,40 4,30 4,14"
        stroke={meta.accentColor}
        stroke-width={spec.strokeWidth}
        stroke-linejoin="round"
        opacity="0.65"
      />
    {:else if spec.shape === 'double_ring'}
      <circle
        cx="24"
        cy="22"
        r="19"
        stroke={meta.fillColor}
        stroke-width={spec.strokeWidth}
        opacity="0.65"
      />
      <circle
        cx="24"
        cy="22"
        r="16.5"
        stroke={meta.accentColor}
        stroke-width="0.9"
        opacity="0.55"
      />
    {:else if spec.shape === 'crest'}
      <polygon
        points="24,2.5 41,10 43,26 32,39 24,41.5 16,39 5,26 7,10"
        stroke={meta.accentColor}
        stroke-width={spec.strokeWidth}
        stroke-linejoin="round"
        opacity="0.78"
      />
      <polygon
        points="24,5.5 38,12 39.8,25.2 30.5,36 24,38.2 17.5,36 8.2,25.2 10,12"
        stroke={meta.fillColor}
        stroke-width="0.8"
        stroke-linejoin="round"
        opacity="0.5"
      />
    {/if}

    {#if spec.cornerTicks}
      <g
        stroke={meta.accentColor}
        stroke-width="1.2"
        stroke-linecap="round"
        opacity="0.75"
      >
        <line x1="24" y1="1.5" x2="24" y2="3.5" />
        <line x1="2" y1="22" x2="4.2" y2="22" />
        <line x1="43.8" y1="22" x2="46" y2="22" />
      </g>
    {/if}
  </svg>
{:else if layer === 'foreground' && spec.showPlaque}
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    class="rank-fx-fg absolute inset-0 w-full h-full pointer-events-none"
    aria-hidden="true"
  >
    <g id="{gradientId}-plaque">
      <rect
        x="11"
        y="36.5"
        width="26"
        height="9.5"
        rx="4.75"
        fill="var(--tt-surface)"
        stroke={meta.fillColor}
        stroke-width="1.1"
      />
      {#if spec.plaqueTextKind === 'stars'}
        {#each Array(Math.min(5, meta.starCount)) as _, idx (idx)}
          {@const count = Math.min(5, meta.starCount)}
          {@const step = count === 1 ? 0 : 4.6}
          {@const startX = 24 - ((count - 1) * step) / 2}
          <circle
            cx={startX + idx * step}
            cy="41.25"
            r="1.45"
            fill={meta.fillColor}
          />
        {/each}
      {:else if spec.plaqueTextKind === 'overflow'}
        <g transform="translate(24, 41.25) scale(0.01)">
          <text
            x="0"
            y="0"
            dy="0.35em"
            text-anchor="middle"
            font-size="620"
            font-weight="700"
            fill="var(--tt-text)"
            font-family="system-ui, sans-serif"
          >
            ★+{meta.overflowCount}
          </text>
        </g>
      {:else}
        <g transform="translate(24, 41.25) scale(0.01)">
          <text
            x="0"
            y="0"
            dy="0.35em"
            text-anchor="middle"
            font-size="660"
            font-weight="700"
            fill="var(--tt-text)"
            font-family="system-ui, sans-serif"
          >
            {meta.romanLevel}
          </text>
        </g>
      {/if}
    </g>
  </svg>
{/if}

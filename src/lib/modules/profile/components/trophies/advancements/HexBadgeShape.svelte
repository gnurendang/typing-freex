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
  import {
    getAdvancementRankMeta,
    type AdvancementRank,
  } from '@/core/achievements/advancement-rank';

  let {
    fillColor = 'currentColor',
    accentColor = '#ffffff',
    gradientId = 'hex-grad',
    isUnlocked = true,
    tier,
    rank: rankProp,
    class: className = '',
  }: {
    fillColor?: string;
    accentColor?: string;
    gradientId?: string;
    isUnlocked?: boolean;
    tier?: number;
    rank?: AdvancementRank;
    class?: string;
  } = $props();

  const resolvedTier = $derived(
    typeof tier === 'number'
      ? tier
      : parseInt(/-(\d+)$/.exec(gradientId)?.[1] ?? '1', 10),
  );
  const rank = $derived<AdvancementRank>(
    !isUnlocked
      ? 'locked'
      : (rankProp ?? getAdvancementRankMeta(resolvedTier).name ?? 'common'),
  );
  const isApex = $derived(isUnlocked && (rank === 'legendary' || rank === 'mythic'));
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="adv-hex-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-b" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.94" />
      <stop offset="32%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-d" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Outer Precision Hexagonal Plate -->
  <polygon
    points="24,2.8 42.8,13.6 42.8,34.4 24,45.2 5.2,34.4 5.2,13.6"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.5"
  />
  <!-- Inner Dark Contrast Hex Well -->
  <polygon
    points="24,6.4 39.4,15.2 39.4,32.8 24,41.6 8.6,32.8 8.6,15.2"
    fill="url(#{gradientId}-d)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1.1"
  />

  <!-- Rank-Scaled Mechanical & Heraldic Core Emblem -->
  <g class="shape-accent">
    {#if !isUnlocked || rank === 'locked' || rank === 'common'}
      <rect
        x="16.5"
        y="16.5"
        width="15"
        height="15"
        rx="3"
        fill={isUnlocked ? `url(#${gradientId}-b)` : '#64748b'}
        stroke="#ffffff"
        stroke-width="1.1"
      />
      <rect x="19" y="19" width="10" height="10" rx="1.8" fill="url(#{gradientId}-d)" />
      <path d="M21.2,22.2 L23.8,24 L21.2,25.8 M24.8,25.8 H27.2" stroke="#ffffff" stroke-width="1.5" />
    {:else if rank === 'uncommon' || rank === 'rare'}
      <polygon
        points="24,12.5 34,18.2 34,29.8 24,35.5 14,29.8 14,18.2"
        fill={fillColor}
        stroke="#ffffff"
        stroke-width="1.2"
      />
      <polygon points="24,16 30.2,24 24,32 17.8,24" fill="url(#{gradientId}-d)" stroke={accentColor} stroke-width="1.1" />
      <polyline points="20.5,24 23,26.8 27.8,21.5" stroke="#ffffff" stroke-width="1.9" />
    {:else}
      <!-- Epic / Legendary / Mythic Precision Star-Inlay Heraldic Crest -->
      <polygon
        points="24,10.5 27.8,19.5 37,24 27.8,28.5 24,37.5 20.2,28.5 11,24 20.2,19.5"
        fill="url(#{gradientId}-b)"
        stroke="#ffffff"
        stroke-width="1.1"
      />
      <polygon
        points="24,16.5 28.5,24 24,31.5 19.5,24"
        fill="url(#{gradientId}-d)"
        stroke={isApex ? '#fef08a' : accentColor}
        stroke-width="1"
      />
      <circle cx="24" cy="24" r="2.2" fill="#ffffff" />
    {/if}
  </g>
</svg>

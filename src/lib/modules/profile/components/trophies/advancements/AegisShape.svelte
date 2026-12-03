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
    gradientId = 'aegis-grad',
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

  const resolvedTier = $derived(typeof tier === 'number' ? tier : 1);
  const rank = $derived<AdvancementRank>(
    !isUnlocked ? 'locked' : (rankProp ?? getAdvancementRankMeta(resolvedTier).name ?? 'common'),
  );
  const isApex = $derived(isUnlocked && (rank === 'legendary' || rank === 'mythic'));
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="adv-shape-svg aegis-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-b" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="32%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-d" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Armored Hardcore Shield Outer Plate -->
  <path
    d="M24 4.5 L40 10.5 V23.5 C40 33.2 33 40.4 24 44 C15 40.4 8 33.2 8 23.5 V10.5 Z"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.5"
  />
  <!-- Recessed Armored Core -->
  <path
    d="M24 8.5 L36.2 13.2 V23.2 C36.2 30.8 30.8 36.6 24 39.8 C17.2 36.6 11.8 30.8 11.8 23.2 V13.2 Z"
    fill="url(#{gradientId}-d)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1.1"
  />

  <!-- Hardcore Chevron Emblem & Vertical Spine -->
  <g class="shape-accent">
    <line x1="24" y1="11.5" x2="24" y2="36.5" stroke={isUnlocked ? accentColor : '#64748b'} stroke-width="1.2" opacity="0.7" />
    <polygon
      points="24,14.5 31.5,21.5 24,28.5 16.5,21.5"
      fill={isUnlocked ? `url(#${gradientId}-b)` : '#64748b'}
      stroke="#ffffff"
      stroke-width="1"
    />
    <polyline points="18,30.5 24,34.5 30,30.5" stroke={isUnlocked ? '#fef08a' : '#94a3b8'} stroke-width="1.8" />
  </g>

  {#if isApex}
    <circle cx="24" cy="21.5" r="2" fill="#ffffff" />
  {/if}
</svg>

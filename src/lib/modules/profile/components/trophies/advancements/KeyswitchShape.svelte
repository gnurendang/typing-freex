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
    gradientId = 'keyswitch-grad',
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
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="adv-shape-svg keyswitch-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-b" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="35%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-d" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Mechanical Switch Housing -->
  <rect
    x="7.5"
    y="7.5"
    width="33"
    height="33"
    rx="6"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.4"
  />
  <!-- Recessed Switch Well -->
  <rect
    x="11.5"
    y="11.5"
    width="25"
    height="25"
    rx="3.5"
    fill="url(#{gradientId}-d)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1.1"
  />

  <!-- MX Cross-Stem Assembly -->
  <g class="shape-accent">
    <rect
      x="16"
      y="16"
      width="16"
      height="16"
      rx="2.6"
      fill={isUnlocked ? fillColor : '#475569'}
      stroke={isUnlocked ? accentColor : '#94a3b8'}
      stroke-width="1"
    />
    <path
      d="M24 18.2 V29.8 M18.2 24 H29.8"
      stroke="#ffffff"
      stroke-width="3"
    />
  </g>

  <!-- Corner Latch Clips -->
  <circle cx="11" cy="11" r="1.2" fill={isUnlocked ? '#fef08a' : '#94a3b8'} />
  <circle cx="37" cy="11" r="1.2" fill={isUnlocked ? '#fef08a' : '#94a3b8'} />
  <circle cx="11" cy="37" r="1.2" fill={isUnlocked ? '#fef08a' : '#94a3b8'} />
  <circle cx="37" cy="37" r="1.2" fill={isUnlocked ? '#fef08a' : '#94a3b8'} />
</svg>

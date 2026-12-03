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
    gradientId = 'stellar-grad',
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
  class="adv-shape-svg stellar-core-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-b" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96" />
      <stop offset="30%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-d" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Dual Orbital Rings -->
  <circle cx="24" cy="24" r="17.5" stroke={isUnlocked ? accentColor : '#64748b'} stroke-width="1.3" stroke-dasharray="5 3" opacity="0.8" />
  <circle cx="24" cy="24" r="12.5" fill="url(#{gradientId}-d)" stroke={isUnlocked ? '#ffffff' : '#94a3b8'} stroke-width="1.1" />

  <!-- Eight-Pointed Apex Compass Star -->
  <g class="shape-accent">
    <polygon
      points="24,4 27.6,18.2 44,24 27.6,29.8 24,44 20.4,29.8 4,24 20.4,18.2"
      fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
      stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
      stroke-width="1.2"
    />
    <polygon
      points="24,14 27.2,20.8 34,24 27.2,27.2 24,34 20.8,27.2 14,24 20.8,20.8"
      fill="url(#{gradientId}-d)"
      stroke={isUnlocked ? '#fef08a' : '#94a3b8'}
      stroke-width="1"
    />
    <circle cx="24" cy="24" r="3.2" fill={isUnlocked ? '#ffffff' : '#cbd5e1'} />
  </g>
</svg>

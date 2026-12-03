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
    gradientId = 'crosshair-grad',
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
  class="adv-shape-svg crosshair-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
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

  <!-- Octagonal Optic Frame -->
  <polygon
    points="16.5,6 31.5,6 42,16.5 42,31.5 31.5,42 16.5,42 6,31.5 6,16.5"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.3"
  />
  <polygon
    points="18.2,9.2 29.8,9.2 38.8,18.2 38.8,29.8 29.8,38.8 18.2,38.8 9.2,29.8 9.2,18.2"
    fill="url(#{gradientId}-d)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1"
  />

  <!-- Targeting Rings & Hairlines -->
  <circle cx="24" cy="24" r="9.5" stroke={isUnlocked ? accentColor : '#94a3b8'} stroke-width="1.4" />
  <g stroke={isUnlocked ? '#ffffff' : '#94a3b8'} stroke-width="1.7">
    <line x1="24" y1="10.5" x2="24" y2="17" />
    <line x1="24" y1="31" x2="24" y2="37.5" />
    <line x1="10.5" y1="24" x2="17" y2="24" />
    <line x1="31" y1="24" x2="37.5" y2="24" />
  </g>

  <!-- Lock-On Center Pip -->
  <g class="shape-accent">
    <circle cx="24" cy="24" r="3.4" fill={isUnlocked ? `url(#${gradientId}-b)` : '#64748b'} stroke="#ffffff" stroke-width="0.9" />
    <circle cx="24" cy="24" r="1.2" fill="#ffffff" />
  </g>
</svg>

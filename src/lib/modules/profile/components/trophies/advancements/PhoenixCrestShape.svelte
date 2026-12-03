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
    gradientId = 'phoenix-grad',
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
  class="adv-shape-svg phoenix-crest-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-b" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.94" />
      <stop offset="30%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-d" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Swept Rising Crest Wings -->
  <path
    d="M22 30 C13 28 7 21 5 11.5 C9.5 14 14 16.5 17 20 C12.5 14.5 10.5 9.5 11.5 5.5 C15.5 10 19 15 21.5 21 Z"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.1"
  />
  <path
    d="M26 30 C35 28 41 21 43 11.5 C38.5 14 34 16.5 31 20 C35.5 14.5 37.5 9.5 36.5 5.5 C32.5 10 29 15 26.5 21 Z"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.1"
  />

  <!-- Central Rising Emblem Shield -->
  <polygon
    points="24,8.5 30,22.5 24,41.5 18,22.5"
    fill="url(#{gradientId}-d)"
    stroke={isUnlocked ? accentColor : '#94a3b8'}
    stroke-width="1.4"
  />
  <g class="shape-accent">
    <path
      d="M24 13.5 C27 18.5 27.2 24 24 31 C20.8 24 21 18.5 24 13.5 Z"
      fill={isUnlocked ? '#fef08a' : '#94a3b8'}
    />
    <polyline points="17.5,35.5 24,40 30.5,35.5" stroke={isUnlocked ? accentColor : '#64748b'} stroke-width="1.8" />
  </g>
</svg>

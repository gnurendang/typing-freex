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
    gradientId = 'codex-grad',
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
  class="adv-shape-svg codex-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-b" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.94" />
      <stop offset="35%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-d" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Open Book Cover -->
  <path
    d="M6.5 11.5 C12.5 9.2 19 10 24 13.5 C29 10 35.5 9.2 41.5 11.5 V37.5 C35.5 35.2 29 36 24 39.2 C19 36 12.5 35.2 6.5 37.5 Z"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.4"
  />
  <!-- Inner Pages -->
  <path
    d="M9.8 14 C14.5 12.6 19.6 13.4 24 16.2 C28.4 13.4 33.5 12.6 38.2 14 V34.2 C33.5 32.8 28.4 33.6 24 36.2 C19.6 33.6 14.5 32.8 9.8 34.2 Z"
    fill="url(#{gradientId}-d)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1"
  />
  <!-- Spine & Script Lines -->
  <line x1="24" y1="15.5" x2="24" y2="36.2" stroke={isUnlocked ? accentColor : '#64748b'} stroke-width="1.3" />
  <g stroke={isUnlocked ? '#ffffff' : '#94a3b8'} stroke-width="1.4" opacity="0.9">
    <line x1="13" y1="19" x2="20.5" y2="20.2" />
    <line x1="13" y1="24" x2="20.5" y2="25.2" />
    <line x1="13" y1="29" x2="18.8" y2="29.8" />
    <line x1="27.5" y1="20.2" x2="35" y2="19" />
    <line x1="27.5" y1="25.2" x2="35" y2="24" />
    <line x1="29.2" y1="29.8" x2="35" y2="29" />
  </g>
  <!-- Bookmark Seal -->
  <polygon
    points="22,6.5 26,6.5 26,14.5 24,12.5 22,14.5"
    fill={isUnlocked ? '#fef08a' : '#94a3b8'}
    class="shape-accent"
  />
</svg>

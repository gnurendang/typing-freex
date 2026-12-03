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
    gradientId = 'chronometer-grad',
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
  const isHighRank = $derived(
    isUnlocked && (rank === 'epic' || rank === 'legendary' || rank === 'mythic'),
  );
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="adv-shape-svg chronometer-svg rank-{rank} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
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

  <!-- Crown Pusher & Side Trigger -->
  <rect x="20.5" y="4" width="7" height="3.2" rx="1.2" fill={isUnlocked ? accentColor : '#64748b'} />
  <line x1="24" y1="7.2" x2="24" y2="10.2" stroke={isUnlocked ? '#ffffff' : '#94a3b8'} stroke-width="2" />
  <line x1="34.5" y1="12.5" x2="37.5" y2="9.5" stroke={isUnlocked ? accentColor : '#64748b'} stroke-width="2.2" />

  <!-- Outer Chronometer Bezel -->
  <circle
    cx="24"
    cy="26"
    r="16.5"
    fill={isUnlocked ? `url(#${gradientId}-b)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.4"
  />
  <circle
    cx="24"
    cy="26"
    r="13.2"
    fill="url(#{gradientId}-d)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1.1"
  />

  <!-- Tachymeter Dial Ticks -->
  <g stroke={isUnlocked ? accentColor : '#94a3b8'} stroke-width="1.3">
    <line x1="24" y1="14.8" x2="24" y2="17" />
    <line x1="24" y1="35" x2="24" y2="37.2" />
    <line x1="12.8" y1="26" x2="15" y2="26" />
    <line x1="33" y1="26" x2="35.2" y2="26" />
  </g>

  <!-- Precision Sweep Hands -->
  <g class="shape-accent">
    <line x1="24" y1="26" x2="24" y2="18.2" stroke="#ffffff" stroke-width="2" />
    <line x1="24" y1="26" x2="30.2" y2="22.8" stroke={isUnlocked ? '#fef08a' : '#cbd5e1'} stroke-width="1.7" />
    <circle cx="24" cy="26" r="2" fill={isUnlocked ? accentColor : '#94a3b8'} stroke="#ffffff" stroke-width="0.8" />
  </g>

  {#if isHighRank}
    <path d="M16.5 32.5 A10 10 0 0 0 31.5 32.5" stroke="#fef08a" stroke-width="1.2" opacity="0.85" />
  {/if}
</svg>

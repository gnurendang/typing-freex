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
  import { getTierMeta } from '@/core/achievements/tier-system';

  let {
    fillColor = 'currentColor',
    accentColor = '#ffffff',
    gradientId = 'metronome-grad',
    isUnlocked = true,
    tier = 0,
    class: className = '',
  }: {
    fillColor?: string;
    accentColor?: string;
    gradientId?: string;
    isUnlocked?: boolean;
    tier?: number;
    class?: string;
  } = $props();

  const meta = $derived(getTierMeta(tier));
  const isHighTier = $derived(isUnlocked && tier >= 16);
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="trophy-shape-svg metronome-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-body" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
      <stop offset="32%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-dark" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Pyramid Chassis -->
  <path
    d="M21 6 H27 L37.5 39.5 C38 41.2 36.7 43 34.8 43 H13.2 C11.3 43 10 41.2 10.5 39.5 Z"
    fill={isUnlocked ? `url(#${gradientId}-body)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.4"
  />

  <!-- Recessed Scale Face -->
  <polygon
    points="21.8,10.5 26.2,10.5 32.2,34.5 15.8,34.5"
    fill="url(#{gradientId}-dark)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1"
  />

  <!-- Tempo Tick Marks -->
  <g stroke={isUnlocked ? accentColor : '#94a3b8'} stroke-width="1" opacity="0.75">
    <line x1="21.5" y1="15.5" x2="26.5" y2="15.5" />
    <line x1="20.5" y1="20.5" x2="27.5" y2="20.5" />
    <line x1="19.5" y1="25.5" x2="28.5" y2="25.5" />
    <line x1="18.5" y1="30.5" x2="29.5" y2="30.5" />
  </g>

  <!-- Pendulum Arm & Counterweight -->
  <g class="shape-accent">
    <line
      x1="24"
      y1="34"
      x2="33.5"
      y2="13.5"
      stroke={isUnlocked ? '#ffffff' : '#cbd5e1'}
      stroke-width="2.1"
    />
    <polygon
      points="29.8,16.5 34.2,18.5 31.8,23.2 27.4,21.2"
      fill={isUnlocked ? '#fef08a' : '#94a3b8'}
      stroke="#020617"
      stroke-width="0.9"
    />
    <circle cx="24" cy="34.2" r="2.2" fill={isUnlocked ? accentColor : '#94a3b8'} stroke="#ffffff" stroke-width="0.8" />
  </g>

  <!-- Base Plate -->
  <rect
    x="10.5"
    y="37.5"
    width="27"
    height="4.5"
    rx="1.5"
    fill="url(#{gradientId}-dark)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1"
  />

  {#if isHighTier}
    <path d="M13 18 Q9.5 23 12 28" stroke={accentColor} stroke-width="1.2" opacity="0.8" />
    <path d="M35 18 Q38.5 23 36 28" stroke={accentColor} stroke-width="1.2" opacity="0.8" />
  {/if}
</svg>

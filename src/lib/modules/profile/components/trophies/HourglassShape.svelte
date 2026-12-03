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
    gradientId = 'hourglass-grad',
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
  const isApexTier = $derived(isUnlocked && tier >= 31);
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="trophy-shape-svg hourglass-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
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
    <linearGradient id="{gradientId}-glass" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Outer Frame Pillars -->
  <line
    x1="13"
    y1="9"
    x2="13"
    y2="39"
    stroke={isUnlocked ? fillColor : '#475569'}
    stroke-width="2"
  />
  <line
    x1="35"
    y1="9"
    x2="35"
    y2="39"
    stroke={isUnlocked ? fillColor : '#475569'}
    stroke-width="2"
  />

  <!-- Top & Bottom Caps -->
  <rect
    x="9.5"
    y="5.5"
    width="29"
    height="4"
    rx="2"
    fill={isUnlocked ? `url(#${gradientId}-body)` : '#64748b'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1"
  />
  <rect
    x="9.5"
    y="38.5"
    width="29"
    height="4"
    rx="2"
    fill={isUnlocked ? `url(#${gradientId}-body)` : '#64748b'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1"
  />

  <!-- Hourglass Bulbs -->
  <path
    d="M15 9.5 H33 C33 17.5 27.5 21.8 25.4 24 C27.5 26.2 33 30.5 33 38.5 H15 C15 30.5 20.5 26.2 22.6 24 C20.5 21.8 15 17.5 15 9.5 Z"
    fill="url(#{gradientId}-glass)"
    stroke={isUnlocked ? accentColor : '#94a3b8'}
    stroke-width="1.4"
  />

  <!-- Sand Chambers & Stream -->
  <g class="shape-accent">
    <path
      d="M18 13.5 H30 C29.3 17.8 26.2 20.2 24 21.6 C21.8 20.2 18.7 17.8 18 13.5 Z"
      fill={isUnlocked ? accentColor : '#64748b'}
      opacity="0.88"
    />
    <line
      x1="24"
      y1="21.5"
      x2="24"
      y2="32.5"
      stroke={isUnlocked ? '#fef08a' : '#94a3b8'}
      stroke-width="1.3"
      stroke-dasharray="2 1.6"
    />
    <path
      d="M18.2 36.2 C19.5 32.5 22 30.8 24 30.8 C26 30.8 28.5 32.5 29.8 36.2 Z"
      fill={isUnlocked ? `url(#${gradientId}-body)` : '#64748b'}
    />
  </g>

  {#if isHighTier}
    <polygon points="8,24 10.5,21.5 13,24 10.5,26.5" fill={accentColor} stroke="#ffffff" stroke-width="0.6" />
    <polygon points="35,24 37.5,21.5 40,24 37.5,26.5" fill={accentColor} stroke="#ffffff" stroke-width="0.6" />
  {/if}
  {#if isApexTier}
    <polygon points="24,1.5 26,4.5 24,7 22,4.5" fill="#fef08a" stroke="#ffffff" stroke-width="0.5" />
  {/if}
</svg>

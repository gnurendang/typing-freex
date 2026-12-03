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
    gradientId = 'globe-grad',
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
  const isHighTier = $derived(isUnlocked && tier >= 12);
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="trophy-shape-svg globe-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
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
    <linearGradient id="{gradientId}-core" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Meridian Stand & Cradle -->
  <path
    d="M16 40.5 H32 M24 36.5 V40.5 M13 11.5 A15.5 15.5 0 0 1 35 33.5"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="2"
  />
  <rect
    x="14"
    y="40.5"
    width="20"
    height="3.2"
    rx="1.6"
    fill={isUnlocked ? `url(#${gradientId}-body)` : '#475569'}
  />

  <!-- Globe Sphere -->
  <circle
    cx="24"
    cy="22"
    r="13.5"
    fill="url(#{gradientId}-core)"
    stroke={isUnlocked ? `url(#${gradientId}-body)` : '#64748b'}
    stroke-width="2.2"
  />

  <!-- Lat/Long Wireframe -->
  <g stroke={isUnlocked ? accentColor : '#94a3b8'} stroke-width="1.2" opacity="0.9">
    <ellipse cx="24" cy="22" rx="6.2" ry="13.2" />
    <line x1="10.8" y1="22" x2="37.2" y2="22" />
    <path d="M12.5 16 Q24 18.8 35.5 16" />
    <path d="M12.5 28 Q24 25.2 35.5 28" />
  </g>

  <!-- Node Pins -->
  <g class="shape-accent">
    <circle cx="24" cy="22" r="2.2" fill={isUnlocked ? '#ffffff' : '#94a3b8'} stroke={isUnlocked ? fillColor : '#475569'} stroke-width="0.9" />
    {#if isHighTier}
      <circle cx="18.2" cy="17.2" r="1.4" fill="#fef08a" />
      <circle cx="29.8" cy="26.5" r="1.4" fill="#fef08a" />
    {/if}
  </g>
</svg>

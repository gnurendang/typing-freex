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
    gradientId = 'reticle-grad',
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
  class="trophy-shape-svg reticle-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-ring" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="35%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-core" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Outer Precision Bezel -->
  <circle
    cx="24"
    cy="24"
    r="17"
    fill="url(#{gradientId}-core)"
    stroke={isUnlocked ? `url(#${gradientId}-ring)` : '#64748b'}
    stroke-width="2.4"
  />
  <circle
    cx="24"
    cy="24"
    r="12"
    stroke={isUnlocked ? accentColor : '#94a3b8'}
    stroke-width="1.2"
    stroke-dasharray="4 3"
    opacity="0.85"
  />
  <circle
    cx="24"
    cy="24"
    r="6.2"
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.2"
  />

  <!-- Cardinal Calibration Hairlines -->
  <g stroke={isUnlocked ? accentColor : '#94a3b8'} stroke-width="2">
    <line x1="24" y1="3" x2="24" y2="12" />
    <line x1="24" y1="36" x2="24" y2="45" />
    <line x1="3" y1="24" x2="12" y2="24" />
    <line x1="36" y1="24" x2="45" y2="24" />
  </g>

  <!-- Bullseye Core -->
  <g class="shape-accent">
    <polygon
      points="24,19.5 28.5,24 24,28.5 19.5,24"
      fill={isUnlocked ? `url(#${gradientId}-ring)` : '#64748b'}
      stroke="#ffffff"
      stroke-width="0.8"
    />
    <circle cx="24" cy="24" r="1.7" fill={isUnlocked ? '#ffffff' : '#cbd5e1'} />
  </g>

  {#if isHighTier}
    <g stroke="#ffffff" stroke-width="1.1" opacity="0.85">
      <path d="M11 11 L14.5 14.5" />
      <path d="M37 11 L33.5 14.5" />
      <path d="M11 37 L14.5 33.5" />
      <path d="M37 37 L33.5 33.5" />
    </g>
  {/if}
</svg>

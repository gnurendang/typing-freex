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
    gradientId = 'wing-grad',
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
  const isApex = $derived(isUnlocked && tier >= 21);
</script>

<svg
  viewBox="0 0 48 48"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class="trophy-shape-svg wing-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-body" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.94" />
      <stop offset="30%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-core" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Swept Twin Aerodynamic Pinions -->
  <path
    d="M21 25 L5 11.5 L8.5 18.5 L4 18 L11 24.5 L6.5 25.5 L15.5 31 L21 30 Z"
    fill={isUnlocked ? `url(#${gradientId}-body)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.1"
  />
  <path
    d="M27 25 L43 11.5 L39.5 18.5 L44 18 L37 24.5 L41.5 25.5 L32.5 31 L27 30 Z"
    fill={isUnlocked ? `url(#${gradientId}-body)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.1"
  />

  <!-- Center Velocity Core -->
  <polygon
    points="24,8 30.5,22 24,38.5 17.5,22"
    fill="url(#{gradientId}-core)"
    stroke={isUnlocked ? accentColor : '#94a3b8'}
    stroke-width="1.5"
  />
  <g class="shape-accent">
    <polygon
      points="24,13 27.5,22 24,32.5 20.5,22"
      fill={isUnlocked ? `url(#${gradientId}-body)` : '#64748b'}
    />
    <line x1="24" y1="15.5" x2="24" y2="29" stroke="#ffffff" stroke-width="1.2" opacity="0.85" />
  </g>

  {#if isApex}
    <polygon points="24,3 26,6.8 24,9.2 22,6.8" fill="#fef08a" stroke="#ffffff" stroke-width="0.5" />
  {/if}
</svg>

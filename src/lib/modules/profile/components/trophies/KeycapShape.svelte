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
    gradientId = 'keycap-grad',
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
  class="trophy-shape-svg keycap-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-shell" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
      <stop offset="30%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-top" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#1e293b" />
      <stop offset="100%" stop-color="#0f172a" />
    </linearGradient>
  </defs>

  <!-- Sculpted Mechanical Keycap Base Skirt -->
  <path
    d="M10.5 11.5 C11 8.8 13.2 7 16 7 H32 C34.8 7 37 8.8 37.5 11.5 L41 34.5 C41.4 37.8 38.9 41 35.5 41 H12.5 C9.1 41 6.6 37.8 7 34.5 Z"
    fill={isUnlocked ? `url(#${gradientId}-shell)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.5"
  />

  <!-- Dish Top Surface -->
  <rect
    x="12.5"
    y="10.5"
    width="23"
    height="22.5"
    rx="4.5"
    fill="url(#{gradientId}-top)"
    stroke={isUnlocked ? accentColor : '#64748b'}
    stroke-width="1.3"
  />

  <!-- Crisp Center Legend (Return/Precision Arrow + Homing Bar) -->
  <g class="shape-accent">
    <path
      d="M28.5 16.5 V21.5 H19.5 M22.5 18.5 L19.5 21.5 L22.5 24.5"
      stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
      stroke-width="2"
    />
    <line
      x1="20"
      y1="28.5"
      x2="28"
      y2="28.5"
      stroke={isUnlocked ? accentColor : '#64748b'}
      stroke-width="2"
    />
  </g>

  <!-- Bottom Edge Chamfer Highlight -->
  <line
    x1="12"
    y1="37.2"
    x2="36"
    y2="37.2"
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1"
    opacity="0.55"
  />

  {#if isApex}
    <circle cx="15.5" cy="13.8" r="1.2" fill="#fef08a" />
    <circle cx="32.5" cy="13.8" r="1.2" fill="#fef08a" />
  {/if}
</svg>

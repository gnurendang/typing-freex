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
    gradientId = 'obelisk-grad',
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
  class="trophy-shape-svg obelisk-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-left" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.95" />
      <stop offset="35%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-right" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color={fillColor} />
      <stop offset="100%" stop-color="#0f172a" />
    </linearGradient>
  </defs>

  <!-- Stepped Monument Base -->
  <rect x="10.5" y="39.5" width="27" height="3.8" rx="1.2" fill={isUnlocked ? fillColor : '#475569'} />
  <rect x="14" y="36" width="20" height="3.8" rx="1" fill={isUnlocked ? accentColor : '#64748b'} />

  <!-- Dual-Faceted Monolith Pillar -->
  <polygon
    points="24,5 17.5,13 15.5,36 24,36"
    fill={isUnlocked ? `url(#${gradientId}-left)` : '#64748b'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.1"
  />
  <polygon
    points="24,5 30.5,13 32.5,36 24,36"
    fill={isUnlocked ? `url(#${gradientId}-right)` : '#475569'}
    stroke={isUnlocked ? accentColor : '#94a3b8'}
    stroke-width="1.1"
  />

  <!-- Center Spine & Carved Precision Chevrons -->
  <g class="shape-accent">
    <line x1="24" y1="6.5" x2="24" y2="35" stroke="#ffffff" stroke-width="1.2" opacity="0.85" />
    <polyline points="20.5,19.5 24,16.5 27.5,19.5" stroke={isUnlocked ? '#fef08a' : '#cbd5e1'} stroke-width="1.5" />
    <polyline points="20,25.5 24,22.5 28,25.5" stroke={isUnlocked ? '#ffffff' : '#cbd5e1'} stroke-width="1.5" />
    <polyline points="19.5,31.5 24,28.5 28.5,31.5" stroke={isUnlocked ? accentColor : '#cbd5e1'} stroke-width="1.5" />
  </g>

  {#if isHighTier}
    <polygon points="10.5,24 13,21.5 13,26.5" fill={accentColor} />
    <polygon points="37.5,24 35,21.5 35,26.5" fill={accentColor} />
  {/if}
</svg>

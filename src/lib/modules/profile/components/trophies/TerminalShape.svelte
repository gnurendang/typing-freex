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
    gradientId = 'terminal-grad',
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
  class="trophy-shape-svg terminal-svg rank-{meta.name} {isUnlocked ? 'is-unlocked' : 'is-locked'} {className}"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <defs>
    <linearGradient id="{gradientId}-frame" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92" />
      <stop offset="30%" stop-color={accentColor} />
      <stop offset="100%" stop-color={fillColor} />
    </linearGradient>
    <linearGradient id="{gradientId}-screen" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
  </defs>

  <!-- Outer Monitor Frame -->
  <rect
    x="5.5"
    y="7.5"
    width="37"
    height="28.5"
    rx="4.2"
    fill={isUnlocked ? `url(#${gradientId}-frame)` : '#475569'}
    stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
    stroke-width="1.4"
  />
  <!-- Inner Terminal Viewport -->
  <rect
    x="8.2"
    y="10.2"
    width="31.6"
    height="23"
    rx="2.4"
    fill="url(#{gradientId}-screen)"
  />

  <!-- Top Bar Dots -->
  <circle cx="11.5" cy="13" r="1" fill={isUnlocked ? accentColor : '#64748b'} />
  <circle cx="14.8" cy="13" r="1" fill={isUnlocked ? '#ffffff' : '#64748b'} opacity="0.7" />
  <line x1="8.5" y1="15.5" x2="39.5" y2="15.5" stroke={isUnlocked ? accentColor : '#475569'} stroke-width="0.8" opacity="0.55" />

  <!-- Prompt Chevron & Block Cursor -->
  <g class="shape-accent">
    <polyline
      points="13.5,20.5 19,24.5 13.5,28.5"
      stroke={isUnlocked ? '#ffffff' : '#94a3b8'}
      stroke-width="2.2"
    />
    <rect
      x="22.5"
      y="26.2"
      width="8.5"
      height="2.6"
      rx="1"
      fill={isUnlocked ? accentColor : '#94a3b8'}
    />
    {#if isHighTier}
      <line x1="22.5" y1="21.5" x2="34" y2="21.5" stroke="#fef08a" stroke-width="1.5" opacity="0.85" />
    {/if}
  </g>

  <!-- Pedestal Stand -->
  <path d="M20.5 36 V40.5 H27.5 V36" fill={isUnlocked ? fillColor : '#475569'} />
  <rect
    x="14.5"
    y="40"
    width="19"
    height="3"
    rx="1.5"
    fill={isUnlocked ? `url(#${gradientId}-frame)` : '#64748b'}
  />
</svg>

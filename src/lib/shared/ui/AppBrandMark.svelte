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
  /**
   * Canonical Typing FreeX Brand Mark (Single Source of Truth across UI).
   * - Zero gradient/filter IDs (safe for multiple instances in DOM)
   * - Zero hardcoded hex colors (100% WCAG 2.2 AA semantic `--tt-*` tokens)
   * - Matches the official macOS 2026 Liquid Glass app icon silhouette:
   *   squircle frame -> sculpted keycap dish -> interlocking X velocity strokes -> caret bar
   */
  interface Props {
    class?: string;
    variant?: 'chrome' | 'emblem';
  }

  let { class: className = 'w-[18px] h-[18px]', variant = 'chrome' }: Props = $props();
</script>

<svg
  viewBox="0 0 32 32"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class={['shrink-0 pointer-events-none', className].filter(Boolean).join(' ')}
  aria-hidden="true"
>
  <!-- Squircle Optical Chassis -->
  <rect
    x="2"
    y="2"
    width="28"
    height="28"
    rx="7.5"
    fill={variant === 'emblem' ? 'var(--tt-surface-2)' : 'var(--tt-surface-2)'}
    stroke="var(--tt-separator)"
    stroke-width="1.4"
  />
  <!-- Sculpted Keycap Dish -->
  <rect
    x="5.75"
    y="5"
    width="20.5"
    height="18.75"
    rx="4.75"
    fill="var(--tt-surface)"
    stroke="var(--tt-separator)"
    stroke-width="1.05"
  />
  <!-- Interlocking X Velocity Strokes -->
  <path
    d="M10.5 18.75 L21.5 9.75"
    stroke="var(--tt-primary)"
    stroke-width="3"
    stroke-linecap="round"
  />
  <path
    d="M14.2 13 L17.8 15.8"
    stroke="var(--tt-surface)"
    stroke-width="4.2"
    stroke-linecap="round"
  />
  <path
    d="M10.5 9.75 L21.5 18.75"
    stroke="var(--tt-text)"
    stroke-width="2.9"
    stroke-linecap="round"
  />
  <!-- Lower Keycap Typing Caret Bar -->
  <rect
    x="11.5"
    y="25.5"
    width="9"
    height="1.9"
    rx="0.95"
    fill="var(--tt-primary)"
  />
</svg>

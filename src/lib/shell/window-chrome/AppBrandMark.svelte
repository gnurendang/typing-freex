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
  interface Props {
    class?: string;
  }

  let { class: className = 'w-[18px] h-[18px]' }: Props = $props();
</script>

<svg
  viewBox="0 0 20 20"
  fill="none"
  xmlns="http://www.w3.org/2000/svg"
  class={['shrink-0 pointer-events-none', className].filter(Boolean).join(' ')}
  aria-hidden="true"
>
  <!-- Sculpted Mechanical Keycap Base -->
  <rect
    x="2"
    y="2.5"
    width="16"
    height="15"
    rx="4"
    fill="var(--tt-surface-2)"
    stroke="var(--tt-separator)"
    stroke-width="1.2"
  />
  <!-- Top Keycap Dish -->
  <rect
    x="3.75"
    y="3.75"
    width="12.5"
    height="10.5"
    rx="2.6"
    fill="var(--tt-surface)"
    stroke="var(--tt-separator)"
    stroke-width="0.9"
  />
  <!-- Precision Geometric X-Stroke Accent -->
  <path
    d="M7.25 6.5 L12.75 11.5"
    stroke="var(--tt-primary)"
    stroke-width="1.8"
    stroke-linecap="round"
  />
  <path
    d="M12.75 6.5 L7.25 11.5"
    stroke="var(--tt-text)"
    stroke-width="1.6"
    stroke-linecap="round"
  />
</svg>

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
  import type { CertificateTier } from '@/core/learning';

  /**
   * Pure SVG Official Embossed Ribbon Seal for Learning Mode Certificates.
   * Zero blur filters, zero heavy gradients — 3 distinct geometric silhouettes
   * ensuring non-color WCAG 1.4.1 tier differentiation (Silver / Gold / Distinction).
   */
  interface Props {
    tier: CertificateTier;
    class?: string;
    ariaLabel?: string;
  }

  let { tier, class: className = 'w-14 h-16', ariaLabel }: Props = $props();
</script>

<svg
  viewBox="0 0 80 92"
  fill="none"
  class={['shrink-0 select-none', className].join(' ')}
  role={ariaLabel ? 'img' : undefined}
  aria-label={ariaLabel}
  aria-hidden={ariaLabel ? undefined : 'true'}
>
  {#if tier === 'distinction'}
    <!-- Tier III · Distinction: Dual Swallowtail Honor Ribbons + Laurel Rosette + 3 Stars -->
    <path
      d="M27 52 L17 87 L29 81 L37 88 L41 56 Z"
      fill="var(--cert-ribbon)"
      stroke="var(--cert-rule)"
      stroke-width="1.2"
    />
    <path
      d="M53 52 L63 87 L51 81 L43 88 L39 56 Z"
      fill="var(--cert-ribbon)"
      stroke="var(--cert-rule)"
      stroke-width="1.2"
    />
    <!-- Outer Scalloped Gold-Trimmed Medallion -->
    <path
      d="M40 5 L45 10 L52 8 L55 14 L62 15 L63 22 L69 25 L68 32 L72 37 L68 42 L69 49 L63 52 L62 59 L55 60 L52 66 L45 64 L40 69 L35 64 L28 66 L25 60 L18 59 L17 52 L11 49 L12 42 L8 37 L12 32 L11 25 L17 22 L18 15 L25 14 L28 8 L35 10 Z"
      fill="var(--cert-seal-bg)"
      stroke="var(--cert-rule)"
      stroke-width="1.8"
      stroke-linejoin="round"
    />
    <!-- Inner Laurel Frame Ring -->
    <circle cx="40" cy="37" r="22" stroke="var(--cert-seal-fg)" stroke-width="1.2" opacity="0.85" />
    <circle cx="40" cy="37" r="18.5" stroke="var(--cert-seal-fg)" stroke-width="0.75" stroke-dasharray="2.5 2" opacity="0.65" />
    <!-- Subtle Geometric Laurel Arcs -->
    <path
      d="M24 44 C21 38 22 30 27 25"
      stroke="var(--cert-seal-fg)"
      stroke-width="1.4"
      stroke-linecap="round"
      opacity="0.75"
    />
    <path
      d="M56 44 C59 38 58 30 53 25"
      stroke="var(--cert-seal-fg)"
      stroke-width="1.4"
      stroke-linecap="round"
      opacity="0.75"
    />
    <!-- 3 Prestige Stars (Center Crowned Higher) -->
    <path
      d="M40 22 L42.1 26.6 L47.1 27.1 L43.3 30.4 L44.4 35.3 L40 32.7 L35.6 35.3 L36.7 30.4 L32.9 27.1 L37.9 26.6 Z"
      fill="var(--cert-seal-fg)"
    />
    <path
      d="M29.5 34 L30.9 37 L34.2 37.3 L31.7 39.5 L32.4 42.7 L29.5 41 L26.6 42.7 L27.3 39.5 L24.8 37.3 L28.1 37 Z"
      fill="var(--cert-seal-fg)"
    />
    <path
      d="M50.5 34 L51.9 37 L55.2 37.3 L52.7 39.5 L53.4 42.7 L50.5 41 L47.6 42.7 L48.3 39.5 L45.8 37.3 L49.1 37 Z"
      fill="var(--cert-seal-fg)"
    />
    <!-- Roman Rank III -->
    <text
      x="40"
      y="51.5"
      text-anchor="middle"
      fill="var(--cert-seal-fg)"
      font-size="8.5"
      font-weight="700"
      font-family="ui-monospace, SFMono-Regular, Menlo, monospace"
      letter-spacing="1"
    >
      III
    </text>
  {:else if tier === 'gold'}
    <!-- Tier II · Gold: Twin Honor Ribbons + Scalloped Medallion + 2 Stars -->
    <path
      d="M29 53 L21 85 L31 80 L38 86 L40 57 Z"
      fill="var(--cert-ribbon)"
      opacity="0.9"
    />
    <path
      d="M51 53 L59 85 L49 80 L42 86 L40 57 Z"
      fill="var(--cert-ribbon)"
      opacity="0.9"
    />
    <path
      d="M40 8 L45.5 12.5 L52.5 11.5 L56 17.5 L62.5 19.5 L63.5 26.5 L68.5 31.5 L66.5 38 L68.5 44.5 L63.5 49.5 L62.5 56.5 L56 58.5 L52.5 64.5 L45.5 63.5 L40 68 L34.5 63.5 L27.5 64.5 L24 58.5 L17.5 56.5 L16.5 49.5 L11.5 44.5 L13.5 38 L11.5 31.5 L16.5 26.5 L17.5 19.5 L24 17.5 L27.5 11.5 L34.5 12.5 Z"
      fill="var(--cert-seal-bg)"
      stroke="var(--cert-frame)"
      stroke-width="1.8"
      stroke-linejoin="round"
    />
    <circle cx="40" cy="38" r="20.5" stroke="var(--cert-frame)" stroke-width="1.2" />
    <!-- 2 Honor Stars -->
    <path
      d="M32 28.5 L33.8 32.4 L38 32.8 L34.8 35.6 L35.7 39.8 L32 37.6 L28.3 39.8 L29.2 35.6 L26 32.8 L30.2 32.4 Z"
      fill="var(--cert-seal-fg)"
    />
    <path
      d="M48 28.5 L49.8 32.4 L54 32.8 L50.8 35.6 L51.7 39.8 L48 37.6 L44.3 39.8 L45.2 35.6 L42 32.8 L46.2 32.4 Z"
      fill="var(--cert-seal-fg)"
    />
    <!-- Roman Rank II -->
    <text
      x="40"
      y="51.5"
      text-anchor="middle"
      fill="var(--cert-seal-fg)"
      font-size="8.5"
      font-weight="700"
      font-family="ui-monospace, SFMono-Regular, Menlo, monospace"
      letter-spacing="1"
    >
      II
    </text>
  {:else}
    <!-- Tier I · Silver: Classic Circular Notary Seal + Short Ribbon + 1 Star -->
    <path
      d="M32 56 L29 83 L40 77 L51 83 L48 56 Z"
      fill="var(--cert-ribbon)"
      opacity="0.88"
    />
    <circle
      cx="40"
      cy="38"
      r="25"
      fill="var(--cert-seal-bg)"
      stroke="var(--cert-frame)"
      stroke-width="2"
    />
    <circle
      cx="40"
      cy="38"
      r="20.5"
      stroke="var(--cert-frame)"
      stroke-width="1"
      stroke-dasharray="3 2"
    />
    <!-- 1 Classic Completion Star -->
    <path
      d="M40 25.5 L42.2 30.3 L47.5 30.8 L43.5 34.3 L44.7 39.5 L40 36.8 L35.3 39.5 L36.5 34.3 L32.5 30.8 L37.8 30.3 Z"
      fill="var(--cert-seal-fg)"
    />
    <!-- Roman Rank I -->
    <text
      x="40"
      y="51.5"
      text-anchor="middle"
      fill="var(--cert-seal-fg)"
      font-size="8.5"
      font-weight="700"
      font-family="ui-monospace, SFMono-Regular, Menlo, monospace"
      letter-spacing="1"
    >
      I
    </text>
  {/if}
</svg>

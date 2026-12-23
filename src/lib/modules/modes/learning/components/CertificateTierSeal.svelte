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
  import { buildSealSpec } from '../logic/certificate/certificate-seal-geometry.js';

  /**
   * Pure SVG Engraved Archival Seal for Learning Mode Certificates.
   * Consumes deterministic geometry from `certificate-seal-geometry.ts`.
   * Zero blur filters, zero heavy gradients, 100% `--cert-*` semantic tokens.
   *
   * LOD:
   * - `sheet`: full engraved detail + crisp serif Roman numeral (`I` / `II` / `III`).
   * - `compact`: clean geometric silhouette + bold stars (omits tiny illegible text).
   */
  interface Props {
    tier: CertificateTier;
    size?: 'sheet' | 'compact';
    class?: string;
    ariaLabel?: string;
  }

  let {
    tier,
    size = 'sheet',
    class: className = 'w-14 h-16',
    ariaLabel,
  }: Props = $props();

  const spec = $derived(buildSealSpec(tier));
  const isSheet = $derived(size === 'sheet');
</script>

<svg
  viewBox={spec.viewBox}
  fill="none"
  class={['shrink-0 select-none', className].join(' ')}
  role={ariaLabel ? 'img' : undefined}
  aria-label={ariaLabel}
  aria-hidden={ariaLabel ? undefined : 'true'}
>
  <!-- Ribbon Tails -->
  {#each spec.ribbonPaths as ribbonPath (ribbonPath)}
    <path
      d={ribbonPath}
      fill="var(--cert-ribbon)"
      stroke={isSheet ? 'var(--cert-rule)' : undefined}
      stroke-width={isSheet ? '0.9' : undefined}
      stroke-linejoin="round"
    />
  {/each}

  <!-- Outer Seal Silhouette -->
  {#if spec.medallionPath}
    <path
      d={spec.medallionPath}
      fill="var(--cert-seal-bg)"
      stroke="var(--cert-frame)"
      stroke-width={isSheet ? '1.6' : '2'}
      stroke-linejoin="round"
    />
  {:else if spec.outerCircleRadius !== null}
    <circle
      cx={spec.centerX}
      cy={spec.centerY}
      r={spec.outerCircleRadius}
      fill="var(--cert-seal-bg)"
      stroke="var(--cert-frame)"
      stroke-width={isSheet ? '1.75' : '2.2'}
    />
  {/if}

  <!-- Notarial Perimeter Radial Ticks (Tier I Silver, full sheet detail) -->
  {#if isSheet && spec.radialTicks.length > 0}
    <g stroke="var(--cert-frame)" stroke-width="0.85" stroke-linecap="round" opacity="0.78">
      {#each spec.radialTicks as tick (`${tick.x1},${tick.y1}`)}
        <line x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} />
      {/each}
    </g>
  {/if}

  <!-- Concentric Inner Engraved Ring -->
  <circle
    cx={spec.centerX}
    cy={spec.centerY}
    r={spec.innerCircleRadius}
    stroke={tier === 'distinction' ? 'var(--cert-seal-fg)' : 'var(--cert-frame)'}
    stroke-width={isSheet ? '1.1' : '1.4'}
    opacity={isSheet ? '0.9' : '0.82'}
  />

  <!-- Secondary Hairline Ring (sheet LOD only to prevent sub-pixel moire at small sizes) -->
  {#if isSheet}
    <circle
      cx={spec.centerX}
      cy={spec.centerY}
      r={spec.hairlineCircleRadius}
      stroke={tier === 'distinction' ? 'var(--cert-seal-fg)' : 'var(--cert-rule)'}
      stroke-width="0.75"
      stroke-dasharray={spec.hairlineDasharray ?? undefined}
      opacity="0.7"
    />
  {/if}

  <!-- Botanical Laurel Wreath Leaves (Tier III Distinction, full sheet detail) -->
  {#if isSheet && spec.laurelLeaves.length > 0}
    <g fill="var(--cert-seal-fg)" opacity="0.82">
      {#each spec.laurelLeaves as leaf (leaf.d)}
        <path d={leaf.d} />
      {/each}
    </g>
  {/if}

  <!-- Symmetric Tier Stars -->
  {#each spec.stars as star (star.points)}
    <polygon
      points={star.points}
      fill="var(--cert-seal-fg)"
      transform={isSheet ? undefined : `translate(0, 4.2)`}
    />
  {/each}

  <!-- Engraved Serif Roman Numeral (Sheet LOD only; omitted when compact for legibility) -->
  {#if isSheet}
    <text
      x={spec.centerX}
      y={spec.romanY}
      text-anchor="middle"
      fill="var(--cert-seal-fg)"
      font-size="9.5"
      font-weight="700"
      font-family="Georgia, 'Liberation Serif', 'DejaVu Serif', ui-serif, serif"
      letter-spacing="0.8"
    >
      {spec.romanRank}
    </text>
  {/if}
</svg>

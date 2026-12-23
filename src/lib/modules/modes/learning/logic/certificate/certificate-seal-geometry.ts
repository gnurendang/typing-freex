/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

/**
 * Pure Mathematical SVG Seal Geometry Generator (UNIX Rule of Separation).
 * Produces crisp, symmetric engraved archival seal geometry for all 3 tiers:
 * - Tier I (`silver`): Circular notarial stamp + 36 perimeter radial ticks + 1 star.
 * - Tier II (`gold`): Fluted 16-lobe medallion + twin straight ribbons + 2 stars.
 * - Tier III (`distinction`): 24-lobe guilloche rosette + botanical laurel leaves + twin swallowtail ribbons + 3 crowned stars.
 *
 * Zero Svelte, DOM, store, or random dependencies.
 */

import type { CertificateTier } from '@/core/learning';

export interface SealLineSegment {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

export interface SealStarSpec {
  readonly points: string;
}

export interface SealLaurelLeaf {
  readonly d: string;
}

export interface SealSpec {
  readonly tier: CertificateTier;
  readonly viewBox: '0 0 80 92';
  readonly centerX: number;
  readonly centerY: number;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly ribbonPaths: readonly string[];
  readonly medallionPath: string | null;
  readonly outerCircleRadius: number | null;
  readonly innerCircleRadius: number;
  readonly hairlineCircleRadius: number;
  readonly hairlineDasharray: string | null;
  readonly radialTicks: readonly SealLineSegment[];
  readonly laurelLeaves: readonly SealLaurelLeaf[];
  readonly stars: readonly SealStarSpec[];
  readonly romanY: number;
}

const CX = 40;
const CY = 36;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Generates SVG polygon points for a centered upright regular star.
 */
export function buildStarPolygonPoints(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  spikes = 5,
): string {
  const coords: string[] = [];
  const step = Math.PI / spikes;
  for (let i = 0; i < spikes * 2; i++) {
    const angle = -Math.PI / 2 + i * step;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    coords.push(`${round2(cx + Math.cos(angle) * r)},${round2(cy + Math.sin(angle) * r)}`);
  }
  return coords.join(' ');
}

/**
 * Generates a smooth, symmetric multi-lobe scalloped/guilloche medallion path
 * using quadratic Bezier arcs around the circumference.
 */
export function buildScallopedMedallionPath(
  cx: number,
  cy: number,
  outerRadius: number,
  innerRadius: number,
  lobes: number,
): string {
  const parts: string[] = [];
  const step = (Math.PI * 2) / lobes;

  for (let i = 0; i < lobes; i++) {
    const startAngle = -Math.PI / 2 + i * step;
    const midAngle = startAngle + step / 2;
    const endAngle = startAngle + step;

    const sx = round2(cx + Math.cos(startAngle) * innerRadius);
    const sy = round2(cy + Math.sin(startAngle) * innerRadius);
    const mx = round2(cx + Math.cos(midAngle) * outerRadius);
    const my = round2(cy + Math.sin(midAngle) * outerRadius);
    const ex = round2(cx + Math.cos(endAngle) * innerRadius);
    const ey = round2(cy + Math.sin(endAngle) * innerRadius);

    if (i === 0) {
      parts.push(`M${sx} ${sy}`);
    }
    parts.push(`Q${mx} ${my} ${ex} ${ey}`);
  }
  parts.push('Z');
  return parts.join(' ');
}

/**
 * Generates crisp engraved radial tick marks for the circular notarial seal rim.
 */
export function buildRadialTickSegments(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  count: number,
): readonly SealLineSegment[] {
  const segments: SealLineSegment[] = [];
  const step = (Math.PI * 2) / count;
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI / 2 + i * step;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    segments.push(
      Object.freeze({
        x1: round2(cx + cos * innerRadius),
        y1: round2(cy + sin * innerRadius),
        x2: round2(cx + cos * outerRadius),
        y2: round2(cy + sin * outerRadius),
      }),
    );
  }
  return Object.freeze(segments);
}

/**
 * Generates symmetric left/right botanical laurel leaf pairs hugging the inner seal ring.
 */
export function buildLaurelLeafPairs(
  cx: number,
  cy: number,
  radius: number,
  countPerSide = 5,
): readonly SealLaurelLeaf[] {
  const leaves: SealLaurelLeaf[] = [];
  const startDeg = 128;
  const endDeg = 204;

  for (const side of [-1, 1] as const) {
    for (let i = 0; i < countPerSide; i++) {
      const t = countPerSide === 1 ? 0.5 : i / (countPerSide - 1);
      const deg = startDeg + t * (endDeg - startDeg);
      const rad = (deg * Math.PI) / 180;
      const baseAngle = side === -1 ? rad : Math.PI - rad;

      const bx = cx + Math.cos(baseAngle) * radius;
      const by = cy + Math.sin(baseAngle) * radius;

      // Tangent pointing upward along the wreath curve
      const tipAngle = baseAngle + (side === -1 ? Math.PI * 0.42 : -Math.PI * 0.42);
      const leafLen = 4.6;
      const leafW = 1.65;

      const tx = bx + Math.cos(tipAngle) * leafLen;
      const ty = by + Math.sin(tipAngle) * leafLen;
      const perp = tipAngle + Math.PI / 2;
      const midX = (bx + tx) / 2;
      const midY = (by + ty) / 2;

      const c1x = round2(midX + Math.cos(perp) * leafW);
      const c1y = round2(midY + Math.sin(perp) * leafW);
      const c2x = round2(midX - Math.cos(perp) * leafW);
      const c2y = round2(midY - Math.sin(perp) * leafW);

      leaves.push(
        Object.freeze({
          d: `M${round2(bx)} ${round2(by)} Q${c1x} ${c1y} ${round2(tx)} ${round2(ty)} Q${c2x} ${c2y} ${round2(bx)} ${round2(by)} Z`,
        }),
      );
    }
  }

  return Object.freeze(leaves);
}

const SEAL_SPECS: Readonly<Record<CertificateTier, SealSpec>> = Object.freeze({
  silver: Object.freeze({
    tier: 'silver',
    viewBox: '0 0 80 92',
    centerX: CX,
    centerY: CY,
    romanRank: 'I',
    ribbonPaths: Object.freeze([
      'M32 58 L29 85 L40 79 L51 85 L48 58 Z',
    ]),
    medallionPath: null,
    outerCircleRadius: 27,
    innerCircleRadius: 20.5,
    hairlineCircleRadius: 17.5,
    hairlineDasharray: '2 2',
    radialTicks: buildRadialTickSegments(CX, CY, 22.4, 24.8, 36),
    laurelLeaves: Object.freeze([]),
    stars: Object.freeze([
      Object.freeze({ points: buildStarPolygonPoints(CX, 30.5, 6.2, 2.7) }),
    ]),
    romanY: 47.5,
  }),
  gold: Object.freeze({
    tier: 'gold',
    viewBox: '0 0 80 92',
    centerX: CX,
    centerY: CY,
    romanRank: 'II',
    ribbonPaths: Object.freeze([
      'M29 55 L19 86 L31 82 L39 58 Z',
      'M51 55 L61 86 L49 82 L41 58 Z',
    ]),
    medallionPath: buildScallopedMedallionPath(CX, CY, 29.5, 25.4, 16),
    outerCircleRadius: null,
    innerCircleRadius: 21.5,
    hairlineCircleRadius: 18,
    hairlineDasharray: null,
    radialTicks: Object.freeze([]),
    laurelLeaves: Object.freeze([]),
    stars: Object.freeze([
      Object.freeze({ points: buildStarPolygonPoints(32.5, 31, 5.4, 2.35) }),
      Object.freeze({ points: buildStarPolygonPoints(47.5, 31, 5.4, 2.35) }),
    ]),
    romanY: 47.5,
  }),
  distinction: Object.freeze({
    tier: 'distinction',
    viewBox: '0 0 80 92',
    centerX: CX,
    centerY: CY,
    romanRank: 'III',
    ribbonPaths: Object.freeze([
      'M27 54 L15 88 L27 81 L36 89 L40 58 Z',
      'M53 54 L65 88 L53 81 L44 89 L40 58 Z',
    ]),
    medallionPath: buildScallopedMedallionPath(CX, CY, 30.5, 26.8, 24),
    outerCircleRadius: null,
    innerCircleRadius: 22.8,
    hairlineCircleRadius: 19.2,
    hairlineDasharray: '1.8 1.8',
    radialTicks: Object.freeze([]),
    laurelLeaves: buildLaurelLeafPairs(CX, CY, 16.3, 5),
    stars: Object.freeze([
      Object.freeze({ points: buildStarPolygonPoints(CX, 27.2, 5.5, 2.4) }),
      Object.freeze({ points: buildStarPolygonPoints(30.5, 33.8, 4.4, 1.9) }),
      Object.freeze({ points: buildStarPolygonPoints(49.5, 33.8, 4.4, 1.9) }),
    ]),
    romanY: 48.5,
  }),
});

export function buildSealSpec(tier: CertificateTier): SealSpec {
  return SEAL_SPECS[tier] ?? SEAL_SPECS.silver;
}

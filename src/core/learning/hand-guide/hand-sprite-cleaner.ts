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
 * Stage 4 — Pure RGBA Sprite Sheet Background & Grid Artifact Cleaner.
 * Zero DOM, Canvas, or Svelte dependencies (UNIX Rule of Separation).
 *
 * Performs deterministic 3-pass alpha extraction on raw RGBA pixel buffers:
 * 1. Cell border & top-left corner index label ("01".."24") masking.
 * 2. Border-seeded BFS flood-fill removing neutral gray background without
 *    piercing interior highlights, fingernails, or warm skin tones.
 * 3. Sub-pixel ink-edge alpha unmixing to eliminate light-gray halos on dark themes.
 */

export interface SpriteCleanerRegion {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface SpriteCleanerOptions {
  /** Margin (px) around each cell edge treated as grid divider border. */
  readonly gridBorderPadPx?: number;
  /** Normalized top-left corner box (relative to cell width/height) containing cell number "01".."24". */
  readonly labelMaskRect?: {
    readonly maxWidthRatio: number;
    readonly maxHeightRatio: number;
  };
  /** Neutral gray background chroma threshold (max(R,G,B) - min(R,G,B)). */
  readonly maxBgChroma?: number;
  /** Minimum luminance (0..255) for exterior background flood-fill pixels. */
  readonly minBgLuminance?: number;
  /** Minimum pixel luminance treated as dark ink contour during edge unmixing. */
  readonly inkLuminanceFloor?: number;
}

const DEFAULT_OPTIONS: Required<SpriteCleanerOptions> = {
  gridBorderPadPx: 2,
  labelMaskRect: {
    maxWidthRatio: 0.145,
    maxHeightRatio: 0.165,
  },
  maxBgChroma: 28,
  minBgLuminance: 172,
  inkLuminanceFloor: 36,
};

function computeLuminance(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Returns true when an RGB pixel matches the neutral light-gray sprite sheet
 * backdrop, grid divider, or residual cyan/teal chroma fringe rather than warm skin or dark ink contours.
 */
export function isNeutralSpriteBackdropPixel(
  r: number,
  g: number,
  b: number,
  maxBgChroma = DEFAULT_OPTIONS.maxBgChroma,
  minBgLuminance = DEFAULT_OPTIONS.minBgLuminance,
): boolean {
  const maxC = Math.max(r, g, b);
  const minC = Math.min(r, g, b);
  const chroma = maxC - minC;
  const lum = computeLuminance(r, g, b);
  if (chroma <= maxBgChroma && lum >= minBgLuminance) {
    return true;
  }
  // Catch residual cyan/teal halo pixels left over from chroma-keyed sprite extractions
  return (
    g - r > 12 &&
    b - r > 12 &&
    Math.abs(g - b) <= 24 &&
    chroma <= 80 &&
    lum >= 130
  );
}

/**
 * Unmixes a semi-transparent anti-aliased ink/background boundary pixel against
 * the reference light-gray background luminance so dark themes show zero white halo.
 */
export function unmixInkEdgeAlpha(
  r: number,
  g: number,
  b: number,
  bgLuminance = 228,
  inkLuminance = DEFAULT_OPTIONS.inkLuminanceFloor,
): { readonly r: number; readonly g: number; readonly b: number; readonly a: number } {
  const lum = computeLuminance(r, g, b);
  const denom = Math.max(1, bgLuminance - inkLuminance);
  const alphaNorm = Math.max(0, Math.min(1, (bgLuminance - lum) / denom));
  if (alphaNorm <= 0.03) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const inv = 1 / alphaNorm;
  const unmixedR = Math.max(0, Math.min(255, Math.round((r - bgLuminance * (1 - alphaNorm)) * inv)));
  const unmixedG = Math.max(0, Math.min(255, Math.round((g - bgLuminance * (1 - alphaNorm)) * inv)));
  const unmixedB = Math.max(0, Math.min(255, Math.round((b - bgLuminance * (1 - alphaNorm)) * inv)));
  return {
    r: unmixedR,
    g: unmixedG,
    b: unmixedB,
    a: Math.max(0, Math.min(255, Math.round(alphaNorm * 255))),
  };
}

/**
 * Cleans one sprite sheet cell (in-place or into a cloned `Uint8ClampedArray`)
 * inside an RGBA buffer of size `bufferWidth * bufferHeight * 4`.
 */
export function cleanHandSpriteCellRgba(
  rgba: Uint8ClampedArray,
  bufferWidth: number,
  bufferHeight: number,
  cell: SpriteCleanerRegion,
  options?: SpriteCleanerOptions,
): void {
  const opts = {
    gridBorderPadPx: options?.gridBorderPadPx ?? DEFAULT_OPTIONS.gridBorderPadPx,
    labelMaskRect: options?.labelMaskRect ?? DEFAULT_OPTIONS.labelMaskRect,
    maxBgChroma: options?.maxBgChroma ?? DEFAULT_OPTIONS.maxBgChroma,
    minBgLuminance: options?.minBgLuminance ?? DEFAULT_OPTIONS.minBgLuminance,
    inkLuminanceFloor: options?.inkLuminanceFloor ?? DEFAULT_OPTIONS.inkLuminanceFloor,
  };

  const x0 = Math.max(0, Math.floor(cell.x));
  const y0 = Math.max(0, Math.floor(cell.y));
  const x1 = Math.min(bufferWidth, Math.floor(cell.x + cell.width));
  const y1 = Math.min(bufferHeight, Math.floor(cell.y + cell.height));
  const cw = x1 - x0;
  const ch = y1 - y0;
  if (cw <= 2 || ch <= 2) return;

  const total = cw * ch;
  const visited = new Uint8Array(total);
  const transparentMask = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const labelMaxX = Math.floor(cw * opts.labelMaskRect.maxWidthRatio);
  const labelMaxY = Math.floor(ch * opts.labelMaskRect.maxHeightRatio);

  // Pass 1: Clear outer grid lines and top-left index label ("01".."24") if neutral-toned
  for (let ly = 0; ly < ch; ly++) {
    for (let lx = 0; lx < cw; lx++) {
      const idx = ly * cw + lx;
      const gx = x0 + lx;
      const gy = y0 + ly;
      const pOff = (gy * bufferWidth + gx) * 4;

      const isBorder =
        lx < opts.gridBorderPadPx ||
        lx >= cw - opts.gridBorderPadPx ||
        ly < opts.gridBorderPadPx ||
        ly >= ch - opts.gridBorderPadPx;
      const isLabelZone = lx < labelMaxX && ly < labelMaxY;

      if (isBorder) {
        transparentMask[idx] = 1;
        visited[idx] = 1;
        queue[tail++] = idx;
        continue;
      }

      if (isLabelZone) {
        const r = rgba[pOff] ?? 0;
        const g = rgba[pOff + 1] ?? 0;
        const b = rgba[pOff + 2] ?? 0;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        // Only clear low-chroma label ink/background inside the top-left label box
        if (maxC - minC <= 34) {
          transparentMask[idx] = 1;
          visited[idx] = 1;
          queue[tail++] = idx;
        }
      }
    }
  }

  // Pass 2: Seed central vertical channel & top/bottom edges for BFS flood-fill
  const seedXList = [
    opts.gridBorderPadPx,
    cw - 1 - opts.gridBorderPadPx,
    Math.floor(cw * 0.5),
  ];
  for (let ly = 0; ly < ch; ly++) {
    for (const lx of seedXList) {
      if (lx < 0 || lx >= cw) continue;
      const idx = ly * cw + lx;
      if (visited[idx]) continue;
      const pOff = ((y0 + ly) * bufferWidth + (x0 + lx)) * 4;
      if (
        isNeutralSpriteBackdropPixel(
          rgba[pOff] ?? 0,
          rgba[pOff + 1] ?? 0,
          rgba[pOff + 2] ?? 0,
          opts.maxBgChroma,
          opts.minBgLuminance,
        )
      ) {
        visited[idx] = 1;
        transparentMask[idx] = 1;
        queue[tail++] = idx;
      }
    }
  }

  // 4-connected BFS through exterior neutral gray background
  while (head < tail) {
    const cur = queue[head++]!;
    const cx = cur % cw;
    const cy = (cur - cx) / cw;

    const neighbors = [
      cx > 0 ? cur - 1 : -1,
      cx + 1 < cw ? cur + 1 : -1,
      cy > 0 ? cur - cw : -1,
      cy + 1 < ch ? cur + cw : -1,
    ];

    for (let n = 0; n < 4; n++) {
      const nIdx = neighbors[n]!;
      if (nIdx < 0 || visited[nIdx]) continue;
      visited[nIdx] = 1;

      const nx = nIdx % cw;
      const ny = (nIdx - nx) / cw;
      const pOff = ((y0 + ny) * bufferWidth + (x0 + nx)) * 4;
      const r = rgba[pOff] ?? 0;
      const g = rgba[pOff + 1] ?? 0;
      const b = rgba[pOff + 2] ?? 0;

      if (
        isNeutralSpriteBackdropPixel(
          r,
          g,
          b,
          opts.maxBgChroma,
          opts.minBgLuminance,
        )
      ) {
        transparentMask[nIdx] = 1;
        queue[tail++] = nIdx;
      }
    }
  }

  // Pass 2b: Interior enclosed neutral-background pocket removal (between curled/adjacent fingers)
  const pocketVisited = new Uint8Array(transparentMask);
  const compQueue = new Int32Array(total);
  const interiorChroma = Math.min(24, opts.maxBgChroma);
  const interiorLum = Math.max(158, opts.minBgLuminance - 10);

  for (let idx = 0; idx < total; idx++) {
    if (pocketVisited[idx]) continue;
    const lx = idx % cw;
    const ly = (idx - lx) / cw;
    const pOff = ((y0 + ly) * bufferWidth + (x0 + lx)) * 4;
    if (
      !isNeutralSpriteBackdropPixel(
        rgba[pOff] ?? 0,
        rgba[pOff + 1] ?? 0,
        rgba[pOff + 2] ?? 0,
        interiorChroma,
        interiorLum,
      )
    ) {
      continue;
    }

    let cHead = 0;
    let cTail = 0;
    pocketVisited[idx] = 1;
    compQueue[cTail++] = idx;

    while (cHead < cTail) {
      const cur = compQueue[cHead++]!;
      const cx = cur % cw;
      const cy = (cur - cx) / cw;
      const nbrs = [
        cx > 0 ? cur - 1 : -1,
        cx + 1 < cw ? cur + 1 : -1,
        cy > 0 ? cur - cw : -1,
        cy + 1 < ch ? cur + cw : -1,
      ];
      for (let n = 0; n < 4; n++) {
        const nIdx = nbrs[n]!;
        if (nIdx < 0 || pocketVisited[nIdx]) continue;
        const nx = nIdx % cw;
        const ny = (nIdx - nx) / cw;
        const nOff = ((y0 + ny) * bufferWidth + (x0 + nx)) * 4;
        if (
          isNeutralSpriteBackdropPixel(
            rgba[nOff] ?? 0,
            rgba[nOff + 1] ?? 0,
            rgba[nOff + 2] ?? 0,
            interiorChroma,
            interiorLum,
          )
        ) {
          pocketVisited[nIdx] = 1;
          compQueue[cTail++] = nIdx;
        }
      }
    }

    for (let k = 0; k < cTail; k++) {
      transparentMask[compQueue[k]!] = 1;
    }
  }

  // Pass 3: Apply transparency + 1px anti-aliased edge ink unmixing
  for (let ly = 0; ly < ch; ly++) {
    for (let lx = 0; lx < cw; lx++) {
      const idx = ly * cw + lx;
      const pOff = ((y0 + ly) * bufferWidth + (x0 + lx)) * 4;

      if (transparentMask[idx]) {
        rgba[pOff] = 0;
        rgba[pOff + 1] = 0;
        rgba[pOff + 2] = 0;
        rgba[pOff + 3] = 0;
        continue;
      }

      const touchesTransparent =
        (lx > 0 && transparentMask[idx - 1] === 1) ||
        (lx + 1 < cw && transparentMask[idx + 1] === 1) ||
        (ly > 0 && transparentMask[idx - cw] === 1) ||
        (ly + 1 < ch && transparentMask[idx + cw] === 1);

      if (touchesTransparent) {
        const r = rgba[pOff] ?? 0;
        const g = rgba[pOff + 1] ?? 0;
        const b = rgba[pOff + 2] ?? 0;
        const maxC = Math.max(r, g, b);
        const minC = Math.min(r, g, b);
        const lum = computeLuminance(r, g, b);
        // Unmix neutral/semi-bright border pixels into clean anti-aliased dark ink
        if (maxC - minC <= 32 && lum > 110) {
          const unmixed = unmixInkEdgeAlpha(r, g, b, 228, opts.inkLuminanceFloor);
          rgba[pOff] = unmixed.r;
          rgba[pOff + 1] = unmixed.g;
          rgba[pOff + 2] = unmixed.b;
          rgba[pOff + 3] = unmixed.a;
        }
      }
    }
  }
}


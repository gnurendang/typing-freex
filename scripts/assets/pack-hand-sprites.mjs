#!/usr/bin/env node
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
 * Pure Node.js Lossless PNG Optimizer & Tight Hand Sprite Atlas Compiler.
 * Zero external dependencies — decodes PNG, inspects alpha/padding ratios,
 * strips dead RGB data under alpha=0, selects optimal scanline filters,
 * and can compact the 6x5 (4608x3200) padded sheet into a borderless 12x5 (3744x2080) atlas.
 *
 * Usage:
 *   node scripts/assets/pack-hand-sprites.mjs --inspect
 *   node scripts/assets/pack-hand-sprites.mjs --optimize
 *   node scripts/assets/pack-hand-sprites.mjs --pack-tight
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const SPRITESHEET_PATH = path.join(ROOT_DIR, 'static/assets/learning/hand-guide-spritesheet.png');
const HERO_PATH = path.join(ROOT_DIR, 'static/keyboard-hero.png');

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// Mirrors hand-sprite-catalog.ts original 6x5 layout for inspection/tight packing
const ORIG_COLS = 6;
const ORIG_CELL_W = 768;
const ORIG_CELL_H = 640;
const CROP_W = 312;
const CROP_H = 416;
const CROP_OFFSET_Y = 136;
const LEFT_OFFSET_X = 64;
const RIGHT_OFFSET_X = 392;

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function decodePng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 33 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error(`Invalid PNG: ${filePath}`);
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  let palette = null;
  let trns = null;
  const idat = [];
  const chunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = buf.subarray(offset + 8, offset + 8 + length);
    chunks.push({ type, length });

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data.readUInt8(8);
      colorType = data.readUInt8(9);
      interlace = data.readUInt8(12);
    } else if (type === 'PLTE') {
      palette = data;
    } else if (type === 'tRNS') {
      trns = data;
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset += 12 + length;
  }

  if (interlace !== 0 || bitDepth !== 8) {
    return { width, height, bitDepth, colorType, interlace, chunks, rgba: null, fileBytes: buf.length };
  }

  const chMap = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };
  const bpp = chMap[colorType];
  if (!bpp) {
    return { width, height, bitDepth, colorType, interlace, chunks, rgba: null, fileBytes: buf.length };
  }

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const unfilt = Buffer.alloc(height * stride);

  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;
    for (let x = 0; x < stride; x++) {
      const val = raw[rowIn + x];
      const a = x >= bpp ? unfilt[rowOut + x - bpp] : 0;
      const b = y > 0 ? unfilt[rowOut - stride + x] : 0;
      const c = x >= bpp && y > 0 ? unfilt[rowOut - stride + x - bpp] : 0;
      let out;
      if (f === 0) out = val;
      else if (f === 1) out = (val + a) & 0xff;
      else if (f === 2) out = (val + b) & 0xff;
      else if (f === 3) out = (val + ((a + b) >> 1)) & 0xff;
      else if (f === 4) out = (val + paethPredictor(a, b, c)) & 0xff;
      else throw new Error(`Unsupported PNG filter ${f} in ${filePath}`);
      unfilt[rowOut + x] = out;
    }
  }

  const rgba = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const dst = i * 4;
    if (colorType === 6) {
      rgba[dst] = unfilt[dst];
      rgba[dst + 1] = unfilt[dst + 1];
      rgba[dst + 2] = unfilt[dst + 2];
      rgba[dst + 3] = unfilt[dst + 3];
    } else if (colorType === 2) {
      const src = i * 3;
      rgba[dst] = unfilt[src];
      rgba[dst + 1] = unfilt[src + 1];
      rgba[dst + 2] = unfilt[src + 2];
      rgba[dst + 3] = 255;
    } else if (colorType === 3 && palette) {
      const idx = unfilt[i];
      rgba[dst] = palette[idx * 3] ?? 0;
      rgba[dst + 1] = palette[idx * 3 + 1] ?? 0;
      rgba[dst + 2] = palette[idx * 3 + 2] ?? 0;
      rgba[dst + 3] = trns && idx < trns.length ? trns[idx] : 255;
    } else if (colorType === 4) {
      const src = i * 2;
      rgba[dst] = unfilt[src];
      rgba[dst + 1] = unfilt[src];
      rgba[dst + 2] = unfilt[src];
      rgba[dst + 3] = unfilt[src + 1];
    } else if (colorType === 0) {
      const g = unfilt[i];
      rgba[dst] = g;
      rgba[dst + 1] = g;
      rgba[dst + 2] = g;
      rgba[dst + 3] = 255;
    }
  }

  return { width, height, bitDepth, colorType, interlace, chunks, rgba, fileBytes: buf.length };
}

function encodeOptimalPng(rgbaInput, width, height) {
  let hasAlpha = false;
  const cleaned = Buffer.from(rgbaInput);
  for (let i = 0; i < width * height; i++) {
    const off = i * 4;
    const a = cleaned[off + 3];
    if (a < 255) {
      hasAlpha = true;
      if (a === 0) {
        cleaned[off] = 0;
        cleaned[off + 1] = 0;
        cleaned[off + 2] = 0;
      }
    }
  }

  const bpp = hasAlpha ? 4 : 3;
  const colorType = hasAlpha ? 6 : 2;
  const srcStride = width * 4;
  const stride = width * bpp;

  const pixels = hasAlpha ? cleaned : Buffer.alloc(height * stride);
  if (!hasAlpha) {
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const s = y * srcStride + x * 4;
        const d = y * stride + x * 3;
        pixels[d] = cleaned[s];
        pixels[d + 1] = cleaned[s + 1];
        pixels[d + 2] = cleaned[s + 2];
      }
    }
  }

  // Filter rows dynamically using minimum sum of signed deltas
  const filtered = Buffer.alloc(height * (stride + 1));
  const candidates = [
    Buffer.alloc(stride),
    Buffer.alloc(stride),
    Buffer.alloc(stride),
    Buffer.alloc(stride),
    Buffer.alloc(stride),
  ];

  for (let y = 0; y < height; y++) {
    const row = y * stride;
    const prevRow = (y - 1) * stride;
    const scores = [0, 0, 0, 0, 0];

    for (let x = 0; x < stride; x++) {
      const val = pixels[row + x];
      const a = x >= bpp ? pixels[row + x - bpp] : 0;
      const b = y > 0 ? pixels[prevRow + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[prevRow + x - bpp] : 0;

      const d0 = val;
      const d1 = (val - a) & 0xff;
      const d2 = (val - b) & 0xff;
      const d3 = (val - ((a + b) >> 1)) & 0xff;
      const d4 = (val - paethPredictor(a, b, c)) & 0xff;

      candidates[0][x] = d0;
      candidates[1][x] = d1;
      candidates[2][x] = d2;
      candidates[3][x] = d3;
      candidates[4][x] = d4;

      scores[0] += d0 < 128 ? d0 : 256 - d0;
      scores[1] += d1 < 128 ? d1 : 256 - d1;
      scores[2] += d2 < 128 ? d2 : 256 - d2;
      scores[3] += d3 < 128 ? d3 : 256 - d3;
      scores[4] += d4 < 128 ? d4 : 256 - d4;
    }

    let bestF = 0;
    for (let f = 1; f < 5; f++) {
      if (scores[f] < scores[bestF]) bestF = f;
    }

    const outOffset = y * (stride + 1);
    filtered[outOffset] = bestF;
    candidates[bestF].copy(filtered, outOffset + 1);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(colorType, 9);
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);

  const compressed = zlib.deflateSync(filtered, { level: 9, memLevel: 9 });
  return Buffer.concat([
    PNG_SIG,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function inspectPng(label, filePath, isSpriteSheet = false) {
  if (!fs.existsSync(filePath)) {
    console.log(`[${label}] Missing: ${filePath}`);
    return null;
  }
  const info = decodePng(filePath);
  let transparentCount = 0;
  let translucentCount = 0;
  if (info.rgba) {
    const px = info.width * info.height;
    for (let i = 0; i < px; i++) {
      const a = info.rgba[i * 4 + 3];
      if (a === 0) transparentCount++;
      else if (a < 255) translucentCount++;
    }
  }
  const pxTotal = info.width * info.height;
  const pctTrans = pxTotal > 0 ? ((transparentCount / pxTotal) * 100).toFixed(1) : '0.0';
  const nonImageChunks = info.chunks.filter((c) => !['IHDR', 'IDAT', 'IEND', 'PLTE', 'tRNS'].includes(c.type));
  console.log(
    `[${label}] ${info.width}x${info.height} depth=${info.bitDepth} colorType=${info.colorType} size=${info.fileBytes.toLocaleString()} B (${(info.fileBytes / 1024).toFixed(2)} KiB) | alpha0=${pctTrans}% translucent=${translucentCount} extraChunks=${nonImageChunks.map((c) => `${c.type}(${c.length})`).join(',') || 'none'}`,
  );

  if (isSpriteSheet && info.rgba && info.width === 4608 && info.height === 3200) {
    let cropNonEmpty = 0;
    let outsideOpaque = 0;
    const inCropMask = new Uint8Array(info.width * info.height);
    for (let cell = 1; cell <= 30; cell++) {
      const z = cell - 1;
      const col = z % ORIG_COLS;
      const row = Math.floor(z / ORIG_COLS);
      for (const ox of [LEFT_OFFSET_X, RIGHT_OFFSET_X]) {
        const sx = col * ORIG_CELL_W + ox;
        const sy = row * ORIG_CELL_H + CROP_OFFSET_Y;
        let hasOpaqueInCrop = false;
        for (let y = 0; y < CROP_H; y++) {
          for (let x = 0; x < CROP_W; x++) {
            const pIdx = (sy + y) * info.width + (sx + x);
            inCropMask[pIdx] = 1;
            if (info.rgba[pIdx * 4 + 3] > 0) hasOpaqueInCrop = true;
          }
        }
        if (hasOpaqueInCrop) cropNonEmpty++;
      }
    }
    for (let i = 0; i < pxTotal; i++) {
      if (!inCropMask[i] && info.rgba[i * 4 + 3] > 0) outsideOpaque++;
    }
    console.log(
      `  -> 60 crops (312x416) nonEmpty=${cropNonEmpty}/60 | opaquePixelsOutsideCrops=${outsideOpaque} (${((outsideOpaque / pxTotal) * 100).toFixed(2)}%)`,
    );
  }
  return info;
}

function packTightSpritesheet(dryRun = false) {
  const info = decodePng(SPRITESHEET_PATH);
  if (!info.rgba || info.width !== 4608 || info.height !== 3200) {
    throw new Error(`Expected 4608x3200 RGBA source spritesheet, got ${info.width}x${info.height}`);
  }
  // 12 cols x 5 rows of 312x416 => 3744x2080 (each original cell i stores left at slot (i-1)*2, right at (i-1)*2+1)
  const cols = 12;
  const rows = 5;
  const outW = cols * CROP_W;
  const outH = rows * CROP_H;
  const outRgba = Buffer.alloc(outW * outH * 4);

  for (let cell = 1; cell <= 30; cell++) {
    const z = cell - 1;
    const origCol = z % ORIG_COLS;
    const origRow = Math.floor(z / ORIG_COLS);
    const halves = [
      { ox: LEFT_OFFSET_X, slot: z * 2 },
      { ox: RIGHT_OFFSET_X, slot: z * 2 + 1 },
    ];
    for (const h of halves) {
      const sx = origCol * ORIG_CELL_W + h.ox;
      const sy = origRow * ORIG_CELL_H + CROP_OFFSET_Y;
      const dstCol = h.slot % cols;
      const dstRow = Math.floor(h.slot / cols);
      const dx = dstCol * CROP_W;
      const dy = dstRow * CROP_H;
      for (let y = 0; y < CROP_H; y++) {
        const sOff = ((sy + y) * info.width + sx) * 4;
        const dOff = ((dy + y) * outW + dx) * 4;
        info.rgba.copy(outRgba, dOff, sOff, sOff + CROP_W * 4);
      }
    }
  }

  const packed = encodeOptimalPng(outRgba, outW, outH);
  if (!dryRun) {
    fs.writeFileSync(SPRITESHEET_PATH, packed);
  }
  console.log(
    `[pack-tight${dryRun ? ' dry-run' : ''}] Packed ${info.width}x${info.height} (${info.fileBytes.toLocaleString()} B) -> ${outW}x${outH} (${packed.length.toLocaleString()} B, saved ${(info.fileBytes - packed.length).toLocaleString()} B)`,
  );
}

function optimizeInPlace(label, filePath, dryRun = false) {
  const info = decodePng(filePath);
  if (!info.rgba) {
    console.log(`[optimize] Skipping non-8-bit PNG: ${label}`);
    return;
  }
  const encoded = encodeOptimalPng(info.rgba, info.width, info.height);
  if (encoded.length < info.fileBytes) {
    if (!dryRun) {
      fs.writeFileSync(filePath, encoded);
    }
    console.log(
      `[optimize${dryRun ? ' dry-run' : ''}] ${label}: ${info.fileBytes.toLocaleString()} B -> ${encoded.length.toLocaleString()} B (saved ${(info.fileBytes - encoded.length).toLocaleString()} B)`,
    );
  } else {
    console.log(`[optimize${dryRun ? ' dry-run' : ''}] ${label}: already optimal (${info.fileBytes.toLocaleString()} B)`);
  }
}

function main() {
  const mode = process.argv[2] ?? '--inspect';
  if (mode === '--inspect') {
    inspectPng('hand-guide-spritesheet.png', SPRITESHEET_PATH, true);
    inspectPng('keyboard-hero.png', HERO_PATH, false);
    return;
  }
  if (mode === '--dry-run') {
    packTightSpritesheet(true);
    optimizeInPlace('hand-guide-spritesheet.png (same dims)', SPRITESHEET_PATH, true);
    optimizeInPlace('keyboard-hero.png', HERO_PATH, true);
    return;
  }
  if (mode === '--pack-tight') {
    packTightSpritesheet(false);
    optimizeInPlace('keyboard-hero.png', HERO_PATH, false);
    return;
  }
  if (mode === '--optimize') {
    optimizeInPlace('hand-guide-spritesheet.png', SPRITESHEET_PATH, false);
    optimizeInPlace('keyboard-hero.png', HERO_PATH, false);
    return;
  }
  console.error('Unknown flag. Use --inspect, --dry-run, --optimize, or --pack-tight.');
  process.exit(1);
}

main();

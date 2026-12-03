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
 * Pure Node.js multi-resolution Windows ICO packer (zero external dependencies).
 * Writes classic 32-bit BGRA DIB entries for <=64px (universal NSIS/MSI/Win32 compatibility)
 * and PNG-compressed entry for 256px (Windows Vista+ standard).
 *
 * Usage:
 *   node scripts/brand/pack-ico.mjs <output.ico> <png16> <png24> <png32> <png48> <png64> <png256>
 */

import fs from 'node:fs';
import zlib from 'node:zlib';

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

function decodeRgbaPng(filePath) {
  const buf = fs.readFileSync(filePath);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIG)) {
    throw new Error(`Invalid PNG signature: ${filePath}`);
  }

  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (offset + 8 <= buf.length) {
    const length = buf.readUInt32BE(offset);
    const type = buf.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buf.length) {
      throw new Error(`Truncated PNG chunk '${type}' in ${filePath}`);
    }
    const data = buf.subarray(dataStart, dataEnd);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data.readUInt8(8);
      colorType = data.readUInt8(9);
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
    offset = dataEnd + 4;
  }

  if (bitDepth !== 8 || colorType !== 6) {
    throw new Error(`Expected 8-bit RGBA PNG (${filePath}), got bitDepth=${bitDepth}, colorType=${colorType}`);
  }

  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const bpp = 4;
  const stride = width * bpp;
  const pixels = Buffer.alloc(width * height * bpp);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const rowIn = y * (stride + 1) + 1;
    const rowOut = y * stride;

    for (let x = 0; x < stride; x++) {
      const byte = raw[rowIn + x];
      const a = x >= bpp ? pixels[rowOut + x - bpp] : 0;
      const b = y > 0 ? pixels[rowOut - stride + x] : 0;
      const c = x >= bpp && y > 0 ? pixels[rowOut - stride + x - bpp] : 0;

      let val;
      if (filter === 0) val = byte;
      else if (filter === 1) val = (byte + a) & 0xff;
      else if (filter === 2) val = (byte + b) & 0xff;
      else if (filter === 3) val = (byte + Math.floor((a + b) / 2)) & 0xff;
      else if (filter === 4) val = (byte + paethPredictor(a, b, c)) & 0xff;
      else throw new Error(`Unsupported PNG filter ${filter} in ${filePath}`);

      pixels[rowOut + x] = val;
    }
  }

  return { width, height, pixels, pngBytes: buf };
}

function encodeBmpDibEntry(width, height, rgba) {
  const headerSize = 40;
  const xorSize = width * height * 4;
  const andRowStride = Math.ceil(width / 32) * 4;
  const andSize = andRowStride * height;
  const out = Buffer.alloc(headerSize + xorSize + andSize);

  // BITMAPINFOHEADER
  out.writeUInt32LE(headerSize, 0);
  out.writeInt32LE(width, 4);
  out.writeInt32LE(height * 2, 8); // XOR + AND mask height
  out.writeUInt16LE(1, 12); // planes
  out.writeUInt16LE(32, 14); // 32-bit BGRA
  out.writeUInt32LE(0, 16); // BI_RGB
  out.writeUInt32LE(xorSize + andSize, 20);

  // Bottom-up BGRA scanlines
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = headerSize + y * width * 4;
    for (let x = 0; x < width; x++) {
      const si = srcRow + x * 4;
      const di = dstRow + x * 4;
      out[di] = rgba[si + 2];     // B
      out[di + 1] = rgba[si + 1]; // G
      out[di + 2] = rgba[si];     // R
      out[di + 3] = rgba[si + 3]; // A
    }
  }

  // 1-bpp AND mask fallback for legacy Win32 tools
  const andOffset = headerSize + xorSize;
  for (let y = 0; y < height; y++) {
    const srcRow = (height - 1 - y) * width * 4;
    const dstRow = andOffset + y * andRowStride;
    for (let x = 0; x < width; x++) {
      const alpha = rgba[srcRow + x * 4 + 3];
      if (alpha === 0) {
        out[dstRow + (x >> 3)] |= 1 << (7 - (x & 7));
      }
    }
  }

  return out;
}

function main() {
  const args = process.argv.slice(2);
  if (args.length < 2) {
    console.error('Usage: node scripts/brand/pack-ico.mjs <output.ico> <png1> [<png2> ...]');
    process.exit(1);
  }

  const [outPath, ...pngPaths] = args;
  const entries = pngPaths.map((pngPath) => {
    const { width, height, pixels, pngBytes } = decodeRgbaPng(pngPath);
    if (width !== height) {
      throw new Error(`ICO entry must be square: ${pngPath} (${width}x${height})`);
    }
    const payload = width >= 256 ? pngBytes : encodeBmpDibEntry(width, height, pixels);
    return { width, height, payload };
  });

  const count = entries.length;
  const dirSize = 6 + count * 16;
  const totalPayload = entries.reduce((acc, e) => acc + e.payload.length, 0);
  const ico = Buffer.alloc(dirSize + totalPayload);

  // ICONDIR
  ico.writeUInt16LE(0, 0);     // reserved
  ico.writeUInt16LE(1, 2);     // type = ICO
  ico.writeUInt16LE(count, 4); // count

  let dataOffset = dirSize;
  for (let i = 0; i < count; i++) {
    const entry = entries[i];
    const dirOffset = 6 + i * 16;
    ico.writeUInt8(entry.width >= 256 ? 0 : entry.width, dirOffset);
    ico.writeUInt8(entry.height >= 256 ? 0 : entry.height, dirOffset + 1);
    ico.writeUInt8(0, dirOffset + 2);  // color count
    ico.writeUInt8(0, dirOffset + 3);  // reserved
    ico.writeUInt16LE(1, dirOffset + 4);  // planes
    ico.writeUInt16LE(32, dirOffset + 6); // bpp
    ico.writeUInt32LE(entry.payload.length, dirOffset + 8);
    ico.writeUInt32LE(dataOffset, dirOffset + 12);
    entry.payload.copy(ico, dataOffset);
    dataOffset += entry.payload.length;
  }

  const tmp = `${outPath}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, ico);
  fs.renameSync(tmp, outPath);
}

main();

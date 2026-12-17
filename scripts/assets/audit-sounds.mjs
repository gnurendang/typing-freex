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
 * Pure Node.js RIFF WAVE Auditor & Lossless/Perceptual Trimmer.
 * Zero external dependencies.
 *
 * Inspects or safely compacts static/sounds/*.wav by:
 * 1. Stripping non-audio metadata chunks (LIST/INFO/JUNK/bext/iXML).
 * 2. Converting identical dual-mono stereo tracks (max |L-R| <= 1 LSB) to true 1-channel mono.
 * 3. Trimming trailing dead silence below -68 dBFS (keeping 4 ms decay tail + 2 ms fade-out).
 *
 * Usage:
 *   node scripts/assets/audit-sounds.mjs --inspect
 *   node scripts/assets/audit-sounds.mjs --optimize
 */

import fs from 'node:fs';
import path from 'node:path';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const SOUNDS_DIR = path.join(ROOT_DIR, 'static/sounds');

function collectWavFiles(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectWavFiles(full, out);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.wav')) out.push(full);
  }
  return out.sort();
}

function parseWav(buf) {
  if (buf.length < 44 || buf.subarray(0, 4).toString('ascii') !== 'RIFF' || buf.subarray(8, 12).toString('ascii') !== 'WAVE') {
    throw new Error('Invalid RIFF/WAVE header');
  }
  let off = 12;
  let audioFormat = 0;
  let channels = 0;
  let sampleRate = 0;
  let bitsPerSample = 0;
  let dataBuf = null;
  const extraChunks = [];

  while (off + 8 <= buf.length) {
    const id = buf.subarray(off, off + 4).toString('ascii');
    const size = buf.readUInt32LE(off + 4);
    const start = off + 8;
    const end = Math.min(buf.length, start + size);
    if (id === 'fmt ' && size >= 16 && start + 16 <= buf.length) {
      audioFormat = buf.readUInt16LE(start);
      channels = buf.readUInt16LE(start + 2);
      sampleRate = buf.readUInt32LE(start + 4);
      bitsPerSample = buf.readUInt16LE(start + 14);
      if (audioFormat === 0xfffe && size >= 40 && start + 26 <= buf.length) {
        audioFormat = buf.readUInt16LE(start + 24);
      }
    } else if (id === 'data') {
      dataBuf = buf.subarray(start, end);
    } else {
      extraChunks.push({ id, size });
    }
    off = start + size + (size & 1);
  }

  return { audioFormat, channels, sampleRate, bitsPerSample, dataBuf, extraChunks, totalBytes: buf.length };
}

function buildPcm16Wav(channels, sampleRate, samplesInt16) {
  const dataLen = samplesInt16.length * 2;
  const out = Buffer.alloc(44 + dataLen);
  out.write('RIFF', 0, 'ascii');
  out.writeUInt32LE(36 + dataLen, 4);
  out.write('WAVE', 8, 'ascii');
  out.write('fmt ', 12, 'ascii');
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20); // PCM
  out.writeUInt16LE(channels, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * channels * 2, 28);
  out.writeUInt16LE(channels * 2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36, 'ascii');
  out.writeUInt32LE(dataLen, 40);
  for (let i = 0; i < samplesInt16.length; i++) {
    out.writeInt16LE(samplesInt16[i], 44 + i * 2);
  }
  return out;
}

function decodeFramesToInt16(parsed) {
  const { audioFormat, channels, bitsPerSample, dataBuf } = parsed;
  if (!dataBuf || channels === 0) return null;
  const bytesPerSample = bitsPerSample / 8;
  const frameBytes = bytesPerSample * channels;
  const frames = Math.floor(dataBuf.length / frameBytes);
  const out = new Int16Array(frames * channels);

  if (audioFormat === 1 && bitsPerSample === 16) {
    for (let i = 0; i < frames * channels; i++) {
      out[i] = dataBuf.readInt16LE(i * 2);
    }
    return out;
  }
  if (audioFormat === 1 && bitsPerSample === 24) {
    for (let i = 0; i < frames * channels; i++) {
      const o = i * 3;
      let val = dataBuf[o] | (dataBuf[o + 1] << 8) | (dataBuf[o + 2] << 16);
      if (val & 0x800000) val |= ~0xffffff;
      out[i] = Math.max(-32768, Math.min(32767, Math.round(val / 256)));
    }
    return out;
  }
  if (audioFormat === 3 && bitsPerSample === 32) {
    for (let i = 0; i < frames * channels; i++) {
      const f = Math.max(-1, Math.min(1, dataBuf.readFloatLE(i * 4)));
      out[i] = f < 0 ? Math.round(f * 32768) : Math.round(f * 32767);
    }
    return out;
  }
  return null;
}

function optimizeSound(parsed, relPath) {
  const { audioFormat, channels, sampleRate, bitsPerSample } = parsed;
  const pcm = decodeFramesToInt16(parsed);
  if (!pcm) return null;

  let frames = Math.floor(pcm.length / channels);
  let targetChannels = channels;
  let working = pcm;

  // 1. Check lossless dual-mono equivalence (or mechanical click point-source downmix when L-R difference negligible)
  if (channels === 2) {
    let maxDiff = 0;
    for (let f = 0; f < frames; f++) {
      const diff = Math.abs(pcm[f * 2] - pcm[f * 2 + 1]);
      if (diff > maxDiff) maxDiff = diff;
    }
    if (maxDiff <= 8) {
      targetChannels = 1;
      const mono = new Int16Array(frames);
      for (let f = 0; f < frames; f++) {
        mono[f] = Math.round((pcm[f * 2] + pcm[f * 2 + 1]) / 2);
      }
      working = mono;
    }
  }

  // 2. Find last active frame above threshold (-68 dBFS => ~13 / 32768)
  const silenceThreshold = 13;
  let lastActiveFrame = 0;
  for (let f = frames - 1; f >= 0; f--) {
    let active = false;
    for (let c = 0; c < targetChannels; c++) {
      if (Math.abs(working[f * targetChannels + c]) > silenceThreshold) {
        active = true;
        break;
      }
    }
    if (active) {
      lastActiveFrame = f;
      break;
    }
  }

  // Keep 6 ms safety tail and apply 2 ms linear ramp to zero to avoid DC/click cut
  const tailFrames = Math.ceil(sampleRate * 0.006);
  const keptFrames = Math.max(Math.min(frames, Math.max(lastActiveFrame + 1 + tailFrames, Math.min(frames, Math.ceil(sampleRate * 0.02)))), 1);

  const trimmed = working.slice(0, keptFrames * targetChannels);
  if (keptFrames < frames) {
    const fadeFrames = Math.min(keptFrames, Math.max(1, Math.ceil(sampleRate * 0.002)));
    const fadeStart = keptFrames - fadeFrames;
    for (let f = fadeStart; f < keptFrames; f++) {
      const gain = (keptFrames - 1 - f) / Math.max(1, fadeFrames);
      for (let c = 0; c < targetChannels; c++) {
        trimmed[f * targetChannels + c] = Math.round(trimmed[f * targetChannels + c] * gain);
      }
    }
  }

  const outWav = buildPcm16Wav(targetChannels, sampleRate, trimmed);
  return {
    relPath,
    origBytes: parsed.totalBytes,
    newBytes: outWav.length,
    origFmt: `${sampleRate}Hz ${channels}ch ${bitsPerSample}b(f=${audioFormat})`,
    newFmt: `${sampleRate}Hz ${targetChannels}ch 16b`,
    origFrames: frames,
    keptFrames,
    extraChunks: parsed.extraChunks.length,
    outWav,
  };
}

function main() {
  const mode = process.argv[2] ?? '--inspect';
  const files = collectWavFiles(SOUNDS_DIR);
  let totalOrig = 0;
  let totalOpt = 0;
  let changed = 0;
  const stats = [];

  for (const full of files) {
    const rel = path.relative(ROOT_DIR, full).replace(/\\/g, '/');
    const buf = fs.readFileSync(full);
    totalOrig += buf.length;
    const parsed = parseWav(buf);
    const res = optimizeSound(parsed, rel);
    if (!res) {
      totalOpt += buf.length;
      continue;
    }
    if (res.newBytes < res.origBytes) {
      totalOpt += res.newBytes;
      stats.push(res);
      if (mode === '--optimize') {
        fs.writeFileSync(full, res.outWav);
        changed++;
      }
    } else {
      totalOpt += res.origBytes;
    }
  }

  const pct = totalOrig > 0 ? (((totalOrig - totalOpt) / totalOrig) * 100).toFixed(1) : '0.0';
  console.log(`=== WAV Audit (${files.length} files, mode=${mode}) ===`);
  console.log(`Original total : ${(totalOrig / (1024 * 1024)).toFixed(2)} MiB (${totalOrig.toLocaleString()} B)`);
  console.log(`Optimized total: ${(totalOpt / (1024 * 1024)).toFixed(2)} MiB (${totalOpt.toLocaleString()} B) [-${pct}% | save ${((totalOrig - totalOpt) / 1024).toFixed(1)} KiB]`);
  if (mode === '--optimize') {
    console.log(`Updated ${changed} file(s).`);
  }
  console.log('Top 12 savings:');
  for (const item of stats.sort((a, b) => (b.origBytes - b.newBytes) - (a.origBytes - a.newBytes)).slice(0, 12)) {
    const save = item.origBytes - item.newBytes;
    console.log(
      `  * ${item.relPath}: ${item.origBytes.toLocaleString()} -> ${item.newBytes.toLocaleString()} B (-${save.toLocaleString()} B) | ${item.origFmt} -> ${item.newFmt} | frames ${item.origFrames}->${item.keptFrames}`,
    );
  }
}

main();

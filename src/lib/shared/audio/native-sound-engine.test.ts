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

import { describe, it, expect, vi, beforeEach } from 'vitest';

const invokeMock = vi.fn().mockResolvedValue(undefined);

vi.mock('@tauri-apps/api/core', () => ({
  invoke: invokeMock,
}));

const { NativeSoundEngine } = await import('./native-sound-engine.js');

describe('NativeSoundEngine', () => {
  beforeEach(() => {
    invokeMock.mockClear();
  });

  it('sends asset-resolver bundled IPC or zero-copy raw bytes without duplicate wav_bytes/vol keys', async () => {
    invokeMock.mockImplementation(async (cmd: string) => {
      if (cmd === 'audio_register_bundled_sample') return false;
      return undefined;
    });

    const payload = new Uint8Array([82, 73, 70, 70]).buffer;
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => payload,
    });
    vi.stubGlobal('fetch', fetchMock);

    const engine = new NativeSoundEngine();
    const ok = await engine.preload('click1/1', '/sounds/click1/1.wav');
    expect(ok).toBe(true);

    const bundledCall = invokeMock.mock.calls.find(
      ([cmd]) => cmd === 'audio_register_bundled_sample'
    );
    expect(bundledCall?.[1]).toEqual({
      id: 'click1/1',
      assetPath: '/sounds/click1/1.wav',
    });

    const rawCall = invokeMock.mock.calls.find(
      ([cmd]) => cmd === 'audio_register_sample_raw'
    );
    expect(rawCall).toBeDefined();
    expect(rawCall?.[1]).toBe(payload);
    expect(rawCall?.[2]).toEqual({
      headers: { 'x-sample-id': 'click1/1' },
    });

    engine.play('click1/1', 1.25);
    const playCall = invokeMock.mock.calls.find(([cmd]) => cmd === 'audio_play');
    expect(playCall).toBeDefined();
    expect(playCall?.[1]).toEqual({
      id: 'click1/1',
      volume: 1.25,
    });
    expect(Object.keys(playCall?.[1] as Record<string, unknown>)).not.toContain('vol');

    vi.unstubAllGlobals();
  });

  it('skips HTTP fetch completely when audio_register_bundled_sample resolves directly in Tauri', async () => {
    invokeMock.mockImplementation(async (cmd: string) => {
      if (cmd === 'audio_register_bundled_sample') return true;
      return undefined;
    });
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    const engine = new NativeSoundEngine();
    const ok = await engine.preload('click2/1', '/sounds/click2/1.wav');
    expect(ok).toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  it('playRandom selects only from already-registered variants so no keystrokes are dropped', async () => {
    invokeMock.mockResolvedValue(undefined);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
    });
    vi.stubGlobal('fetch', fetchMock);

    const engine = new NativeSoundEngine();
    await engine.preload('click5/1', '/sounds/click5/1.wav');

    // Even when requesting from a 12-variant pool, only click5/1 is registered so far
    for (let i = 0; i < 10; i++) {
      engine.playRandom('click5', 12, 0.9);
    }

    const playCalls = invokeMock.mock.calls.filter(([cmd]) => cmd === 'audio_play');
    expect(playCalls).toHaveLength(10);
    for (const [, args] of playCalls) {
      expect((args as { id: string }).id).toBe('click5/1');
    }

    vi.unstubAllGlobals();
  });

  it('queues pending play during in-flight buffer registration and flushes once registered', async () => {
    let resolveInvoke!: () => void;
    invokeMock.mockImplementation((cmd: string) => {
      if (cmd === 'audio_register_sample_raw') {
        return new Promise<void>((resolve) => {
          resolveInvoke = resolve;
        });
      }
      return Promise.resolve();
    });

    const engine = new NativeSoundEngine();
    const mockBuffer = {
      numberOfChannels: 2,
      sampleRate: 44100,
      length: 2,
      getChannelData: () => new Float32Array([0.1, -0.1]),
    } as unknown as AudioBuffer;

    engine.registerBuffer('sine/1', mockBuffer);
    engine.play('sine/1', 0.8);

    expect(invokeMock.mock.calls.filter(([cmd]) => cmd === 'audio_play')).toHaveLength(0);

    resolveInvoke();
    await Promise.resolve();
    await Promise.resolve();

    const playCalls = invokeMock.mock.calls.filter(([cmd]) => cmd === 'audio_play');
    expect(playCalls).toHaveLength(1);
    expect(playCalls[0]?.[1]).toEqual({ id: 'sine/1', volume: 0.8 });
  });
});


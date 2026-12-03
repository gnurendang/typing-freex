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

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockEngine = {
  setVolume: vi.fn(),
  getContext: vi.fn(() => null),
  resume: vi.fn(async () => {}),
  has: vi.fn((_id: string) => true),
  play: vi.fn(),
  playRandom: vi.fn(),
  playSequence: vi.fn(),
  clear: vi.fn(),
};

const mockClassicSettings = {
  soundEnabled: false,
  soundVolume: 0.25,
  soundClickPack: 'razer-green',
  soundErrorPack: 'error-damage',
};

vi.mock('#lib/shared/audio/sound-engine.js', () => ({
  getSoundEngine: () => mockEngine,
}));

vi.mock('#lib/modules/settings/stores/settings.store.svelte.js', () => ({
  useSettingsStore: () => mockClassicSettings,
}));

import { useTypingSoundController } from './typing-sound.controller.svelte.js';

describe('typing-sound.controller SoundPlaybackScope isolation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockClassicSettings.soundEnabled = false;
    mockClassicSettings.soundVolume = 0.25;
    mockClassicSettings.soundClickPack = 'razer-green';
    mockClassicSettings.soundErrorPack = 'error-damage';
  });

  afterEach(() => {
    useTypingSoundController().dispose();
  });

  it('pins engine master gain to unity (1.0) so Classic and Learning volumes never multiply', () => {
    useTypingSoundController();
    expect(mockEngine.setVolume).toHaveBeenCalledWith(1.0);
  });

  it('plays Learning Mode click and error packs at Learning volume without reading Classic settings', () => {
    const controller = useTypingSoundController();

    controller.playClick('KeyA', {
      forcePlay: true,
      clickPackId: 'tealios-v2',
      volume: 1.75,
    });

    expect(mockEngine.playRandom).toHaveBeenCalledWith('tealios-v2', 10, 1.75);
    expect(mockClassicSettings.soundClickPack).toBe('razer-green');
    expect(mockClassicSettings.soundVolume).toBe(0.25);

    controller.playError({
      forcePlay: true,
      errorPackId: 'error-square',
      volume: 1.4,
    });

    expect(mockEngine.playRandom).toHaveBeenCalledWith('error-square', 1, 1.4);
    expect(mockClassicSettings.soundErrorPack).toBe('error-damage');
  });

  it('respects Classic soundEnabled guard when called without scope override', () => {
    const controller = useTypingSoundController();

    controller.playClick('KeyA');
    controller.playError();
    expect(mockEngine.playRandom).not.toHaveBeenCalled();

    mockClassicSettings.soundEnabled = true;
    controller.playClick('KeyA');
    expect(mockEngine.playRandom).toHaveBeenCalledWith('razer-green', 10, 0.25);
  });

  it('forwards volumeOverride on previewClickPack and previewErrorPack cleanly', () => {
    const controller = useTypingSoundController();

    controller.previewClickPack('trust-gxt', 1.9);
    controller.previewErrorPack('error-triangle', 0.65);

    expect(mockEngine.playRandom).toHaveBeenNthCalledWith(1, 'trust-gxt', 10, 1.9);
    expect(mockEngine.playRandom).toHaveBeenNthCalledWith(2, 'error-triangle', 1, 0.65);
  });
});


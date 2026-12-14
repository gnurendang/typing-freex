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

import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { tick } from 'svelte';
import {
  CARET_FALLBACK_WIDTH_PX,
  CARET_MIN_HEIGHT_PX,
  DEFAULT_CLASSIC_SMOOTH_CARET,
} from '@/core/caret';
import { settingsApi } from '@/core/ipc/client';
import type { WordState } from '@/core/typing-engine';
import { EMPTY_DRILL_DENSITY, getCurriculumChapters, resolveStageTypography } from '@/core/learning';
import { ensureLearningLocalesRegistered } from '#lib/modules/modes/learning/logic/learning-locales.js';
import { parseLearningSmoothCaretSpeed } from '#lib/modules/modes/learning/logic/learning-settings-codec.js';
import { DEFAULT_LEARNING_SETTINGS } from '#lib/modules/modes/learning/logic/learning-settings-defaults.js';
import {
  computeOffsetRelativeToAncestor,
  resolveWordStripCaretBox,
} from '#lib/modules/modes/learning/logic/word-strip-caret-layout.js';
import { useLearningSettingsStore } from '#lib/modules/modes/learning/stores/learning-settings.store.svelte.js';
import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
import StageWordSentencePractice from '#lib/modules/modes/learning/components/StageWordSentencePractice.svelte';
import LearningArenaSettingsSection from '#lib/modules/modes/learning/components/settings/LearningArenaSettingsSection.svelte';
import LearningDeckQuickSettings from '#lib/modules/modes/learning/components/LearningDeckQuickSettings.svelte';

const ROOT_DIR = process.cwd();

function makeWords(words: string[]): WordState[] {
  return words.map((target) => ({
    target,
    chars: Array.from(target).map((ch) => ({ char: ch, status: 'untyped' as const })),
    extraChars: [],
    isCompleted: false,
    hasError: false,
  }));
}

describe('Learning Word-Strip Caret Layout (Pure Headless)', () => {
  it('computes viewport-relative coordinates cleanly and guards non-finite or zero sizes', () => {
    expect(resolveWordStripCaretBox(48, 22, 16, 30)).toEqual({
      caretX: 48,
      caretY: 22,
      caretW: 16,
      caretH: 30,
    });

    expect(resolveWordStripCaretBox(Number.NaN, Number.POSITIVE_INFINITY, 0, 0)).toEqual({
      caretX: 0,
      caretY: 0,
      caretW: CARET_FALLBACK_WIDTH_PX,
      caretH: CARET_MIN_HEIGHT_PX,
    });
  });

  it('sums offsetParent chains immune to transform animations', () => {
    expect(computeOffsetRelativeToAncestor([])).toEqual({
      caretX: 0,
      caretY: 0,
      caretW: CARET_FALLBACK_WIDTH_PX,
      caretH: CARET_MIN_HEIGHT_PX,
    });

    expect(
      computeOffsetRelativeToAncestor([
        { offsetLeft: 6, offsetTop: 4, offsetWidth: 14, offsetHeight: 28 },
        { offsetLeft: 20, offsetTop: 12, offsetWidth: 64, offsetHeight: 42 },
        { offsetLeft: 100, offsetTop: 8, offsetWidth: 80, offsetHeight: 48 },
      ]),
    ).toEqual({
      caretX: 126,
      caretY: 24,
      caretW: 14,
      caretH: 28,
    });
  });
});

describe('Learning Smooth Caret Codec, Store & Cross-Mode Isolation', () => {
  beforeEach(async () => {
    localStorage.clear();
    await useLearningSettingsStore().resetLearningSettingsToDefault();
  });

  it('defaults Learning smoothCaret to medium (1:1 Monkeytype) and migrates legacy booleans', async () => {
    expect(DEFAULT_LEARNING_SETTINGS.smoothCaret).toBe(DEFAULT_CLASSIC_SMOOTH_CARET);
    expect(DEFAULT_LEARNING_SETTINGS.smoothCaret).toBe('medium');

    expect(parseLearningSmoothCaretSpeed('off')).toBe('off');
    expect(parseLearningSmoothCaretSpeed('slow')).toBe('slow');
    expect(parseLearningSmoothCaretSpeed('MEDIUM')).toBe('medium');
    expect(parseLearningSmoothCaretSpeed('fast')).toBe('fast');
    expect(parseLearningSmoothCaretSpeed('true')).toBe('medium');
    expect(parseLearningSmoothCaretSpeed('false')).toBe('off');
    expect(parseLearningSmoothCaretSpeed('invalid')).toBeNull();
    expect(parseLearningSmoothCaretSpeed(null)).toBeNull();

    const learningStore = useLearningSettingsStore();
    const getSpy = vi.spyOn(settingsApi, 'get');

    getSpy.mockResolvedValueOnce({ 'learning.pref.smooth_caret': 'true' });
    await learningStore.loadLearningSettings(true);
    expect(learningStore.smoothCaret).toBe('medium');

    getSpy.mockResolvedValueOnce({ 'learning.pref.smooth_caret': 'false' });
    await learningStore.loadLearningSettings(true);
    expect(learningStore.smoothCaret).toBe('off');

    getSpy.mockResolvedValueOnce({ 'learning.pref.smooth_caret': 'fast' });
    await learningStore.loadLearningSettings(true);
    expect(learningStore.smoothCaret).toBe('fast');

    localStorage.clear();
    getSpy.mockResolvedValueOnce({});
    await learningStore.loadLearningSettings(true);
    expect(learningStore.smoothCaret).toBe('medium');

    getSpy.mockRestore();
  });

  it('cycles speeds on learning.pref.smooth_caret and remains 100% isolated from Classic settings', async () => {
    const learningStore = useLearningSettingsStore();
    const classicStore = useSettingsStore();

    classicStore.resetSettingsState();
    await learningStore.resetLearningSettingsToDefault();

    expect(learningStore.smoothCaret).toBe('medium');
    expect(classicStore.smoothCaret).toBe('medium');

    await learningStore.setSmoothCaret('slow');
    expect(learningStore.smoothCaret).toBe('slow');
    expect(classicStore.smoothCaret).toBe('medium');

    classicStore.smoothCaret = 'off';
    expect(classicStore.smoothCaret).toBe('off');
    expect(learningStore.smoothCaret).toBe('slow');

    await learningStore.cycleSmoothCaret();
    expect(learningStore.smoothCaret).toBe('medium');
    await learningStore.cycleSmoothCaret();
    expect(learningStore.smoothCaret).toBe('fast');
    await learningStore.cycleSmoothCaret();
    expect(learningStore.smoothCaret).toBe('off');
  });
});

describe('Learning StageWordSentencePractice, Settings & QuickSettings UI', () => {
  const firstChapter = getCurriculumChapters()[0]!;
  const wordLevel = firstChapter.levels[1] ?? firstChapter.levels[0]!;
  const wordSub = wordLevel.subLevels[0]!;
  const wordStripTypography = resolveStageTypography({
    level: wordLevel,
    subLevel: wordSub,
    displayMode: 'word_strip',
    density: EMPTY_DRILL_DENSITY,
    hasVisualGuide: true,
  });
  const sentenceTypography = resolveStageTypography({
    level: wordLevel,
    subLevel: wordSub,
    displayMode: 'sentence_stage',
    density: EMPTY_DRILL_DENSITY,
    hasVisualGuide: true,
  });

  beforeAll(async () => {
    await ensureLearningLocalesRegistered();
  });

  beforeEach(async () => {
    cleanup();
    localStorage.clear();
    await useLearningSettingsStore().resetLearningSettingsToDefault();
  });

  it('renders GPU Caret inside word_strip stage for letters and space target', async () => {
    const words = makeWords(['fall', 'lad']);
    const { container, rerender } = render(StageWordSentencePractice, {
      props: {
        displayMode: 'word_strip',
        words,
        currentWordIndex: 0,
        currentCharIndex: 0,
        engineState: 'Idle',
        showStartTypingCallout: true,
        lastMistypedChar: null,
        errorFlashSeq: 0,
        caretStyle: 'line',
        smoothCaret: 'medium',
        resetKey: 1,
        typography: wordStripTypography,
      },
    });

    await tick();
    const caretEl = container.querySelector('[data-caret-smooth]') as HTMLElement | null;
    expect(caretEl).toBeTruthy();
    expect(caretEl?.getAttribute('data-caret-smooth')).toBe('medium');
    expect(caretEl?.getAttribute('data-caret-style')).toBe('line');
    expect(container.querySelector('[data-ws-target="0:0"]')).toBeTruthy();
    expect(container.querySelector('[data-ws-target="0:space"]')).toBeTruthy();

    await rerender({
      displayMode: 'word_strip',
      words,
      currentWordIndex: 0,
      currentCharIndex: 4,
      engineState: 'Running',
      showStartTypingCallout: false,
      lastMistypedChar: null,
      errorFlashSeq: 0,
      caretStyle: 'block',
      smoothCaret: 'fast',
      resetKey: 1,
      typography: wordStripTypography,
    });

    await tick();
    expect(caretEl?.getAttribute('data-caret-smooth')).toBe('fast');
    expect(caretEl?.getAttribute('data-caret-style')).toBe('block');
    expect(caretEl?.classList.contains('hidden')).toBe(false);
  });

  it('forwards SmoothCaretSpeed and resetKey cleanly to WordStream in sentence_stage', async () => {
    const { container } = render(StageWordSentencePractice, {
      props: {
        displayMode: 'sentence_stage',
        words: makeWords(['alpha', 'beta']),
        currentWordIndex: 0,
        currentCharIndex: 0,
        engineState: 'Idle',
        showStartTypingCallout: true,
        lastMistypedChar: null,
        errorFlashSeq: 0,
        caretStyle: 'underline',
        smoothCaret: 'slow',
        resetKey: 3,
        typography: sentenceTypography,
      },
    });

    await tick();
    const caretEl = container.querySelector('[data-caret-smooth]') as HTMLElement | null;
    expect(caretEl).toBeTruthy();
    expect(caretEl?.getAttribute('data-caret-smooth')).toBe('slow');
    expect(caretEl?.getAttribute('data-caret-style')).toBe('underline');
  });

  it('renders 4 Smooth Caret speed options in LearningArenaSettingsSection & LearningDeckQuickSettings', async () => {
    const onupdate = vi.fn();
    const { getByRole, unmount } = render(LearningArenaSettingsSection, {
      props: { onupdate },
    });

    await fireEvent.click(getByRole('button', { name: 'Slow' }));
    expect(onupdate).toHaveBeenCalledWith('learning.pref.smooth_caret', 'slow');

    await fireEvent.click(getByRole('button', { name: 'Fast' }));
    expect(onupdate).toHaveBeenCalledWith('learning.pref.smooth_caret', 'fast');
    unmount();

    const quick = render(LearningDeckQuickSettings, {
      props: { isTypingActive: false },
    });
    const toggleBtn = quick.getByRole('button', { name: /Customize keyboard and hands/i });
    await fireEvent.click(toggleBtn);
    await tick();

    const fastBtn = quick.getByRole('button', { name: 'Fast' });
    await fireEvent.click(fastBtn);
    await tick();
    expect(useLearningSettingsStore().smoothCaret).toBe('fast');
  });
});

describe('UNIX Boundary & Cross-Mode Isolation Guards (Learning Smooth Caret)', () => {
  it('keeps word-strip-caret-layout and learning-settings-codec free of Svelte, DOM, and store imports', () => {
    const files = [
      'src/lib/modules/modes/learning/logic/word-strip-caret-layout.ts',
      'src/lib/modules/modes/learning/logic/learning-settings-codec.ts',
      'src/lib/modules/modes/learning/logic/learning-settings-defaults.ts',
    ];

    for (const rel of files) {
      const raw = readFileSync(resolve(ROOT_DIR, rel), 'utf-8');
      const stripped = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*/g, '');
      expect(stripped).not.toMatch(/from\s+["']svelte/);
      expect(stripped).not.toMatch(/from\s+["']#lib\/.*stores/);
      expect(stripped).not.toMatch(/\b(window|document|HTMLElement)\b/);
      expect(stripped).not.toContain('modes/classic');
      expect(stripped).not.toContain('test.smooth_caret');
    }
  });
});

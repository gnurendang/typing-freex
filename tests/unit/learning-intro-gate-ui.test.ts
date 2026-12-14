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

import { cleanup, fireEvent, render } from '@testing-library/svelte';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  advanceIntroGateOnKey,
  createInitialIntroGateState,
  EMPTY_DRILL_DENSITY,
  getCurriculumChapters,
  resolveStageTypography,
  type IntroGateState,
} from '@/core/learning';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import { ensureLearningLocalesRegistered } from '#lib/modules/modes/learning/logic/learning-locales.js';
import {
  buildIntroGateCardViewModel,
  resolveIntroGateKeyLabel,
} from '#lib/modules/modes/learning/logic/intro-gate-presenter.js';
import StageIntroGateCard from '#lib/modules/modes/learning/components/StageIntroGateCard.svelte';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function assertIntroGateAntiSlop(source: string, filePath: string) {
  expect(source, `${filePath} must not contain bg-status-green/`).not.toContain('bg-status-green/');
  expect(source, `${filePath} must not contain border-status-green/`).not.toContain(
    'border-status-green/',
  );
  expect(source, `${filePath} must not contain text-status-green`).not.toContain(
    'text-status-green',
  );
  expect(source, `${filePath} must not contain text-3xs`).not.toContain('text-3xs');
  expect(source, `${filePath} must not contain text-2xs`).not.toContain('text-2xs');
  expect(source, `${filePath} must not contain text-xs`).not.toMatch(/\btext-xs\b/);
  expect(source, `${filePath} must not contain text-[10px]`).not.toContain('text-[10px]');
  expect(source, `${filePath} must not contain text-[11px]`).not.toContain('text-[11px]');
  expect(source, `${filePath} must not contain uppercase tracking-wider`).not.toContain(
    'uppercase tracking-wider',
  );
  expect(source, `${filePath} must not contain uppercase tracking-widest`).not.toContain(
    'uppercase tracking-widest',
  );
  expect(source, `${filePath} must not contain transition-all`).not.toContain('transition-all');
  expect(source, `${filePath} must not contain backdrop-blur-`).not.toContain('backdrop-blur-');
  expect(source, `${filePath} must not contain bg-gradient-to-`).not.toContain('bg-gradient-to-');
  expect(source, `${filePath} must not contain hardcoded hex colors`).not.toMatch(
    /#[0-9a-fA-F]{6}\b/,
  );
  expect(source, `${filePath} must not contain bg-ios- or text-ios-`).not.toMatch(
    /(bg|text|border)-ios-/,
  );

  if (filePath.endsWith('.svelte') && source.includes('</script>')) {
    const templatePart = source.slice(source.indexOf('</script>'));
    expect(templatePart, `${filePath} template must not contain em-dash`).not.toContain('—');
  }
}

describe('Learning Mode Intro Gate 5-Stage UNIX Pipeline', () => {
  const i18n = useI18n();
  const chapters = getCurriculumChapters();
  const firstChapter = chapters[0]!;
  const firstLevel = firstChapter.levels[0]!;
  const firstSub = firstLevel.subLevels[0]!;
  const examLevel = firstChapter.levels[firstChapter.levels.length - 1]!;
  const examSub = examLevel.subLevels[examLevel.subLevels.length - 1]!;

  const sampleTypography = resolveStageTypography({
    level: firstLevel,
    subLevel: firstSub,
    displayMode: 'tile_boxes',
    density: EMPTY_DRILL_DENSITY,
    hasVisualGuide: true,
  });

  beforeAll(async () => {
    await ensureLearningLocalesRegistered();
  });

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('projects IntroGateState cleanly across hidden, discover_key, found_confirm, and stage_briefing', () => {
    const labels = { spaceKeyLabel: 'Spasi', enterKeyLabel: 'Enter' };

    const noneState = createInitialIntroGateState({
      level: firstLevel,
      subLevel: firstSub,
      policy: 'off',
    });
    expect(buildIntroGateCardViewModel(noneState, labels)).toEqual({ phase: 'hidden' });

    const discoverState = createInitialIntroGateState({
      level: firstLevel,
      subLevel: firstSub,
      policy: 'typing_com_standard',
    });
    expect(discoverState.phase).toBe('discover_key');

    const mistyped = advanceIntroGateOnKey(discoverState, 'g', 'KeyG').nextState;
    const discoverVm = buildIntroGateCardViewModel(mistyped, labels);
    expect(discoverVm.phase).toBe('discover_key');
    if (discoverVm.phase === 'discover_key') {
      expect(discoverVm.keyLabel).toBe('F');
      expect(discoverVm.mistypedHintKey).toBe('learning.stageInstruction.introGate.wrongKeyHint');
      expect(discoverVm.mistypedHintParams).toEqual({ pressed: 'G', expected: 'F' });
    }

    const foundState = advanceIntroGateOnKey(discoverState, 'f', 'KeyF').nextState;
    const foundVm = buildIntroGateCardViewModel(foundState, labels);
    expect(foundVm.phase).toBe('found_confirm');
    if (foundVm.phase === 'found_confirm') {
      expect(foundVm.headingKey).toBe('learning.stageInstruction.introGate.youFoundIt');
      expect(foundVm.keyLabel).toBe('F');
      expect(foundVm.rememberParams).toEqual({ key: 'F' });
      expect(foundVm.confirmAction.enterKeyLabelKey).toBe('learning.stageInstruction.enterKeyLabel');
    }

    const briefingState = createInitialIntroGateState({
      level: examLevel,
      subLevel: examSub,
      policy: 'typing_com_standard',
    });
    const briefingVm = buildIntroGateCardViewModel(briefingState, labels);
    expect(briefingVm.phase).toBe('stage_briefing');

    const spaceHintState: Pick<IntroGateState, 'isSpaceTarget' | 'isEnterTarget' | 'keyLabel'> = {
      isSpaceTarget: true,
      isEnterTarget: false,
      keyLabel: 'Space',
    };
    expect(resolveIntroGateKeyLabel(spaceHintState, labels)).toBe('Spasi');
  });

  it('renders clean typographic found_confirm header without green AI-slop pill and triggers onconfirm', async () => {
    const discoverState = createInitialIntroGateState({
      level: firstLevel,
      subLevel: firstSub,
      policy: 'typing_com_standard',
    });
    const foundState = advanceIntroGateOnKey(discoverState, 'f', 'KeyF').nextState;
    const onconfirm = vi.fn();

    const { container, getByRole } = render(StageIntroGateCard, {
      props: {
        introGate: foundState,
        typography: sampleTypography,
        onconfirm,
      },
    });

    const heading = getByRole('heading', { level: 2 });
    expect(heading.textContent).toContain('You Found It!');
    expect(heading.textContent).toContain('F');
    expect(container.querySelector('.rounded-full')).toBeNull();
    expect(container.innerHTML).not.toContain('status-green');

    const button = getByRole('button');
    expect(button.className).toContain('min-h-[44px]');
    await fireEvent.click(button);
    expect(onconfirm).toHaveBeenCalledTimes(1);
  });

  it('renders Indonesian locale and clean stage_briefing heading without ALL CAPS kicker', () => {
    i18n.setLocale('id');
    const discoverState = createInitialIntroGateState({
      level: firstLevel,
      subLevel: firstSub,
      policy: 'typing_com_standard',
    });
    const foundState = advanceIntroGateOnKey(discoverState, 'f', 'KeyF').nextState;

    const firstRender = render(StageIntroGateCard, {
      props: {
        introGate: foundState,
        typography: sampleTypography,
        onconfirm: vi.fn(),
      },
    });
    expect(firstRender.getByRole('heading', { level: 2 }).textContent).toContain(
      'Anda Menemukannya!',
    );
    cleanup();

    const briefingState = createInitialIntroGateState({
      level: examLevel,
      subLevel: examSub,
      policy: 'typing_com_standard',
    });
    const secondRender = render(StageIntroGateCard, {
      props: {
        introGate: briefingState,
        typography: sampleTypography,
        onconfirm: vi.fn(),
      },
    });
    const briefingHeading = secondRender.getByRole('heading', { level: 2 });
    expect(briefingHeading.textContent).toContain('Siap Ujian!');
    expect(briefingHeading.className).not.toContain('uppercase');
  });

  it('enforces strict anti-AI-slop, pure presenter separation, and zero store leakage across Intro Gate pipeline', () => {
    const svelteFiles = [
      'src/lib/modules/modes/learning/components/StageIntroGateCard.svelte',
      'src/lib/modules/modes/learning/components/intro-gate/IntroGateConfirmAction.svelte',
      'src/lib/modules/modes/learning/components/intro-gate/IntroGateDiscoverPhase.svelte',
      'src/lib/modules/modes/learning/components/intro-gate/IntroGateFoundConfirmPhase.svelte',
      'src/lib/modules/modes/learning/components/intro-gate/IntroGateBriefingPhase.svelte',
    ];

    for (const relPath of svelteFiles) {
      const source = readRepoFile(relPath);
      assertIntroGateAntiSlop(source, relPath);
      expect(source, `${relPath} must stay a pure $props() leaf without store imports`).not.toMatch(
        /\.store\./,
      );
      expect(source, `${relPath} must not render <AppBadge>`).not.toContain('AppBadge');
    }

    const presenterSource = readRepoFile(
      'src/lib/modules/modes/learning/logic/intro-gate-presenter.ts',
    );
    assertIntroGateAntiSlop(
      presenterSource,
      'src/lib/modules/modes/learning/logic/intro-gate-presenter.ts',
    );
    expect(presenterSource).not.toMatch(/from\s+['"]svelte/);
    expect(presenterSource).not.toMatch(/from\s+['"]#lib/);
    expect(presenterSource).not.toMatch(/\b(window|document|HTMLElement)\b/);
  });
});

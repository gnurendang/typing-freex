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
import type {
  LearningCertificateDto,
  LearningKeyMasteryDto,
  LearningProgressDto,
} from '@/core/ipc/contracts';
import {
  buildTypingMeterSnapshot,
  getCurriculumChapters,
  type ChapterCertificateEvaluation,
  type ChapterProgressSummary,
  type LevelSubLevelSummary,
} from '@/core/learning';
import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
import { ensureLearningLocalesRegistered } from '#lib/modules/modes/learning/logic/learning-locales.js';
import { buildChapterSidebarItemViewModels } from '#lib/modules/modes/learning/logic/curriculum-sidebar-presenter.js';
import { buildChapterHeroViewModel } from '#lib/modules/modes/learning/logic/chapter-hero-presenter.js';
import {
  buildFingerChartViewModels,
  buildRowZoneViewModels,
  buildTypingMeterLegendItems,
  buildTypingMeterOverviewViewModel,
} from '#lib/modules/modes/learning/logic/typing-meter-presenter.js';
import {
  buildCertificateChapterGroups,
  buildCertificateLegendViewModels,
  buildCertificateMiniCardViewModel,
  resolveCertificateUpgradeGuidance,
  resolveSupersedingCertificateTier,
} from '#lib/modules/modes/learning/logic/certificate-presenter.js';
import ChapterSidebar from '#lib/modules/modes/learning/components/ChapterSidebar.svelte';
import ChapterHeroCard from '#lib/modules/modes/learning/components/ChapterHeroCard.svelte';
import LevelLessonCard from '#lib/modules/modes/learning/components/LevelLessonCard.svelte';
import SubLevelStepper from '#lib/modules/modes/learning/components/SubLevelStepper.svelte';
import TypingMeterView from '#lib/modules/modes/learning/components/typing-meter/TypingMeterView.svelte';
import CertificatesGalleryView from '#lib/modules/modes/learning/components/CertificatesGalleryView.svelte';
import CertificateDocument from '#lib/modules/modes/learning/components/CertificateDocument.svelte';

const ROOT_DIR = path.resolve(import.meta.dirname, '../..');

function readRepoFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function assertAntiSlopSource(source: string, filePath: string) {
  expect(source, `${filePath} must not contain text-3xs`).not.toContain('text-3xs');
  expect(source, `${filePath} must not contain text-2xs`).not.toContain('text-2xs');
  expect(source, `${filePath} must not contain text-[10px]`).not.toContain('text-[10px]');
  expect(source, `${filePath} must not contain text-[11px]`).not.toContain('text-[11px]');
  expect(source, `${filePath} must not contain uppercase tracking-wider`).not.toContain('uppercase tracking-wider');
  expect(source, `${filePath} must not contain uppercase tracking-widest`).not.toContain('uppercase tracking-widest');
  expect(source, `${filePath} must not contain transition-all`).not.toContain('transition-all');
  expect(source, `${filePath} must not contain transition-[width]`).not.toContain('transition-[width]');
  expect(source, `${filePath} must not contain backdrop-blur-`).not.toContain('backdrop-blur-');
  expect(source, `${filePath} must not contain bg-gradient-to-`).not.toContain('bg-gradient-to-');
  expect(source, `${filePath} must not contain new Date().toLocaleDateString`).not.toContain('new Date().toLocaleDateString');
  expect(source, `${filePath} must not contain hardcoded hex colors`).not.toMatch(/#[0-9a-fA-F]{6}\b/);
  expect(source, `${filePath} must not contain bg-ios- or text-ios-`).not.toMatch(/(bg|text|border)-ios-/);
}

const SAMPLE_CERT: LearningCertificateDto = {
  certificate_id: 'cert-abcd-1234',
  chapter_id: 'ch01_home_row',
  language: 'universal',
  tier: 'gold',
  wpm: 48,
  accuracy: 97.4,
  consistency: 91.2,
  issued_at: '2026-12-07T10:00:00Z',
};

const SAMPLE_CERT_EVAL: ChapterCertificateEvaluation = {
  chapterId: 'ch01_home_row',
  eligible: true,
  tier: 'gold',
  earnedStars: 140,
  maxStars: 204,
  starPct: 69,
  completedLevels: 7,
  totalLevels: 7,
  completedSubLevels: 68,
  totalSubLevels: 68,
  avgWpm: 48,
  avgAccuracy: 97.4,
  avgConsistency: 91.2,
  nextTier: 'distinction',
  starsNeededForNextTier: 64,
};

const SAMPLE_KEY_MASTERY: Readonly<Record<string, LearningKeyMasteryDto>> = {
  f: {
    language: 'en',
    key_char: 'f',
    total_attempts: 120,
    correct_attempts: 116,
    total_latency_ms: 17040,
    mastery_score: 91,
    updated_at: '2026-12-07T09:00:00Z',
  },
  j: {
    language: 'en',
    key_char: 'j',
    total_attempts: 90,
    correct_attempts: 84,
    total_latency_ms: 14850,
    mastery_score: 84,
    updated_at: '2026-12-07T09:00:00Z',
  },
  q: {
    language: 'en',
    key_char: 'q',
    total_attempts: 25,
    correct_attempts: 18,
    total_latency_ms: 8500,
    mastery_score: 48,
    updated_at: '2026-12-07T09:00:00Z',
  },
};

describe('Learning Curriculum, TypingMeter & Certificates UNIX Pipeline', () => {
  const i18n = useI18n();
  const chapters = getCurriculumChapters();
  const firstChapter = chapters[0]!;
  const firstLevel = firstChapter.levels[0]!;

  beforeAll(async () => {
    await ensureLearningLocalesRegistered();
  });

  afterEach(() => {
    cleanup();
    i18n.setLocale('en');
  });

  it('projects sidebar, hero, TypingMeter, and certificate view-models deterministically', () => {
    const summaries: ChapterProgressSummary[] = [
      {
        chapterId: firstChapter.id,
        totalLevels: firstChapter.levels.length,
        completedLevels: 2,
        totalSubLevels: 40,
        completedSubLevels: 15,
        earnedStars: 40,
        maxStars: 120,
        isUnlocked: true,
        isCompleted: false,
        hasCertificate: false,
      },
    ];

    const sidebarItems = buildChapterSidebarItemViewModels({
      chapters,
      summaries,
      selectedChapterId: firstChapter.id,
      freeExploreEnabled: false,
    });
    expect(sidebarItems[0]?.orderLabel).toBe('01');
    expect(sidebarItems[0]?.isSelected).toBe(true);
    expect(sidebarItems[0]?.progressScale).toBeCloseTo(40 / 120, 4);

    const heroVm = buildChapterHeroViewModel({
      chapter: firstChapter,
      chapterSummary: summaries[0]!,
    });
    expect(heroVm.earnedStars).toBe(40);
    expect(heroVm.maxStars).toBe(120);
    expect(heroVm.starCompletionScale).toBeCloseTo(40 / 120, 4);

    const snapshot = buildTypingMeterSnapshot(SAMPLE_KEY_MASTERY);
    const overviewVm = buildTypingMeterOverviewViewModel(snapshot.overview, 'cpm');
    expect(overviewVm.kpis).toHaveLength(4);
    expect(overviewVm.tiers).toHaveLength(4);
    expect(overviewVm.kpis[1]?.subtextKey).toBe('unit.cpm');

    const fingerVm = buildFingerChartViewModels(snapshot.fingers, snapshot.overview.handBalance);
    expect(fingerVm.columns).toHaveLength(9);
    expect(fingerVm.hands).toHaveLength(2);

    const rowVm = buildRowZoneViewModels(snapshot.rowZones, 'wpm', 'WPM');
    expect(rowVm).toHaveLength(4);
    expect(buildTypingMeterLegendItems('latency')).toHaveLength(3);

    const legend = buildCertificateLegendViewModels([SAMPLE_CERT]);
    expect(legend.map((l) => l.tier)).toEqual(['silver', 'gold', 'distinction']);
    expect(legend[1]?.count).toBe(1);

    expect(resolveCertificateUpgradeGuidance('distinction', SAMPLE_CERT_EVAL).kind).toBe('max_tier');
    expect(resolveCertificateUpgradeGuidance('gold', SAMPLE_CERT_EVAL)).toEqual({
      kind: 'upgrade_distinction',
      starsNeeded: 64,
    });

    const miniVm = buildCertificateMiniCardViewModel({
      cert: SAMPLE_CERT,
      chapter: firstChapter,
      evalData: SAMPLE_CERT_EVAL,
      speedUnit: 'cpm',
    });
    expect(miniVm.speedValue).toBe(240);
    expect(miniVm.serial).toBe('TFX-CERT-ABCD');
  });

  it('renders Curriculum Sidebar, Hero, 1-col LevelLessonCard, and on-demand SubLevelStepper tooltips', async () => {
    const onSelectChapter = vi.fn();
    const { container: sidebarContainer } = render(ChapterSidebar, {
      props: {
        chapters,
        summaries: [],
        selectedChapterId: firstChapter.id,
        freeExploreEnabled: false,
        onselectchapter: onSelectChapter,
        ontogglefreeexplore: vi.fn(),
      },
    });
    expect(sidebarContainer.textContent).toContain('Home Row Foundation');
    expect(sidebarContainer.querySelectorAll('[role="option"]').length).toBe(chapters.length);

    const { container: heroContainer } = render(ChapterHeroCard, {
      props: {
        chapter: firstChapter,
        chapterSummary: null,
        chapterLanguage: 'en',
        languageOptions: [{ value: 'en', label: 'English' }],
        freeExploreEnabled: false,
        nextLevelInChapter: firstLevel,
        chapterCertificate: SAMPLE_CERT,
        onchapterlanguagechange: vi.fn(),
        onstartlevel: vi.fn(),
        onopencertificate: vi.fn(),
      },
    });
    expect(heroContainer.querySelector('h1')).not.toBeNull();
    expect(heroContainer.querySelectorAll('.badge').length).toBe(0);

    const subSummary: LevelSubLevelSummary = {
      levelId: firstLevel.id,
      totalSubLevels: firstLevel.subLevels.length,
      completedSubLevels: firstLevel.subLevels.length,
      earnedSubLevelStars: firstLevel.subLevels.length * 3 - 1,
      maxSubLevelStars: firstLevel.subLevels.length * 3,
      rollupStars: 2,
      isCompleted: true,
      nextRecommendedSubLevelId: null,
    };
    const subProgress: Record<string, LearningProgressDto> = {};
    for (const sub of firstLevel.subLevels) {
      subProgress[sub.id] = {
        language: 'universal',
        chapter_id: firstChapter.id,
        level_id: sub.id,
        stars: 2,
        best_wpm: 35,
        best_accuracy: 96,
        best_consistency: 90,
        attempts_count: 1,
        completed_count: 1,
        total_time_seconds: 20,
        first_completed_at: '2026-12-07T08:00:00Z',
        last_played_at: '2026-12-07T08:00:00Z',
      };
    }

    const { container: cardContainer } = render(LevelLessonCard, {
      props: {
        level: firstLevel,
        progress: undefined,
        subSummary,
        isUnlocked: true,
        isRecommended: true,
        freeExploreEnabled: false,
        levelLanguage: 'en',
        languageOptions: [{ value: 'en', label: 'English' }],
        subLevelProgressById: subProgress,
        subLevelUnlockMap: { [firstLevel.subLevels[0]!.id]: true },
        onlevellanguagechange: vi.fn(),
        onstartlevel: vi.fn(),
        onstartsublevel: vi.fn(),
      },
    });
    expect(cardContainer.querySelectorAll('.badge').length).toBe(0);
    expect(cardContainer.textContent).toContain(`${subSummary.earnedSubLevelStars}/${subSummary.maxSubLevelStars}`);

    const { container: stepperContainer } = render(SubLevelStepper, {
      props: {
        subLevels: firstLevel.subLevels,
        levelTitle: 'Index Anchors: F & J',
        subLevelProgressById: subProgress,
        subLevelUnlockMap: { [firstLevel.subLevels[0]!.id]: true },
        freeExploreEnabled: false,
        variant: 'card',
      },
    });
    expect(stepperContainer.querySelectorAll('[role="tooltip"]').length).toBe(0);
    const firstStepBtn = stepperContainer.querySelector('button');
    expect(firstStepBtn).not.toBeNull();
    await fireEvent.focus(firstStepBtn!);
    expect(stepperContainer.querySelectorAll('[role="tooltip"]').length).toBe(1);
  });

  it('renders TypingMeterView with masthead, cross-filters, and delegated key inspector', async () => {
    const { container } = render(TypingMeterView, {
      props: {
        keyMasteryByChar: SAMPLE_KEY_MASTERY,
        chapters,
        levelUnlockMap: { [firstLevel.id]: true },
        freeExploreEnabled: false,
        speedUnit: 'wpm',
        onopenlesson: vi.fn(),
        oninspectchapter: vi.fn(),
      },
    });

    expect(container.querySelector('h1')?.textContent).toContain('TypingMeter Diagnostics');
    expect(container.querySelectorAll('.badge').length).toBe(0);

    const fKeyBtn = container.querySelector('button[data-cell-id="f"]');
    expect(fKeyBtn).not.toBeNull();
    await fireEvent.click(fKeyBtn!);
    expect(container.textContent).toContain('Mastered');
    expect(container.textContent).toContain('142ms');
  });

  it('renders CertificatesGalleryView and 16:9 CertificateDocument without truncation or sub-13px slop', () => {
    const { container: galleryContainer } = render(CertificatesGalleryView, {
      props: {
        certificates: [SAMPLE_CERT],
        chapters,
        resolveLanguageLabel: (code) => code,
        resolveChapterEvaluation: () => SAMPLE_CERT_EVAL,
        speedUnit: 'wpm',
        ongotocurriculum: vi.fn(),
        oninspectcertificate: vi.fn(),
      },
    });

    expect(galleryContainer.querySelector('h1')).not.toBeNull();
    expect(galleryContainer.textContent).toContain('Chapter 1:');
    expect(galleryContainer.textContent).toContain('TFX-CERT-ABCD');
    expect(galleryContainer.querySelectorAll('.line-clamp-1').length).toBe(0);

    const { container: docContainer } = render(CertificateDocument, {
      props: {
        certificate: SAMPLE_CERT,
        chapter: firstChapter,
        chapterTitle: 'Home Row Foundation',
        profileName: 'Typist Pro',
        languageLabel: 'Universal Keys',
        speedUnit: 'wpm',
        chapterEval: SAMPLE_CERT_EVAL,
      },
    });
    expect(docContainer.querySelector('.tf-cert-sheet')).not.toBeNull();
    expect(docContainer.textContent).toContain('Typist Pro');
  });

  it('enforces anti-AI-slop, shared utility usage, and zero em-dash contracts across source files', () => {
    const componentFiles = [
      'src/lib/modules/modes/learning/components/ChapterSidebar.svelte',
      'src/lib/modules/modes/learning/components/ChapterDetailPanel.svelte',
      'src/lib/modules/modes/learning/components/ChapterHeroCard.svelte',
      'src/lib/modules/modes/learning/components/LevelLessonCard.svelte',
      'src/lib/modules/modes/learning/components/SubLevelStepper.svelte',
      'src/lib/modules/modes/learning/components/LessonResultPanel.svelte',
      'src/lib/modules/modes/learning/components/LessonStarShowcase.svelte',
      'src/lib/modules/modes/learning/components/result/LessonResultHeader.svelte',
      'src/lib/modules/modes/learning/components/result/LessonResultKpiStrip.svelte',
      'src/lib/modules/modes/learning/components/result/LessonResultFocusKeys.svelte',
      'src/lib/modules/modes/learning/components/result/LessonProgressCard.svelte',
      'src/lib/modules/modes/learning/components/result/LessonChapterNextBanner.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterView.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterOverviewBar.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterFingerChart.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterRowZones.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterKeyboard.svelte',
      'src/lib/modules/modes/learning/components/CertificatesGalleryView.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateTierLegend.svelte',
      'src/lib/modules/modes/learning/components/certificates/CertificateMiniCard.svelte',
      'src/lib/modules/modes/learning/components/CertificateDocument.svelte',
      'src/lib/modules/modes/learning/components/CertificateModal.svelte',
    ];

    for (const filePath of componentFiles) {
      const src = readRepoFile(filePath);
      assertAntiSlopSource(src, filePath);
      expect(src, `${filePath} must not import domain stores directly`).not.toContain('learning.store');
      expect(src, `${filePath} must not import learning-settings.store directly`).not.toContain('learning-settings.store');
    }

    for (const meterFile of [
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterOverviewBar.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterFingerChart.svelte',
      'src/lib/modules/modes/learning/components/typing-meter/TypingMeterRowZones.svelte',
    ]) {
      expect(readRepoFile(meterFile)).toContain('./typing-meter-ui-utils.js');
    }

    const certDocSrc = readRepoFile('src/lib/modules/modes/learning/components/CertificateDocument.svelte');
    const miniCardSrc = readRepoFile('src/lib/modules/modes/learning/components/certificates/CertificateMiniCard.svelte');
    expect(certDocSrc).not.toContain('{chapterOrderLabel} —');
    expect(certDocSrc).not.toContain('M8 20 C16 6');
    expect(miniCardSrc.slice(miniCardSrc.indexOf('</script>'))).not.toContain('—');

    const kbSrc = readRepoFile('src/lib/modules/modes/learning/components/typing-meter/TypingMeterKeyboard.svelte');
    expect(kbSrc).not.toContain('text-xs');
    expect(kbSrc).not.toContain('opacity-35');
    expect(kbSrc).not.toContain('focus-visible:ring-2');
    expect(kbSrc).not.toContain('analytics.');
  });

  it('groups preserved Tier I/II/III certificates honestly without leaking live Tier III stars into history', () => {
    const silver: LearningCertificateDto = {
      certificate_id: 'cert-silv-0001',
      chapter_id: firstChapter.id,
      language: 'universal',
      tier: 'silver',
      wpm: 30,
      accuracy: 95,
      consistency: 88,
      issued_at: '2026-12-01T10:00:00Z',
      earned_stars: 70,
      max_stars: 204,
    };
    const gold: LearningCertificateDto = {
      certificate_id: 'cert-gold-0002',
      chapter_id: firstChapter.id,
      language: 'universal',
      tier: 'gold',
      wpm: 42,
      accuracy: 97,
      consistency: 91,
      issued_at: '2026-12-03T10:00:00Z',
      earned_stars: 140,
      max_stars: 204,
    };
    const distinction: LearningCertificateDto = {
      certificate_id: 'cert-dist-0003',
      chapter_id: firstChapter.id,
      language: 'universal',
      tier: 'distinction',
      wpm: 58,
      accuracy: 99.4,
      consistency: 95,
      issued_at: '2026-12-07T10:00:00Z',
      earned_stars: 204,
      max_stars: 204,
    };

    const allCerts = [silver, gold, distinction];
    const groups = buildCertificateChapterGroups({
      certificates: allCerts,
      chapters,
      speedUnit: 'wpm',
      resolveChapterEvaluation: () => ({
        ...SAMPLE_CERT_EVAL,
        tier: 'distinction',
        earnedStars: 204,
        nextTier: null,
        starsNeededForNextTier: 0,
      }),
    });

    expect(groups).toHaveLength(1);
    expect(groups[0]?.activeCertificate.tier).toBe('distinction');
    expect(groups[0]?.historyItems.map((h) => h.tier)).toEqual(['gold', 'silver']);
    expect(groups[0]?.historyItems[0]?.earnedStars).toBe(140);
    expect(groups[0]?.historyItems[1]?.earnedStars).toBe(70);
    expect(resolveSupersedingCertificateTier(silver, allCerts)).toBe('distinction');
    expect(resolveSupersedingCertificateTier(distinction, allCerts)).toBeNull();

    const { container } = render(CertificatesGalleryView, {
      props: {
        certificates: allCerts,
        chapters,
        resolveLanguageLabel: (code) => code,
        resolveChapterEvaluation: () => ({
          ...SAMPLE_CERT_EVAL,
          tier: 'distinction',
          earnedStars: 204,
          nextTier: null,
          starsNeededForNextTier: 0,
        }),
        speedUnit: 'wpm',
        ongotocurriculum: vi.fn(),
        oninspectcertificate: vi.fn(),
      },
    });
    expect(container.textContent).toContain('Progress History');
    expect(container.textContent).toContain('TFX-CERT-SILV');
    expect(container.textContent).toContain('TFX-CERT-GOLD');
    expect(container.textContent).toContain('TFX-CERT-DIST');
    expect(container.textContent).toContain('1 Certified');
    expect(container.textContent).toContain('3 Total Milestones');
  });
});

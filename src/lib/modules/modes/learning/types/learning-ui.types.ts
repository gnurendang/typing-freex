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
 * Pure headless UI view-model contracts for Learning Mode Curriculum,
 * TypingMeter, and Certificates (UNIX Stage 1 — zero runtime dependencies).
 */

import type { LearningCertificateDto } from '@/core/ipc/contracts';
import type {
  CertificateTier,
  FingerGroupId,
  HandDominanceKind,
  KeyboardRowZone,
  KeyMasteryTier,
  LearningChapterDef,
  LearningLevelDef,
  LevelLanguageScopeMode,
  TypingMeterLens,
  TypingMeterTone,
} from '@/core/learning';

export interface ChapterSidebarItemViewModel {
  readonly chapter: LearningChapterDef;
  readonly orderLabel: string;
  readonly isSelected: boolean;
  readonly isUnlocked: boolean;
  readonly isCompleted: boolean;
  readonly hasCertificate: boolean;
  readonly completedLevels: number;
  readonly totalLevels: number;
  readonly completedStages: number;
  readonly totalStages: number;
  readonly earnedStars: number;
  readonly maxStars: number;
  readonly progressScale: number;
}

export interface ChapterHeroViewModel {
  readonly supportsLanguage: boolean;
  readonly languageScopeMode: LevelLanguageScopeMode;
  readonly languageLevelCount: number;
  readonly universalLevelCount: number;
  readonly completedLevels: number;
  readonly totalLevels: number;
  readonly completedStages: number;
  readonly totalStages: number;
  readonly earnedStars: number;
  readonly maxStars: number;
  readonly starCompletionPct: number;
  readonly starCompletionScale: number;
}

export interface TypingMeterKpiViewModel {
  readonly id: 'mastered' | 'latency' | 'accuracy' | 'balance';
  readonly labelKey: string;
  readonly valueText: string;
  readonly subtextKind: 'tested' | 'speed' | 'no_data' | 'attempts' | 'balance';
  readonly subtextValue?: string;
  readonly subtextKey?: string;
  readonly subtextParams?: Readonly<Record<string, number | string>>;
  readonly highlight: boolean;
}

export interface TypingMeterTierDistributionItem {
  readonly id: KeyMasteryTier;
  readonly labelKey: string;
  readonly count: number;
  readonly scaleRatio: number;
}

export interface TypingMeterOverviewViewModel {
  readonly kpis: readonly TypingMeterKpiViewModel[];
  readonly totalTrackedKeys: number;
  readonly masteryCoveragePct: number;
  readonly tiers: readonly TypingMeterTierDistributionItem[];
}

export interface TypingMeterFingerColumnViewModel {
  readonly fingerGroup: FingerGroupId;
  readonly scoreText: string;
  readonly ariaScore: number;
  readonly latencyText: string;
  readonly accuracyText: string;
  readonly attemptsCount: number;
  readonly scaleRatio: number;
  readonly tier: KeyMasteryTier;
}

export interface TypingMeterHandSummaryViewModel {
  readonly side: 'left' | 'right';
  readonly labelKey: string;
  readonly metricText: string;
  readonly dominantSide: HandDominanceKind;
}

export interface TypingMeterFingerChartViewModel {
  readonly columns: readonly TypingMeterFingerColumnViewModel[];
  readonly hands: readonly [TypingMeterHandSummaryViewModel, TypingMeterHandSummaryViewModel];
}

export interface TypingMeterRowZoneViewModel {
  readonly zone: KeyboardRowZone;
  readonly masteredKeyCount: number;
  readonly totalKeyCount: number;
  readonly scoreText: string;
  readonly scaleRatio: number;
  readonly tier: KeyMasteryTier;
  readonly accuracyText: string;
  readonly latencyText: string;
  readonly speedText: string | null;
}

export interface TypingMeterLegendItemViewModel {
  readonly id: Exclude<TypingMeterTone, 'idle'>;
  readonly labelKey: string;
  readonly dotClass: string;
  readonly chipClass: string;
  readonly markerKind: 'check' | 'warning' | 'alert';
}

export interface TypingMeterKeyInspectorViewModel {
  readonly isSpace: boolean;
  readonly activeChar: string;
  readonly fingerGroup: FingerGroupId | null;
  readonly rowZone: KeyboardRowZone | 'space' | null;
  readonly tier: KeyMasteryTier;
  readonly scoreText: string;
  readonly accuracyText: string;
  readonly attemptsText: string | null;
  readonly latencyText: string;
  readonly speedText: string | null;
  readonly bridge: {
    readonly isUnlocked: boolean;
    readonly chapterId: string;
    readonly chapterOrder: number;
    readonly level: LearningLevelDef;
  } | null;
}

export type CertificateUpgradeKind =
  | 'max_tier'
  | 'upgrade_gold'
  | 'upgrade_distinction'
  | 'criteria_fallback';

export type CertificateDocumentKind = 'chapter' | 'chapter_historical';

export type CertificateRecipientScale = 'normal' | 'medium' | 'long';

export interface CertificateStarSnapshot {
  readonly earned: number;
  readonly max: number;
}

export interface CertificateDocumentViewModel {
  readonly documentKind: CertificateDocumentKind;
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly titleKey: string;
  readonly sealSubtitleKey: string;
  readonly chapterOrder: number | null;
  readonly serialCode: string;
  readonly issuedDateText: string;
  readonly speedValue: number;
  readonly accuracyRounded: number;
  readonly consistencyRounded: number | null;
  readonly snapshotStars: CertificateStarSnapshot | null;
  readonly ledgerColumnCount: 3 | 4;
  readonly recipientScale: CertificateRecipientScale;
  readonly isHistorical: boolean;
  readonly supersededRank: 'I' | 'II' | 'III' | null;
  readonly supersededTitleKey: string | null;
}

export interface CertificateUpgradeGuidance {
  readonly kind: CertificateUpgradeKind;
  readonly starsNeeded: number;
}

export interface CertificateLegendItemViewModel {
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly titleKey: string;
  readonly criteriaShortKey: string;
  readonly count: number;
}

export interface CertificateMiniCardViewModel {
  readonly certificateId: string;
  readonly chapterId: string;
  readonly chapterOrder: number | null;
  readonly language: string;
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly titleKey: string;
  readonly sealSubtitleKey: string;
  readonly serial: string;
  readonly issuedDateText: string;
  readonly speedValue: number;
  readonly accuracyRounded: number;
  readonly earnedStars: number | null;
  readonly maxStars: number | null;
  readonly isHistorical: boolean;
  readonly supersededByTier: CertificateTier | null;
  readonly upgradeGuidance: CertificateUpgradeGuidance;
  readonly criteriaShortKey: string;
}

export interface CertificateHistoryItemViewModel {
  readonly certificateId: string;
  readonly tier: CertificateTier;
  readonly romanRank: 'I' | 'II' | 'III';
  readonly filledStars: 1 | 2 | 3;
  readonly titleKey: string;
  readonly sealSubtitleKey: string;
  readonly serial: string;
  readonly issuedDateText: string;
  readonly speedValue: number;
  readonly accuracyRounded: number;
  readonly earnedStars: number | null;
  readonly maxStars: number | null;
  readonly supersededByTier: CertificateTier;
}

export interface CertificateChapterGroupViewModel {
  readonly groupKey: string;
  readonly chapterId: string;
  readonly chapterOrder: number | null;
  readonly chapter: LearningChapterDef | null;
  readonly language: string;
  readonly activeCertificate: LearningCertificateDto;
  readonly activeCard: CertificateMiniCardViewModel;
  readonly historyCertificates: readonly LearningCertificateDto[];
  readonly historyItems: readonly CertificateHistoryItemViewModel[];
}

export type SubLevelSegmentRole = 'intro' | 'practice' | 'final_exam';

export type LessonResultStatusKind = 'free_explore' | 'passed' | 'retry';

export interface ChapterSummaryRef {
  readonly id: string;
  readonly order: number;
  readonly titleKey: string;
}

export interface LessonResultChapterFinaleViewModel {
  readonly isChapterFinalLevel: boolean;
  readonly isChapterFinalStage: boolean;
  readonly isCurriculumGrandFinale: boolean;
  readonly currentChapterOrder: number | null;
  readonly currentChapterTitleKey: string | null;
  readonly nextChapter: ChapterSummaryRef | null;
}

export interface LessonResultHeaderViewModel {
  readonly statusKind: LessonResultStatusKind;
  readonly titleKey: string;
  readonly titleParams?: Readonly<Record<string, string | number>>;
  readonly levelTitleKey: string | null;
  readonly chapterOrder: number | null;
  readonly chapterTitleKey: string | null;
  readonly stageOrder: number;
  readonly totalStages: number;
  readonly showStageCounter: boolean;
  readonly isFinalExamStage: boolean;
  readonly isChapterFinalStage: boolean;
  readonly isFreeExplore: boolean;
}

export interface LessonResultKpiItem {
  readonly id: 'speed' | 'accuracy' | 'consistency' | 'duration';
  readonly labelKey: string;
  readonly valueText: string;
  readonly targetValueText: string | null;
  readonly targetMet: boolean | null;
  readonly isPrimaryHighlight: boolean;
}

export interface LessonResultFocusKeyItem {
  readonly key: string;
  readonly keyLabel: string;
  readonly accuracyValue: number;
  readonly accuracyText: string;
  readonly latencyText: string;
  readonly isPassed: boolean;
}

export interface LessonResultCertificateCallout {
  readonly titleKey: string;
  readonly filledStars: 1 | 2 | 3;
}

export interface LessonResultActionState {
  readonly canAdvance: boolean;
  readonly advanceButtonKey: string;
  readonly advanceButtonParams?: Readonly<Record<string, string | number>>;
  readonly retryVariant: 'primary' | 'tonal';
}

export interface LessonResultViewModel {
  readonly header: LessonResultHeaderViewModel;
  readonly chapterFinale: LessonResultChapterFinaleViewModel;
  readonly starAnimationKey: string;
  readonly hasNextStarHint: boolean;
  readonly nextStarWpmConverted: number | null;
  readonly nextStarSpeedUnitKey: 'unit.wpm' | 'unit.cpm';
  readonly nextStarAccuracy: number | null;
  readonly isPerfectStars: boolean;
  readonly certificateCallout: LessonResultCertificateCallout | null;
  readonly kpis: readonly [
    LessonResultKpiItem,
    LessonResultKpiItem,
    LessonResultKpiItem,
    LessonResultKpiItem,
  ];
  readonly focusKeys: readonly LessonResultFocusKeyItem[];
  readonly actions: LessonResultActionState;
  readonly completedScreensCount: number;
  readonly totalScreensCount: number;
  readonly isFinalExamCompleted: boolean;
}

export type LessonResultKeyIntent = 'retry' | 'advance' | 'curriculum' | 'none';

export interface IntroGateConfirmActionViewModel {
  readonly prefixKey: string;
  readonly enterKeyLabelKey: string;
  readonly suffixKey: string;
}

export interface IntroGateDiscoverViewModel {
  readonly phase: 'discover_key';
  readonly greetingKey: string;
  readonly promptLeadKey: string;
  readonly promptLeadParams: Readonly<Record<string, string | number>>;
  readonly requiresShift: boolean;
  readonly shiftLabelKey: string | null;
  readonly isSpaceTarget: boolean;
  readonly isEnterTarget: boolean;
  readonly keyLabel: string;
  readonly typeKeyPrefixKey: string;
  readonly typeKeySuffixKey: string;
  readonly holdShiftPrefixKey: string;
  readonly mistypedHintKey: string | null;
  readonly mistypedHintParams: Readonly<Record<string, string | number>> | null;
}

export interface IntroGateFoundConfirmViewModel {
  readonly phase: 'found_confirm';
  readonly headingKey: string;
  readonly keyLabel: string;
  readonly rememberKey: string;
  readonly rememberParams: Readonly<Record<string, string | number>>;
  readonly confirmAction: IntroGateConfirmActionViewModel;
}

export interface IntroGateBriefingViewModel {
  readonly phase: 'stage_briefing';
  readonly headingKey: string;
  readonly subtextKey: string;
  readonly subtextParams: Readonly<Record<string, string | number>>;
  readonly confirmAction: IntroGateConfirmActionViewModel;
}

export type IntroGateCardViewModel =
  | { readonly phase: 'hidden' }
  | IntroGateDiscoverViewModel
  | IntroGateFoundConfirmViewModel
  | IntroGateBriefingViewModel;

export type { TypingMeterLens };

<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningCertificateDto, LearningProgressDto } from '@/core/ipc/contracts';
  import type {
    LearningLevelDef,
    LearningSubLevelDef,
    LessonEvaluationResult,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBadge, AppButton, AppCard, AppKpiCard } from '#lib/shared/ui/index.js';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../logic/learning-speed-format.js';
  import { countCompletedSubLevels } from '../logic/learning-ui-presenter.js';
  import { resolveCertificateTierTheme } from '../logic/certificate-presenter.js';
  import LessonStarShowcase from './LessonStarShowcase.svelte';
  import SubLevelStepper from './SubLevelStepper.svelte';
  import {
    ArrowRight,
    ArrowsClockwise,
    Certificate,
    CheckCircle,
    ListBullets,
    Target,
    WarningCircle,
  } from 'phosphor-svelte';

  interface Props {
    evaluation: LessonEvaluationResult;
    level: LearningLevelDef | null;
    subLevel: LearningSubLevelDef | null;
    hasNextSubLevelInSameLevel: boolean;
    hasNextLevel: boolean;
    isFreeExplore: boolean;
    issuedCertificate: LearningCertificateDto | null;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    speedUnit?: SpeedUnit;
    onretry: () => void;
    onnextlevel: () => void;
    onselectsublevel: (subLevel: LearningSubLevelDef) => void;
    onbacktomap: () => void;
    onviewcertificate: (cert: LearningCertificateDto) => void;
  }

  let {
    evaluation,
    level,
    subLevel,
    hasNextSubLevelInSameLevel,
    hasNextLevel,
    isFreeExplore,
    issuedCertificate,
    subLevelProgressById,
    subLevelUnlockMap,
    speedUnit = 'wpm',
    onretry,
    onnextlevel,
    onselectsublevel,
    onbacktomap,
    onviewcertificate,
  }: Props = $props();

  const { t } = useI18n();

  const activeCriteria = $derived(subLevel?.criteria ?? level?.criteria ?? null);
  const canAdvance = $derived((isFreeExplore || evaluation.passed) && (hasNextSubLevelInSameLevel || hasNextLevel));
  const completedScreensCount = $derived(
    level
      ? countCompletedSubLevels(level.subLevels, subLevelProgressById, isFreeExplore)
      : 0,
  );
  const starAnimationKey = $derived(
    `${evaluation.levelId}:${evaluation.subLevelId ?? 'root'}:${evaluation.wpm}:${evaluation.accuracy}:${evaluation.durationSeconds}`,
  );

  function handleWindowKeydown(e: KeyboardEvent) {
    if (e.defaultPrevented) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      onretry();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (canAdvance) {
        onnextlevel();
      } else {
        onretry();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onbacktomap();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5 [contain:layout_style]">
  <AppCard padding="p-6 sm:p-8">
    <div class="flex flex-col items-center text-center gap-3">
      {#if isFreeExplore}
        <div class="flex items-center gap-2">
          <Target class="w-7 h-7 text-tt-primary" weight="bold" aria-hidden="true" />
          <h2 class="text-2xl sm:text-3xl font-bold text-tt-text">
            {t('learning.result.freeExploreTitle')}
          </h2>
        </div>

        {#if level}
          <div class="flex flex-wrap items-center justify-center gap-2">
            <p class="text-sm text-tt-text-secondary">
              {t(level.titleKey)}
            </p>
            {#if subLevel}
              <AppBadge variant="primary" size="sm">
                {t('learning.sublevels.arenaBadge', {
                  order: subLevel.order,
                  total: subLevel.totalSubLevels,
                })}
              </AppBadge>
            {/if}
          </div>
        {/if}

        <div class="mt-1 px-3.5 py-2 rounded-xl bg-tt-surface-2 text-xs text-tt-text-secondary max-w-lg">
          {t('learning.result.freeExploreNotice')}
        </div>
      {:else}
        <div class="flex items-center gap-2">
          {#if evaluation.passed}
            <CheckCircle class="w-7 h-7 text-status-green" weight="fill" aria-hidden="true" />
            <h2 class="text-2xl sm:text-3xl font-bold text-tt-text">
              {t('learning.result.passedTitle')}
            </h2>
          {:else}
            <WarningCircle class="w-7 h-7 text-status-red" weight="fill" aria-hidden="true" />
            <h2 class="text-2xl sm:text-3xl font-bold text-status-red">
              {t('learning.result.retryTitle')}
            </h2>
          {/if}
        </div>

        {#if level}
          <div class="flex flex-wrap items-center justify-center gap-2">
            <p class="text-sm text-tt-text-secondary">
              {t(level.titleKey)}
            </p>
            {#if subLevel}
              <AppBadge variant="primary" size="sm">
                {t('learning.sublevels.arenaBadge', {
                  order: subLevel.order,
                  total: subLevel.totalSubLevels,
                })}
              </AppBadge>
            {/if}
          </div>
        {/if}

        <!-- Angry Birds Classic-Inspired Sequential 3-Star Showcase -->
        <LessonStarShowcase
          stars={evaluation.stars}
          criteria={activeCriteria}
          {level}
          {subLevel}
          {subLevelProgressById}
          {speedUnit}
          animationKey={starAnimationKey}
        />

        {#if evaluation.nextStarWpm !== null && evaluation.nextStarAccuracy !== null}
          <p class="text-xs text-tt-text-secondary font-mono">
            {t('learning.result.nextStarHint', {
              wpm: convertLearningSpeed(evaluation.nextStarWpm, speedUnit),
              unit: t(resolveSpeedUnitLabelKey(speedUnit)),
              acc: evaluation.nextStarAccuracy,
            })}
          </p>
        {:else if evaluation.passed}
          <AppBadge variant="success" size="md">
            {t('learning.result.perfectStarsBadge')}
          </AppBadge>
        {/if}

        {#if issuedCertificate}
          {@const certTheme = resolveCertificateTierTheme(issuedCertificate.tier)}
          <div class="mt-2">
            <AppButton
              variant="tonal"
              inline={true}
              class="min-h-[44px]"
              onclick={() => onviewcertificate(issuedCertificate)}
            >
              <Certificate class="w-4 h-4 text-status-green shrink-0" weight="fill" aria-hidden="true" />
              <span>
                {t('learning.result.certificateEarnedWithTier', {
                  tier: t(certTheme.titleKey),
                })}
              </span>
              <span class="font-mono text-xs" aria-hidden="true">
                {'★'.repeat(certTheme.filledStars)}{'☆'.repeat(3 - certTheme.filledStars)}
              </span>
            </AppButton>
          </div>
        {/if}
      {/if}
    </div>

    <!-- KPI Grid -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
      <AppKpiCard
        label={t(resolveSpeedUnitLabelKey(speedUnit))}
        value={`${convertLearningSpeed(evaluation.wpm, speedUnit)}`}
        subtext={!isFreeExplore && activeCriteria ? t('learning.arena.targetShort', { value: convertLearningSpeed(activeCriteria.minWpm, speedUnit) }) : ''}
        highlight={!isFreeExplore && evaluation.minWpmMet}
      />
      <AppKpiCard
        label={t('learning.arena.accuracyLabel')}
        value={`${evaluation.accuracy}%`}
        subtext={!isFreeExplore && activeCriteria ? t('learning.arena.targetShort', { value: `${activeCriteria.minAccuracy}%` }) : ''}
        highlight={!isFreeExplore && evaluation.minAccuracyMet}
      />
      <AppKpiCard
        label={t('learning.result.consistencyLabel')}
        value={evaluation.consistency !== null ? `${evaluation.consistency}%` : '—'}
      />
      <AppKpiCard
        label={t('learning.result.durationLabel')}
        value={`${evaluation.durationSeconds}s`}
      />
    </div>

    <!-- Focus Key Breakdown -->
    {#if evaluation.focusKeyBreakdown.length > 0}
      <div class="mt-6 pt-5 border-t border-tt-separator/30">
        <h3 class="text-xs font-semibold uppercase tracking-wider text-tt-text-secondary mb-3">
          {t('learning.result.focusKeysBreakdown')}
        </h3>
        <div class="flex flex-wrap gap-2">
          {#each evaluation.focusKeyBreakdown as fk (fk.key)}
            <div class="px-3 py-2 rounded-xl bg-tt-surface-2 flex items-center gap-2.5 text-xs font-mono">
              <span class="font-bold text-sm text-tt-text uppercase">{fk.key}</span>
              <span class={fk.accuracy >= 94 ? 'text-status-green' : 'text-status-red'}>
                {fk.accuracy}%
              </span>
              <span class="text-tt-text-secondary">{fk.avgLatencyMs}ms</span>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    <!-- Action Buttons -->
    <div class="mt-6 pt-5 border-t border-tt-separator/30 flex flex-wrap items-center justify-between gap-3">
      <AppButton
        variant="tonal"
        inline={true}
        class="min-h-[44px]"
        onclick={onbacktomap}
      >
        <ListBullets class="w-4 h-4" aria-hidden="true" />
        <span>{t('learning.header.backToCurriculum')}</span>
      </AppButton>

      <div class="flex flex-wrap items-center gap-2.5">
        <AppButton
          variant={canAdvance ? 'tonal' : 'primary'}
          inline={true}
          class="min-h-[44px]"
          onclick={onretry}
        >
          <ArrowsClockwise class="w-4 h-4" aria-hidden="true" />
          <span>{t('learning.result.retryButton')}</span>
        </AppButton>

        {#if canAdvance}
          <AppButton
            variant="primary"
            inline={true}
            class="min-h-[44px]"
            onclick={onnextlevel}
          >
            <span>
              {hasNextSubLevelInSameLevel
                ? t('learning.sublevels.nextSubLevelButton')
                : t('learning.result.nextLevelButton')}
            </span>
            <ArrowRight class="w-4 h-4" weight="bold" aria-hidden="true" />
          </AppButton>
        {/if}
      </div>
    </div>
  </AppCard>

  <!-- Dedicated Minimalist Lesson Progress Bar Card (Typing.com Parity) -->
  {#if level && level.subLevels.length > 1}
    <AppCard padding="p-4 sm:p-5">
      <div class="flex flex-col gap-2">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <h3 class="text-sm sm:text-base font-bold text-tt-text">
            {t('learning.sublevels.lessonProgressTitle')}
          </h3>
          {#if !isFreeExplore}
            <span class="text-xs font-mono text-tt-text-secondary tabular-nums">
              {t('learning.sublevels.screensCompletedCount', {
                completed: completedScreensCount,
                total: level.subLevels.length,
              })}
            </span>
          {/if}
        </div>

        <SubLevelStepper
          subLevels={level.subLevels}
          levelTitle={t(level.titleKey)}
          activeSubLevelId={subLevel?.id ?? null}
          {subLevelProgressById}
          {subLevelUnlockMap}
          freeExploreEnabled={isFreeExplore}
          variant="result"
          {onselectsublevel}
        />
      </div>
    </AppCard>
  {/if}
</div>

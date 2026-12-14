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
    LearningChapterDef,
    LearningLevelDef,
    LearningSubLevelDef,
    LessonEvaluationResult,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppCard } from '#lib/shared/ui/index.js';
  import {
    ArrowRight,
    ArrowsClockwise,
    Certificate,
    ListBullets,
  } from 'phosphor-svelte';
  import { classifyLessonResultKey } from '../logic/lesson-result-keyboard.js';
  import { buildLessonResultViewModel } from '../logic/lesson-result-presenter.js';
  import LessonStarShowcase from './LessonStarShowcase.svelte';
  import LessonChapterNextBanner from './result/LessonChapterNextBanner.svelte';
  import LessonProgressCard from './result/LessonProgressCard.svelte';
  import LessonResultFocusKeys from './result/LessonResultFocusKeys.svelte';
  import LessonResultHeader from './result/LessonResultHeader.svelte';
  import LessonResultKpiStrip from './result/LessonResultKpiStrip.svelte';

  interface Props {
    evaluation: LessonEvaluationResult;
    chapter?: LearningChapterDef | null;
    nextChapter?: LearningChapterDef | null;
    isLastLevelInChapter?: boolean;
    level: LearningLevelDef | null;
    subLevel: LearningSubLevelDef | null;
    hasNextSubLevelInSameLevel: boolean;
    hasNextLevel: boolean;
    isFreeExplore: boolean;
    issuedCertificate: LearningCertificateDto | null;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    subLevelUnlockMap: Readonly<Record<string, boolean>>;
    speedUnit?: SpeedUnit;
    soundEnabled?: boolean;
    soundVolume?: number;
    onretry: () => void;
    onnextlevel: () => void;
    onselectsublevel: (subLevel: LearningSubLevelDef) => void;
    onbacktomap: () => void;
    onviewcertificate: (cert: LearningCertificateDto) => void;
  }

  let {
    evaluation,
    chapter = null,
    nextChapter = null,
    isLastLevelInChapter,
    level,
    subLevel,
    hasNextSubLevelInSameLevel,
    hasNextLevel,
    isFreeExplore,
    issuedCertificate,
    subLevelProgressById,
    subLevelUnlockMap,
    speedUnit = 'wpm',
    soundEnabled = false,
    soundVolume = 0.7,
    onretry,
    onnextlevel,
    onselectsublevel,
    onbacktomap,
    onviewcertificate,
  }: Props = $props();

  const { t } = useI18n();

  const activeCriteria = $derived(subLevel?.criteria ?? level?.criteria ?? null);

  const vm = $derived(
    buildLessonResultViewModel({
      evaluation,
      chapter,
      nextChapter,
      isLastLevelInChapter,
      level,
      subLevel,
      hasNextSubLevelInSameLevel,
      hasNextLevel,
      isFreeExplore,
      issuedCertificate,
      subLevelProgressById,
      speedUnit,
    }),
  );

  function handleWindowKeydown(e: KeyboardEvent) {
    const isDialogOpen =
      typeof document !== 'undefined' && Boolean(document.querySelector('[role="dialog"]'));
    const intent = classifyLessonResultKey({
      key: e.key,
      defaultPrevented: e.defaultPrevented,
      isComposing: e.isComposing,
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      altKey: e.altKey,
      shiftKey: e.shiftKey,
      canAdvance: vm.actions.canAdvance,
      isDialogOpen,
      targetTagName: e.target instanceof Element ? e.target.tagName : null,
    });

    if (intent === 'none') return;
    e.preventDefault();
    if (intent === 'retry') {
      onretry();
    } else if (intent === 'advance') {
      onnextlevel();
    } else if (intent === 'curriculum') {
      onbacktomap();
    }
  }
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div class="w-full max-w-4xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5 [contain:layout_style]">
  <AppCard
    padding="p-6 sm:p-8"
    class={vm.chapterFinale.isChapterFinalStage
      ? 'border-t-[3px] border-t-[var(--tt-chapter-finale-bar)] ring-1 ring-[var(--tt-chapter-finale-border)]'
      : ''}
  >
    <div class="flex flex-col gap-5">
      <LessonResultHeader header={vm.header} />

      {#if !isFreeExplore}
        <div class="flex flex-col items-center text-center gap-3">
          <LessonStarShowcase
            stars={evaluation.stars}
            criteria={activeCriteria}
            {level}
            {subLevel}
            {subLevelProgressById}
            {speedUnit}
            animationKey={vm.starAnimationKey}
            {soundEnabled}
            {soundVolume}
          />

          {#if vm.hasNextStarHint && vm.nextStarWpmConverted !== null && vm.nextStarAccuracy !== null}
            <p class="text-[0.8125rem] text-tt-text-secondary font-mono tabular-nums">
              {t('learning.result.nextStarHint', {
                wpm: vm.nextStarWpmConverted,
                unit: t(vm.nextStarSpeedUnitKey),
                acc: vm.nextStarAccuracy,
              })}
            </p>
          {/if}

          {#if issuedCertificate && vm.certificateCallout}
            <div class="pt-1">
              <AppButton
                variant="tonal"
                inline={true}
                class="min-h-[44px]"
                onclick={() => onviewcertificate(issuedCertificate)}
              >
                <Certificate class="w-4 h-4 text-status-green shrink-0" weight="fill" aria-hidden="true" />
                <span>
                  {t('learning.result.certificateEarnedWithTier', {
                    tier: t(vm.certificateCallout.titleKey),
                  })}
                </span>
                <span class="font-mono text-[0.8125rem] tabular-nums" aria-hidden="true">
                  {'★'.repeat(vm.certificateCallout.filledStars)}{'☆'.repeat(3 - vm.certificateCallout.filledStars)}
                </span>
              </AppButton>
            </div>
          {/if}
        </div>
      {/if}

      <LessonResultKpiStrip kpis={vm.kpis} />

      {#if vm.focusKeys.length > 0}
        <LessonResultFocusKeys items={vm.focusKeys} />
      {/if}

      {#if vm.chapterFinale.isChapterFinalStage}
        <LessonChapterNextBanner
          chapterFinale={vm.chapterFinale}
          statusKind={vm.header.statusKind}
        />
      {/if}

      <div class="pt-5 border-t border-tt-separator/35 flex flex-wrap items-center justify-between gap-3">
        <AppButton
          variant="tonal"
          inline={true}
          class="min-h-[44px]"
          onclick={onbacktomap}
        >
          <ListBullets class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('learning.header.backToCurriculum')}</span>
        </AppButton>

        <div class="flex flex-wrap items-center gap-2.5">
          <AppButton
            variant={vm.actions.retryVariant}
            inline={true}
            class="min-h-[44px]"
            onclick={onretry}
          >
            <ArrowsClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('learning.result.retryButton')}</span>
          </AppButton>

          {#if vm.actions.canAdvance}
            <AppButton
              variant="primary"
              inline={true}
              class="min-h-[44px]"
              onclick={onnextlevel}
            >
              <span>{t(vm.actions.advanceButtonKey, vm.actions.advanceButtonParams)}</span>
              <ArrowRight class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            </AppButton>
          {/if}
        </div>
      </div>
    </div>
  </AppCard>

  {#if level && level.subLevels.length > 1}
    <LessonProgressCard
      subLevels={level.subLevels}
      levelTitle={t(level.titleKey)}
      activeSubLevelId={subLevel?.id ?? null}
      {subLevelProgressById}
      {subLevelUnlockMap}
      {isFreeExplore}
      completedScreensCount={vm.completedScreensCount}
      totalScreensCount={vm.totalScreensCount}
      isFinalExamCompleted={vm.isFinalExamCompleted}
      isChapterFinaleLevel={vm.chapterFinale.isChapterFinalLevel}
      {onselectsublevel}
    />
  {/if}
</div>

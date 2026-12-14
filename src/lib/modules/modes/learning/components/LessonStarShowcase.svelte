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
  import './LessonStarShowcase.css';
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningProgressDto } from '@/core/ipc/contracts';
  import type {
    LearningLevelDef,
    LearningSubLevelDef,
    StarRating,
    SubLevelCriteria,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { Check, CheckCircle } from 'phosphor-svelte';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../logic/learning-speed-format.js';
  import { buildLessonStarShowcaseViewModel } from '../logic/lesson-star-presenter.js';
  import { scheduleStarShowcaseAudio } from '../logic/star-sound-player.js';

  interface Props {
    stars: StarRating;
    criteria: SubLevelCriteria | null;
    level: LearningLevelDef | null;
    subLevel: LearningSubLevelDef | null;
    subLevelProgressById: Readonly<Record<string, LearningProgressDto>>;
    speedUnit?: SpeedUnit;
    animationKey: string;
    soundEnabled?: boolean;
    soundVolume?: number;
  }

  let {
    stars,
    criteria,
    level,
    subLevel,
    subLevelProgressById,
    speedUnit = 'wpm',
    animationKey,
    soundEnabled = false,
    soundVolume = 0.7,
  }: Props = $props();

  const { t } = useI18n();
  const uid = $props.id();

  const vm = $derived(
    buildLessonStarShowcaseViewModel({
      stars,
      criteria,
      level,
      subLevel,
      subLevelProgressById,
    }),
  );

  $effect(() => {
    const schedule = vm.soundSchedule;
    if (!animationKey || !soundEnabled || schedule.length === 0) return;

    return scheduleStarShowcaseAudio({
      schedule,
      enabled: soundEnabled,
      volume: soundVolume,
    });
  });

  const STAR_PATH =
    'M50 7.5L62.9 33.6L91.8 37.8L70.9 58.1L75.8 86.9L50 73.3L24.2 86.9L29.1 58.1L8.2 37.8L37.1 33.6Z';
  const STAR_INNER_HIGHLIGHT =
    'M50 13.5L59.8 33.6L50 49.5L40.2 33.6Z';
</script>

<div class="tf-star-pedestal w-full flex flex-col items-center gap-3 py-2">
  {#key animationKey}
    <div
      class="flex items-end justify-center gap-3 sm:gap-5 pt-2"
      role="status"
      aria-label={t('learning.levelCard.starsAria', { stars: vm.stars })}
    >
      {#each vm.slots as slot (slot.index)}
        <div
          class="flex flex-col items-center gap-1.5"
          style:transform={`translateY(${slot.arcOffsetPx}px)`}
        >
          <div
            class={[
              'relative flex items-center justify-center',
              slot.isCenterApex
                ? 'w-18 h-18 sm:w-22 sm:h-22'
                : 'w-14 h-14 sm:w-16 sm:h-16',
            ].join(' ')}
            style:transform={`rotate(${slot.arcRotateDeg}deg)`}
          >
            <!-- Recessed Empty Star Socket (Always Visible) -->
            <svg
              viewBox="0 0 100 100"
              class="w-full h-full overflow-visible"
              aria-hidden="true"
            >
              <path
                d={STAR_PATH}
                class="fill-tt-surface-2 stroke-tt-separator"
                stroke-width="3.5"
                stroke-linejoin="round"
              />
            </svg>

            <!-- Sequential Elastic Earned Star Overlay (Angry Birds Classic Cadence) -->
            {#if slot.earned}
              <svg
                viewBox="0 0 100 100"
                class="absolute inset-0 w-full h-full overflow-visible tf-star-earned-anim"
                style:--star-delay={`${slot.delayMs}ms`}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={`tf-star-gold-${uid}-${slot.index}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="var(--tt-star-gold-top)" />
                    <stop offset="55%" stop-color="var(--tt-star-gold-mid)" />
                    <stop offset="100%" stop-color="var(--tt-star-gold-bottom)" />
                  </linearGradient>
                </defs>

                <!-- Impact Radial Burst Rays -->
                <g class="tf-star-burst-anim" style:--star-delay={`${slot.delayMs}ms`}>
                  <line x1="50" y1="0" x2="50" y2="-9" stroke="var(--tt-star-burst)" stroke-width="3" stroke-linecap="round" />
                  <line x1="88" y1="18" x2="96" y2="11" stroke="var(--tt-star-burst)" stroke-width="3" stroke-linecap="round" />
                  <line x1="12" y1="18" x2="4" y2="11" stroke="var(--tt-star-burst)" stroke-width="3" stroke-linecap="round" />
                  <line x1="92" y1="74" x2="100" y2="81" stroke="var(--tt-star-burst)" stroke-width="2.5" stroke-linecap="round" />
                  <line x1="8" y1="74" x2="0" y2="81" stroke="var(--tt-star-burst)" stroke-width="2.5" stroke-linecap="round" />
                </g>

                <path
                  d={STAR_PATH}
                  fill={`url(#tf-star-gold-${uid}-${slot.index})`}
                  stroke="var(--tt-star-gold-stroke)"
                  stroke-width="3"
                  stroke-linejoin="round"
                />
                <path
                  d={STAR_INNER_HIGHLIGHT}
                  fill="var(--tt-star-gold-highlight)"
                  fill-opacity="0.65"
                />
              </svg>
            {/if}
          </div>

          <!-- Star Criterion Benchmark Label (WCAG 2.2 AA Contrast, >= 13px) -->
          <div
            class={[
              'pt-0.5 text-[0.8125rem] font-mono inline-flex items-center gap-1 tabular-nums',
              slot.earned
                ? 'text-tt-text font-semibold'
                : 'text-tt-text-secondary',
            ].join(' ')}
          >
            {#if slot.earned}
              <Check class="w-3.5 h-3.5 text-status-green shrink-0" weight="bold" aria-hidden="true" />
            {/if}
            <span>
              {t('learning.result.starTierTarget', {
                wpm: convertLearningSpeed(slot.requiredWpm, speedUnit),
                unit: t(resolveSpeedUnitLabelKey(speedUnit)),
                acc: slot.requiredAccuracy,
              })}
            </span>
          </div>
        </div>
      {/each}
    </div>
  {/key}

  <div class="pt-1 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[0.8125rem] font-mono text-tt-text-secondary tabular-nums">
    <span>
      {t('learning.result.levelStarsSummary', {
        earned: vm.levelEarnedStars,
        max: vm.levelMaxStars,
        stage: vm.stageOrder,
        total: vm.totalStages,
      })}
    </span>
    {#if vm.isPerfectStars}
      <span aria-hidden="true">·</span>
      <span class="inline-flex items-center gap-1 font-sans font-semibold text-status-green">
        <CheckCircle class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
        <span>{t('learning.result.perfectStarsBadge')}</span>
      </span>
    {/if}
  </div>
</div>


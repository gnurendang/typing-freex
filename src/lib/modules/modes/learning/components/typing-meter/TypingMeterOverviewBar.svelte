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
  import type { TypingMeterOverview } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBadge, AppCard, AppKpiCard } from '#lib/shared/ui/index.js';
  import {
    convertLearningSpeed,
    resolveSpeedUnitLabelKey,
  } from '../../logic/learning-speed-format.js';
  import { CheckCircle, Clock, Pulse, Target } from 'phosphor-svelte';

  interface Props {
    overview: TypingMeterOverview;
    speedUnit: SpeedUnit;
  }

  let { overview, speedUnit }: Props = $props();

  const { t } = useI18n();

  const unitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));

  const latencyDisplay = $derived(
    overview.avgLatencyMs !== null ? `${overview.avgLatencyMs}ms` : '—',
  );

  const speedSubtext = $derived(
    overview.effectiveWpm !== null
      ? `${convertLearningSpeed(overview.effectiveWpm, speedUnit)} ${unitLabel}`
      : t('learning.typingMeter.noDataHint'),
  );

  const accuracyDisplay = $derived(
    overview.overallAccuracyPct !== null ? `${overview.overallAccuracyPct}%` : '—',
  );

  const balanceDisplay = $derived(
    overview.handBalance.balanceScorePct !== null
      ? `${overview.handBalance.balanceScorePct}%`
      : '—',
  );

  const balanceSubtext = $derived(
    t(`learning.typingMeter.handDominance.${overview.handBalance.dominantSide}`),
  );

  const tierItems = $derived.by(() => {
    const denom = Math.max(1, overview.totalTrackedKeys);
    return [
      {
        id: 'mastered',
        label: t('learning.mastery.tiers.mastered'),
        count: overview.masteredCount,
        ratio: overview.masteredCount / denom,
        dotClass: 'bg-status-green',
        barClass: 'bg-status-green',
      },
      {
        id: 'learning',
        label: t('learning.mastery.tiers.learning'),
        count: overview.learningCount,
        ratio: overview.learningCount / denom,
        dotClass: 'bg-status-orange',
        barClass: 'bg-status-orange',
      },
      {
        id: 'weak',
        label: t('learning.mastery.tiers.weak'),
        count: overview.weakCount,
        ratio: overview.weakCount / denom,
        dotClass: 'bg-status-red',
        barClass: 'bg-status-red',
      },
      {
        id: 'untested',
        label: t('learning.mastery.tiers.untested'),
        count: overview.untestedCount,
        ratio: overview.untestedCount / denom,
        dotClass: 'bg-tt-surface-3',
        barClass: 'bg-tt-text-secondary',
      },
    ];
  });
</script>

<section
  class="flex flex-col gap-4 [contain:layout_style]"
  aria-label={t('learning.typingMeter.overviewAria')}
>
  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
    <AppKpiCard
      label={t('learning.typingMeter.kpi.masteredKeys')}
      value={`${overview.masteredCount}/${overview.totalTrackedKeys}`}
      subtext={t('learning.typingMeter.kpi.testedSubtext', {
        tested: overview.testedCount,
        total: overview.totalTrackedKeys,
      })}
      icon={CheckCircle}
      highlight={overview.masteredCount > 0}
    />
    <AppKpiCard
      label={t('learning.typingMeter.kpi.avgReaction')}
      value={latencyDisplay}
      subtext={speedSubtext}
      icon={Clock}
    />
    <AppKpiCard
      label={t('learning.typingMeter.kpi.weightedAccuracy')}
      value={accuracyDisplay}
      subtext={t('learning.typingMeter.kpi.attemptsSubtext', {
        count: overview.totalAttempts,
      })}
      icon={Target}
    />
    <AppKpiCard
      label={t('learning.typingMeter.kpi.handBalance')}
      value={balanceDisplay}
      subtext={balanceSubtext}
      icon={Pulse}
      highlight={overview.handBalance.dominantSide === 'balanced'}
    />
  </div>

  <!-- 4-Tier Key Distribution Summary (GPU scaleX bars, WCAG 1.4.1 dual color + count) -->
  <AppCard padding="p-4 sm:p-5">
    <div class="flex flex-col gap-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2.5">
        <div class="min-w-0">
          <h2 class="text-sm sm:text-base font-bold text-tt-text">
            {t('learning.typingMeter.distributionTitle')}
          </h2>
          <p class="text-xs text-tt-text-secondary mt-0.5">
            {t('learning.typingMeter.distributionSubtitle', { total: overview.totalTrackedKeys })}
          </p>
        </div>
        <AppBadge variant="primary" size="md">
          {t('learning.typingMeter.coverageBadge', { pct: overview.masteryCoveragePct })}
        </AppBadge>
      </div>

      <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {#each tierItems as tier (tier.id)}
          <div class="rounded-xl bg-tt-surface-2 px-3 py-2.5 flex flex-col gap-1.5 [contain:layout_style]">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="inline-flex items-center gap-1.5 font-semibold text-tt-text">
                <span class={['w-2.5 h-2.5 rounded-full shrink-0', tier.dotClass].join(' ')} aria-hidden="true"></span>
                <span>{tier.label}</span>
              </span>
              <span class="font-mono font-bold tabular-nums text-tt-text">
                {tier.count}
              </span>
            </div>
            <div class="h-1.5 w-full rounded-full bg-tt-surface overflow-hidden">
              <div
                class={['h-full w-full origin-left motion-safe:transition-transform duration-200', tier.barClass].join(' ')}
                style="transform: scaleX({Math.max(0, Math.min(1, tier.ratio))});"
              ></div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  </AppCard>
</section>

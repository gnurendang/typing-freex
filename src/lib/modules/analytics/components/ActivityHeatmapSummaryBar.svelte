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
  import { useI18n } from "#lib/shared/stores/i18n.svelte.js";
  import type { ActivityWindowStats } from "@/core/analytics/activity-heatmap";
  import { formatShortDateKey } from "../logic/activity-heatmap-presenter";

  interface Props {
    stats: ActivityWindowStats;
    speedUnit: string;
    locale?: string;
    formatSpeed: (wpm: number) => string;
  }

  const { stats, speedUnit, locale, formatSpeed }: Props = $props();

  const { t } = useI18n();

  const unitLabel = $derived(speedUnit.toUpperCase());

  const busiestCountLabel = $derived(
    stats.maxDaily === 1
      ? t("analytics.heatmapTestCountShortOne", { count: stats.maxDaily })
      : t("analytics.heatmapTestCountShortMany", { count: stats.maxDaily }),
  );

  const busiestDateLabel = $derived(
    stats.busiestDate ? formatShortDateKey(stats.busiestDate, locale) : "",
  );

  const peakSpeedLabel = $derived(
    stats.peakWpm > 0 ? `${formatSpeed(stats.peakWpm)} ${unitLabel}` : "—",
  );

  const peakDateLabel = $derived(
    stats.peakWpmDate ? formatShortDateKey(stats.peakWpmDate, locale) : "",
  );

  const bestStreakLabel = $derived(
    `${stats.longestStreakDays} ${
      stats.longestStreakDays === 1
        ? t("analytics.dayUnitSingular")
        : t("analytics.daysUnit")
    }`,
  );
</script>

<div
  class="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 pt-3.5 border-t border-tt-separator/60"
>
  <div class="flex flex-col gap-0.5 min-w-0">
    <span class="text-xs font-medium text-tt-text-secondary truncate">
      {t("analytics.heatmapActiveDays")}
    </span>
    <span class="text-sm sm:text-base font-semibold font-mono text-tt-text tabular-nums">
      {stats.activeDays}
    </span>
  </div>

  <div class="flex flex-col gap-0.5 min-w-0">
    <span class="text-xs font-medium text-tt-text-secondary truncate">
      {t("analytics.heatmapBusiestDay")}
    </span>
    <div class="flex items-baseline gap-1.5 min-w-0">
      <span class="text-sm sm:text-base font-semibold font-mono text-tt-text tabular-nums shrink-0">
        {stats.maxDaily > 0 ? busiestCountLabel : "—"}
      </span>
      {#if busiestDateLabel}
        <span class="text-xs font-mono text-tt-text-secondary truncate">
          {busiestDateLabel}
        </span>
      {/if}
    </div>
  </div>

  <div class="flex flex-col gap-0.5 min-w-0">
    <span class="text-xs font-medium text-tt-text-secondary truncate">
      {t("analytics.heatmapPeakSpeed12m")}
    </span>
    <div class="flex items-baseline gap-1.5 min-w-0">
      <span class="text-sm sm:text-base font-semibold font-mono text-tt-text tabular-nums shrink-0">
        {peakSpeedLabel}
      </span>
      {#if peakDateLabel}
        <span class="text-xs font-mono text-tt-text-secondary truncate">
          {peakDateLabel}
        </span>
      {/if}
    </div>
  </div>

  <div class="flex flex-col gap-0.5 min-w-0">
    <span class="text-xs font-medium text-tt-text-secondary truncate">
      {t("analytics.heatmapBestStreak12m")}
    </span>
    <span class="text-sm sm:text-base font-semibold font-mono text-tt-text tabular-nums">
      {bestStreakLabel}
    </span>
  </div>
</div>

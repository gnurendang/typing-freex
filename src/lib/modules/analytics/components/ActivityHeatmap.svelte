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
  import { AppCard } from "#lib/shared/ui/index.js";
  import {
    computeActivityLevelThresholds,
    type ActivityCell,
    type ActivityGridData,
    type ActivityWindowStats,
  } from "@/core/analytics/activity-heatmap";
  import {
    buildActivityTooltipViewModel,
    formatLevelThresholdTooltip,
    resolveHeatmapLevelClass,
    resolveModeScopeLabel,
    type RectBox,
    type SizeBox,
  } from "../logic/activity-heatmap-presenter";
  import ActivityHeatmapSummaryBar from "./ActivityHeatmapSummaryBar.svelte";
  import ActivityHeatmapTooltip from "./ActivityHeatmapTooltip.svelte";

  interface Props {
    gridData: ActivityGridData;
    speedUnit?: string;
    selectedMode?: string;
    formatSpeed?: (wpm: number) => string;
    formatTime?: (seconds: number) => string;
  }

  const {
    gridData,
    speedUnit = "wpm",
    selectedMode = "all",
    formatSpeed = (wpm: number) =>
      String(Math.round(speedUnit === "cpm" ? wpm * 5 : wpm)),
    formatTime = (s: number) => `${Math.round(s)}s`,
  }: Props = $props();

  const i18n = useI18n();
  const { t } = i18n;

  const resolvedStats = $derived.by((): ActivityWindowStats => {
    if (gridData.stats) return gridData.stats;
    let activeDays = 0;
    let peakWpm = 0;
    let totalTimeSeconds = 0;
    let totalWords = 0;
    let busiestDate: string | null = null;
    let peakWpmDate: string | null = null;
    let busiestCount = 0;
    let longestStreakDays = 0;
    let runningStreak = 0;

    for (const col of gridData.columns) {
      for (const cell of col) {
        if (cell.isFuture) continue;
        totalTimeSeconds += cell.timeSpentSeconds;
        totalWords += cell.wordsTyped;
        if (cell.count > 0) {
          activeDays++;
          runningStreak++;
          if (runningStreak > longestStreakDays)
            longestStreakDays = runningStreak;
          if (cell.count >= busiestCount) {
            busiestCount = cell.count;
            busiestDate = cell.date;
          }
          if (cell.bestWpm > 0 && cell.bestWpm >= peakWpm) {
            peakWpm = cell.bestWpm;
            peakWpmDate = cell.date;
          }
        } else {
          runningStreak = 0;
        }
      }
    }

    return {
      totalTests: gridData.totalTests,
      activeDays,
      maxDaily: gridData.maxDaily,
      busiestDate,
      peakWpm,
      peakWpmDate,
      longestStreakDays,
      currentStreakDays: 0,
      totalTimeSeconds: Math.round(totalTimeSeconds * 10) / 10,
      totalWords,
    };
  });

  const resolvedThresholds = $derived(
    gridData.levelThresholds ??
      computeActivityLevelThresholds(gridData.maxDaily),
  );

  const testsSubtitle = $derived(
    resolvedStats.totalTests === 1
      ? t("analytics.testsLast12MonthsOne", { count: resolvedStats.totalTests })
      : t("analytics.testsLast12Months", { count: resolvedStats.totalTests }),
  );

  const modeScopeLabel = $derived(resolveModeScopeLabel(selectedMode, t));

  const displayMonths = $derived.by(() => {
    if (gridData.months.length > 12) {
      return gridData.months.slice(1);
    }
    return gridData.months;
  });

  let cardSurfaceEl: HTMLDivElement | null = $state(null);
  let gridEl: HTMLDivElement | null = $state(null);
  let activeSelection = $state<{
    col: number;
    row: number;
    anchorRect: RectBox;
    containerSize: SizeBox;
  } | null>(null);

  const activeCell = $derived.by((): ActivityCell | null => {
    if (!activeSelection) return null;
    const cell = gridData.columns[activeSelection.col]?.[activeSelection.row];
    if (!cell || cell.isFuture) return null;
    return cell;
  });

  const activeTooltip = $derived.by(() => {
    if (!activeCell) return null;
    return buildActivityTooltipViewModel(activeCell, {
      speedUnit,
      locale: i18n.locale,
      formatSpeed,
      formatTime,
      t,
    });
  });

  function activateFromElement(targetEl: HTMLElement | null) {
    if (!targetEl || !cardSurfaceEl) return;
    const cellEl = targetEl.closest<HTMLElement>("[data-col][data-row]");
    if (!cellEl) return;

    const col = Number(cellEl.dataset.col);
    const row = Number(cellEl.dataset.row);
    const cell = gridData.columns[col]?.[row];
    if (!cell || cell.isFuture) {
      activeSelection = null;
      return;
    }

    const hostRect = cardSurfaceEl.getBoundingClientRect();
    const cellRect = cellEl.getBoundingClientRect();
    activeSelection = {
      col,
      row,
      anchorRect: {
        left: cellRect.left - hostRect.left,
        top: cellRect.top - hostRect.top,
        width: cellRect.width,
        height: cellRect.height,
      },
      containerSize: {
        width: hostRect.width || 800,
        height: hostRect.height || 260,
      },
    };
  }

  function clearSelection() {
    activeSelection = null;
  }

  function handleGridPointerOver(e: PointerEvent) {
    activateFromElement(e.target as HTMLElement | null);
  }

  function handleGridFocusIn(e: FocusEvent) {
    activateFromElement(e.target as HTMLElement | null);
  }

  function handleGridClick(e: MouseEvent) {
    activateFromElement(e.target as HTMLElement | null);
  }

  function handleGridKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      clearSelection();
      return;
    }

    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
      "[data-col][data-row]",
    );
    if (!target || !gridEl) return;

    const col = Number(target.dataset.col);
    const row = Number(target.dataset.row);
    let nextCol = col;
    let nextRow = row;

    if (e.key === "ArrowRight") nextCol++;
    else if (e.key === "ArrowLeft") nextCol--;
    else if (e.key === "ArrowDown") nextRow++;
    else if (e.key === "ArrowUp") nextRow--;
    else return;

    const nextData = gridData.columns[nextCol]?.[nextRow];
    if (!nextData || nextData.isFuture) return;

    e.preventDefault();
    const nextEl = gridEl.querySelector<HTMLElement>(
      `[data-col="${nextCol}"][data-row="${nextRow}"]`,
    );
    nextEl?.focus();
  }
</script>

<div class="w-full">
  <AppCard
    padding="p-4 sm:p-5 lg:p-6"
    class="w-full"
    style="contain: layout style; content-visibility: auto; contain-intrinsic-size: auto 270px;"
  >
    <div
      bind:this={cardSurfaceEl}
      class="relative flex flex-col gap-3.5 select-none"
    >
      <!-- Header: 12-Month Tests Count & Mode Scope (left) | Less .. More Legend (right) -->
      <div class="flex flex-wrap items-center justify-between gap-2 w-full">
        <div class="flex items-baseline gap-2 min-w-0">
          <h2
            class="text-sm sm:text-base font-semibold font-mono text-tt-text tabular-nums"
          >
            {testsSubtitle}
          </h2>
          {#if modeScopeLabel}
            <span class="text-xs font-mono font-medium text-tt-text-secondary">
              · {modeScopeLabel}
            </span>
          {/if}
        </div>

        <div class="flex items-center gap-2">
          <span class="text-xs font-mono text-tt-text-secondary lowercase">
            {t("common.less")}
          </span>
          <div
            class="flex items-center gap-1"
            aria-label={t("analytics.activityGraph")}
          >
            {#each resolvedThresholds as threshold (threshold.level)}
              {@const legendTitle = formatLevelThresholdTooltip(threshold, t)}
              <span
                class={[
                  "w-3.5 h-3.5 rounded-[3px] transition-opacity duration-75",
                  resolveHeatmapLevelClass(threshold.level, false),
                ].join(" ")}
                title={legendTitle}
                aria-label={legendTitle}
              ></span>
            {/each}
          </div>
          <span class="text-xs font-mono text-tt-text-secondary lowercase">
            {t("common.more")}
          </span>
        </div>
      </div>

      <!-- Fluid 53-Column Calendar Matrix (Zero Horizontal Scrollbar) -->
      <div class="w-full flex flex-col gap-1.5">
        <div
          class="grid grid-cols-[34px_minmax(0,1fr)] sm:grid-cols-[40px_minmax(0,1fr)] gap-x-2.5 items-stretch"
        >
          <!-- Weekday Labels aligned 1:1 with 7 rows -->
          <div
            class="grid grid-rows-7 gap-[1px] sm:gap-[2px] md:gap-[3px] text-right font-mono pr-0.5"
          >
            <span aria-hidden="true"></span>
            <span
              class="flex items-center justify-end text-xs text-tt-text-secondary leading-none"
            >
              {t("analytics.weekdayMon")}
            </span>
            <span aria-hidden="true"></span>
            <span
              class="flex items-center justify-end text-xs text-tt-text-secondary leading-none"
            >
              {t("analytics.weekdayWed")}
            </span>
            <span aria-hidden="true"></span>
            <span
              class="flex items-center justify-end text-xs text-tt-text-secondary leading-none"
            >
              {t("analytics.weekdayFri")}
            </span>
            <span aria-hidden="true"></span>
          </div>

          <!-- 53 Columns × 7 Days Responsive Square Cells -->
          <div
            bind:this={gridEl}
            class="grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[1px] sm:gap-[2px] md:gap-[3px] w-full"
            role="grid"
            tabindex={-1}
            aria-label={t("analytics.activityGraph")}
            onpointerover={handleGridPointerOver}
            onpointerleave={clearSelection}
            onfocusin={handleGridFocusIn}
            onfocusout={clearSelection}
            onclick={handleGridClick}
            onkeydown={handleGridKeyDown}
          >
            {#each gridData.columns as col, cIndex (cIndex)}
              <div
                class="grid grid-rows-7 gap-[1px] sm:gap-[2px] md:gap-[3px]"
                role="row"
              >
                {#each col as cell, rIndex (`${cell.date}-${rIndex}`)}
                  <div
                    role="gridcell"
                    data-col={cIndex}
                    data-row={rIndex}
                    tabindex={cell.isFuture ? -1 : 0}
                    class={[
                      "w-full aspect-square rounded-[2px] sm:rounded-[3px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tt-primary",
                      cell.isFuture ? "" : "cursor-pointer",
                      cell.isToday && !cell.isFuture
                        ? "ring-1 ring-inset ring-tt-text/45"
                        : "",
                      resolveHeatmapLevelClass(cell.level, cell.isFuture),
                    ].join(" ")}
                    aria-label={cell.isFuture
                      ? undefined
                      : `${cell.date}: ${cell.count}`}
                  ></div>
                {/each}
              </div>
            {/each}
          </div>
        </div>

        <!-- Month Labels Row aligned 1:1 on a single locked row -->
        <div
          class="grid grid-cols-[34px_minmax(0,1fr)] sm:grid-cols-[40px_minmax(0,1fr)] gap-x-2.5 items-center pt-1"
        >
          <div aria-hidden="true"></div>
          <div
            class="grid grid-cols-[repeat(53,minmax(0,1fr))] gap-[1px] sm:gap-[2px] md:gap-[3px] h-4 items-center"
            data-heatmap-months
          >
            {#each displayMonths as m (`month-${m.colIndex}-${m.label}`)}
              {@const startCol = Math.min(m.colIndex + 1, 51)}
              <span
                class="row-start-1 text-xs font-mono text-tt-text-secondary leading-none whitespace-nowrap lowercase"
                style="grid-column-start: {startCol}; grid-row-start: 1;"
              >
                {m.label.toLowerCase()}
              </span>
            {/each}
          </div>
        </div>
      </div>

      <!-- 12-Month Window Metrics Strip -->
      <ActivityHeatmapSummaryBar
        stats={resolvedStats}
        {speedUnit}
        locale={i18n.locale}
        {formatSpeed}
      />

      <!-- Local Timezone Note (WCAG AA compliant contrast) -->
      <div class="text-xs text-tt-text-secondary text-center pt-1">
        {t("analytics.notePrefix")}
        {t("analytics.activityTimezoneNote")}
      </div>

      <!-- On-Demand Floating Layer-3 Tooltip -->
      {#if activeTooltip && activeSelection}
        <ActivityHeatmapTooltip
          tooltip={activeTooltip}
          anchorRect={activeSelection.anchorRect}
          containerSize={activeSelection.containerSize}
        />
      {/if}
    </div>
  </AppCard>
</div>

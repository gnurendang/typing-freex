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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    computeResultChartModel,
    computeTooltipPlacement,
    findClosestPointIndex,
  } from '../logic/result-chart-math.js';
  import { RESULT_CHART_DEFAULTS } from '../logic/result-layout-policy.js';
  import type { ResultTimelinePoint } from '../types/result-ui.types.js';
  import ResultChartControls from './ResultChartControls.svelte';

  const { t } = useI18n();

  interface Props {
    data: readonly ResultTimelinePoint[];
    unit?: string;
    height?: number;
  }

  let {
    data = [],
    unit = 'WPM',
    height = RESULT_CHART_DEFAULTS.viewBoxHeight,
  }: Props = $props();

  let showWpm = $state(true);
  let showRaw = $state(true);
  let showErrors = $state(true);
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    void data;
    hoveredIndex = null;
  });

  const model = $derived(
    computeResultChartModel(data, {
      viewBoxWidth: RESULT_CHART_DEFAULTS.viewBoxWidth,
      viewBoxHeight: height,
      showWpm,
      showRaw,
      showErrors,
    }),
  );

  let svgContainer = $state<HTMLElement | null>(null);
  let rafPending = false;

  function updateHoveredFromClientX(clientX: number) {
    if (model.points.length === 0 || !svgContainer) return;
    const rect = svgContainer.getBoundingClientRect();
    if (rect.width <= 0) return;
    const mouseX = clientX - rect.left;
    const svgX = (mouseX / rect.width) * model.viewBoxWidth;
    hoveredIndex = findClosestPointIndex(model.points, svgX);
  }

  function handlePointerMove(e: PointerEvent | MouseEvent) {
    if (model.points.length === 0 || !svgContainer) return;
    const clientX = e.clientX;
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      updateHoveredFromClientX(clientX);
    });
  }

  function handlePointerDown(e: PointerEvent) {
    updateHoveredFromClientX(e.clientX);
  }

  function handlePointerLeave() {
    hoveredIndex = null;
  }

  function handleChartKeyDown(e: KeyboardEvent) {
    if (model.points.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      hoveredIndex =
        hoveredIndex === null
          ? 0
          : Math.min(model.points.length - 1, hoveredIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      hoveredIndex =
        hoveredIndex === null
          ? model.points.length - 1
          : Math.max(0, hoveredIndex - 1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      hoveredIndex = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      hoveredIndex = model.points.length - 1;
    } else if (e.key === 'Escape') {
      hoveredIndex = null;
    }
  }

  const activePoint = $derived(
    hoveredIndex !== null ? (model.points[hoveredIndex] ?? null) : null,
  );

  const tooltipStyle = $derived.by(() => {
    if (!activePoint) return '';
    const placement = computeTooltipPlacement(activePoint.x, model.viewBoxWidth);
    return `left: ${placement.leftPercent}%; top: 8px; transform: ${placement.transform};`;
  });
</script>

<div class="w-full select-none" data-result-chart="true">
  <ResultChartControls
    {unit}
    totalErrors={model.totalErrors}
    {showWpm}
    {showRaw}
    {showErrors}
    ontogglewpm={() => (showWpm = !showWpm)}
    ontoggleraw={() => (showRaw = !showRaw)}
    ontoggleerrors={() => (showErrors = !showErrors)}
  />

  <!-- Chart SVG Container (Pointer + Touch + Keyboard Scrub, Zero Blue-Box Focus) -->
  <div
    bind:this={svgContainer}
    role="slider"
    aria-label={t('result.trajectory')}
    aria-valuemin={0}
    aria-valuemax={Math.max(0, model.points.length - 1)}
    aria-valuenow={hoveredIndex ?? 0}
    aria-valuetext={activePoint
      ? `${activePoint.secondLabel}, ${activePoint.wpm} ${unit}`
      : undefined}
    tabindex="0"
    class="relative w-full overflow-visible cursor-crosshair rounded-xl focus-visible:outline-none focus-visible:shadow-[inset_0_0_0_1.5px_var(--tt-result-focus-ring)]"
    onpointermove={handlePointerMove}
    onpointerdown={handlePointerDown}
    onmouseleave={handlePointerLeave}
    onblur={handlePointerLeave}
    onkeydown={handleChartKeyDown}
  >
    <svg
      viewBox={`0 0 ${model.viewBoxWidth} ${model.viewBoxHeight}`}
      class="w-full h-auto overflow-visible block"
      aria-hidden="true"
    >
      <!-- Y Axis Gridlines & Labels -->
      <g class="grid-lines">
        {#each model.yTicks as tick (tick.val)}
          <line
            x1={model.padding.left}
            y1={tick.y}
            x2={model.padding.left + model.plotWidth}
            y2={tick.y}
            stroke="var(--tt-separator)"
            stroke-opacity={tick.val === 0 ? '0.85' : '0.45'}
            stroke-dasharray={tick.val === 0 ? undefined : '3,3'}
            stroke-width="1"
          />
          <text
            x={model.padding.left - 10}
            y={tick.y + 4}
            text-anchor="end"
            font-size={RESULT_CHART_DEFAULTS.tickFontSize}
            class="fill-tt-text-secondary font-medium tabular-nums"
          >
            {tick.val}
          </text>
        {/each}
      </g>

      <!-- X Axis Labels -->
      <g class="x-ticks">
        {#each model.xTicks as tick (tick.second)}
          <text
            x={tick.x}
            y={model.padding.top + model.plotHeight + 20}
            text-anchor="middle"
            font-size={RESULT_CHART_DEFAULTS.tickFontSize}
            class="fill-tt-text-secondary font-medium tabular-nums"
          >
            {tick.label}
          </text>
        {/each}
      </g>

      <!-- Subtle Flat Area Fill Under Net Speed Curve -->
      {#if showWpm && model.wpmAreaPath}
        <path
          d={model.wpmAreaPath}
          fill="var(--tt-result-area-fill)"
          class="pointer-events-none"
        />
      {/if}

      <!-- Raw Curve (Dashed, WCAG 1.4.11 >= 3:1 contrast) -->
      {#if showRaw && model.rawPath}
        <path
          d={model.rawPath}
          fill="none"
          stroke="var(--tt-result-raw-stroke)"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-dasharray="4,4"
        />
      {/if}

      <!-- Net Curve (Solid) -->
      {#if showWpm && model.wpmPath}
        <path
          d={model.wpmPath}
          fill="none"
          stroke="var(--tt-result-speed-stroke)"
          stroke-width="2.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      {/if}

      <!-- Single-point Net / Raw dots when duration < 2s -->
      {#if model.points.length === 1 && model.points[0]}
        {@const onlyPt = model.points[0]}
        {#if showRaw}
          <circle
            cx={onlyPt.x}
            cy={onlyPt.yRaw}
            r="4"
            fill="var(--tt-surface-2)"
            stroke="var(--tt-result-raw-stroke)"
            stroke-width="2"
          />
        {/if}
        {#if showWpm}
          <circle
            cx={onlyPt.x}
            cy={onlyPt.yWpm}
            r="5"
            fill="var(--tt-result-speed-stroke)"
            stroke="var(--tt-surface)"
            stroke-width="2"
          />
        {/if}
      {/if}

      <!-- Error Markers (Semantic Status Red ✕ on Timeline) -->
      {#if showErrors}
        <g class="error-markers pointer-events-none" data-chart-error-markers="true">
          {#each model.errorPoints as err (err.index)}
            <circle
              cx={err.x}
              cy={err.yWpm}
              r="7.5"
              class="fill-status-red/20"
            />
            <circle
              cx={err.x}
              cy={err.yWpm}
              r="5"
              class="fill-status-red stroke-tt-surface stroke-[1.5]"
            />
            <line
              x1={err.x - 2.2}
              y1={err.yWpm - 2.2}
              x2={err.x + 2.2}
              y2={err.yWpm + 2.2}
              stroke="var(--tt-result-marker-glyph)"
              stroke-width="1.5"
              stroke-linecap="round"
            />
            <line
              x1={err.x + 2.2}
              y1={err.yWpm - 2.2}
              x2={err.x - 2.2}
              y2={err.yWpm + 2.2}
              stroke="var(--tt-result-marker-glyph)"
              stroke-width="1.5"
              stroke-linecap="round"
            />
          {/each}
        </g>
      {/if}

      <!-- Active Tracking Crosshair Guide Line -->
      {#if activePoint}
        <g class="crosshair-guide pointer-events-none">
          <line
            x1={activePoint.x}
            y1={model.padding.top}
            x2={activePoint.x}
            y2={model.padding.top + model.plotHeight}
            stroke="var(--tt-result-speed-stroke)"
            stroke-opacity="0.7"
            stroke-width="1.5"
            stroke-dasharray="3,3"
          />

          {#if showRaw}
            <circle
              cx={activePoint.x}
              cy={activePoint.yRaw}
              r="4"
              fill="var(--tt-surface-2)"
              stroke="var(--tt-text)"
              stroke-width="2"
            />
          {/if}

          {#if showWpm}
            <circle
              cx={activePoint.x}
              cy={activePoint.yWpm}
              r="5"
              fill="var(--tt-result-speed-stroke)"
              stroke="var(--tt-surface)"
              stroke-width="2"
            />
          {/if}
        </g>
      {/if}
    </svg>

    <!-- Solid Layer-3 Hover / Scrub Tooltip (Zero Backdrop Blur, 12px Marker Clearance) -->
    {#if activePoint}
      <div
        class="absolute pointer-events-none z-30 motion-safe:transition-[transform,left] motion-safe:duration-75 ease-out"
        style={tooltipStyle}
        data-chart-tooltip="true"
      >
        <div class="px-3 py-2 rounded-xl bg-tt-surface-elevated border border-tt-separator/75 shadow-sm text-[0.8125rem] select-none space-y-1 min-w-[152px]">
          <div class="flex items-center justify-between gap-3 pb-1 border-b border-tt-separator/45 font-semibold text-tt-text tabular-nums">
            <span>{t('result.chartTimeAxis', { second: activePoint.second })}</span>
            {#if activePoint.errors > 0}
              <span class="text-tt-result-error-fg font-bold">
                {t('result.chartErrCount', { count: activePoint.errors })}
              </span>
            {/if}
          </div>

          {#if showWpm}
            <div class="flex items-center justify-between gap-3 text-tt-result-speed-fg font-bold tabular-nums">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-0.5 rounded-full bg-tt-result-speed-stroke inline-block shrink-0" aria-hidden="true"></span>
                <span>{unit}:</span>
              </span>
              <span>{activePoint.wpm}</span>
            </div>
          {/if}

          {#if showRaw}
            <div class="flex items-center justify-between gap-3 text-tt-text-secondary tabular-nums">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-0 border-t-2 border-dashed border-tt-result-raw-stroke inline-block shrink-0" aria-hidden="true"></span>
                <span>{t('result.chartRawTooltip')}</span>
              </span>
              <span class="font-semibold text-tt-text">{activePoint.rawWpm}</span>
            </div>
          {/if}

          {#if showErrors && activePoint.errors > 0}
            <div class="flex items-center justify-between gap-3 text-tt-result-error-fg font-semibold pt-0.5 tabular-nums">
              <span>{t('result.chartErrorsTooltip')}</span>
              <span class="font-bold">✕ {activePoint.errors}</span>
            </div>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>

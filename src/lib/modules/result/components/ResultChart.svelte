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
  import type { ResultTimelinePoint } from '../types/result-ui.types.js';

  const { t } = useI18n();

  interface Props {
    data: readonly ResultTimelinePoint[];
    unit?: string;
    height?: number;
  }

  let {
    data = [],
    unit = 'WPM',
    height = 196,
  }: Props = $props();

  const componentId = $props.id();
  const gradientId = `result-chart-grad-${componentId}`;

  let showWpm = $state(true);
  let showRaw = $state(true);
  let showErrors = $state(true);
  let hoveredIndex = $state<number | null>(null);

  const model = $derived(
    computeResultChartModel(data, {
      viewBoxWidth: 720,
      viewBoxHeight: height,
      showWpm,
      showRaw,
      showErrors,
    }),
  );

  let svgContainer = $state<HTMLElement | null>(null);
  let cachedRect: DOMRect | null = null;
  let rafPending = false;

  function handlePointerMove(e: PointerEvent | MouseEvent) {
    if (model.points.length === 0 || !svgContainer) return;
    const clientX = e.clientX;
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(() => {
      rafPending = false;
      if (!svgContainer) return;
      cachedRect = svgContainer.getBoundingClientRect();
      if (cachedRect.width <= 0) return;
      const mouseX = clientX - cachedRect.left;
      const svgX = (mouseX / cachedRect.width) * model.viewBoxWidth;
      hoveredIndex = findClosestPointIndex(model.points, svgX);
    });
  }

  function handlePointerLeave() {
    cachedRect = null;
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
  <!-- Header / Interactive Series Toggles -->
  <div class="flex flex-wrap items-center justify-between gap-2 mb-2.5">
    <div class="flex flex-wrap items-center gap-2">
      <!-- Net Speed Toggle -->
      <button
        type="button"
        aria-pressed={showWpm}
        title={t('result.chartToggleNet', {
          action: showWpm ? t('result.chartActionHide') : t('result.chartActionShow'),
        })}
        class={[
          'min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[0.8125rem] transition-[background-color,border-color,opacity] duration-150 cursor-pointer',
          showWpm
            ? 'bg-tt-primary/12 border-tt-primary/35 text-tt-primary font-semibold'
            : 'opacity-50 border-tt-separator/60 hover:opacity-80 text-tt-text-secondary line-through',
        ].join(' ')}
        onclick={() => (showWpm = !showWpm)}
      >
        <span class="w-2.5 h-2.5 rounded-full bg-tt-primary inline-block shrink-0" aria-hidden="true"></span>
        <span>{(unit || 'WPM').toLowerCase()}</span>
      </button>

      <!-- Raw Speed Toggle -->
      <button
        type="button"
        aria-pressed={showRaw}
        title={t('result.chartToggleRaw', {
          action: showRaw ? t('result.chartActionHide') : t('result.chartActionShow'),
        })}
        class={[
          'min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[0.8125rem] transition-[background-color,border-color,opacity] duration-150 cursor-pointer',
          showRaw
            ? 'bg-tt-surface-2 border-tt-separator/70 text-tt-text font-semibold'
            : 'opacity-50 border-tt-separator/60 hover:opacity-80 text-tt-text-secondary line-through',
        ].join(' ')}
        onclick={() => (showRaw = !showRaw)}
      >
        <span
          class="w-3.5 h-0 border-t-2 border-dashed border-tt-text-secondary inline-block shrink-0"
          aria-hidden="true"
        ></span>
        <span>{t('result.chartRawLabel')}</span>
      </button>

      <!-- Errors Toggle -->
      <button
        type="button"
        aria-pressed={showErrors}
        title={t('result.chartToggleErrors', {
          action: showErrors ? t('result.chartActionHide') : t('result.chartActionShow'),
        })}
        class={[
          'min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[0.8125rem] transition-[background-color,border-color,opacity] duration-150 cursor-pointer',
          showErrors
            ? 'bg-status-red/12 border-status-red/35 text-status-red font-semibold'
            : 'opacity-50 border-tt-separator/60 hover:opacity-80 text-tt-text-secondary line-through',
        ].join(' ')}
        onclick={() => (showErrors = !showErrors)}
      >
        <span class="font-bold leading-none" aria-hidden="true">✕</span>
        <span class="tabular-nums">{t('result.chartErrorsLabel', { count: model.totalErrors })}</span>
      </button>
    </div>

    <span class="text-[0.8125rem] text-tt-text-secondary hidden lg:inline-block">
      {t('result.chartScrubHint')}
    </span>
  </div>

  <!-- Chart SVG Container (Pointer + Keyboard Scrub) -->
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
    class="relative w-full overflow-hidden cursor-crosshair rounded-xl focus-visible:outline-2 focus-visible:outline-tt-focus-ring"
    onpointermove={handlePointerMove}
    onmouseleave={handlePointerLeave}
    onblur={handlePointerLeave}
    onkeydown={handleChartKeyDown}
  >
    <svg
      viewBox={`0 0 ${model.viewBoxWidth} ${model.viewBoxHeight}`}
      class="w-full h-auto overflow-visible block"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--tt-primary)" stop-opacity="0.28" />
          <stop offset="65%" stop-color="var(--tt-primary)" stop-opacity="0.06" />
          <stop offset="100%" stop-color="var(--tt-primary)" stop-opacity="0.0" />
        </linearGradient>
      </defs>

      <!-- Y Axis Gridlines & Labels -->
      <g class="grid-lines">
        {#each model.yTicks as tick (tick.val)}
          <line
            x1={model.padding.left}
            y1={tick.y}
            x2={model.padding.left + model.plotWidth}
            y2={tick.y}
            stroke="currentColor"
            class="text-tt-separator/45"
            stroke-dasharray={tick.val === 0 ? undefined : '3,3'}
            stroke-width="1"
          />
          <text
            x={model.padding.left - 8}
            y={tick.y + 4}
            text-anchor="end"
            class="text-xs fill-tt-text-secondary font-medium tabular-nums"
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
            y={model.padding.top + model.plotHeight + 18}
            text-anchor="middle"
            class="text-xs fill-tt-text-secondary tabular-nums"
          >
            {tick.label}
          </text>
        {/each}
      </g>

      <!-- Net Area Gradient Fill -->
      {#if showWpm && model.wpmAreaPath}
        <path
          d={model.wpmAreaPath}
          fill={`url(#${gradientId})`}
          class="pointer-events-none"
        />
      {/if}

      <!-- Raw Curve (Dashed, WCAG 1.4.11 >= 3:1 contrast) -->
      {#if showRaw && model.rawPath}
        <path
          d={model.rawPath}
          fill="none"
          stroke="currentColor"
          stroke-opacity="0.85"
          class="text-tt-text-secondary"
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
          stroke="var(--tt-primary)"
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
            class="fill-tt-surface-2 stroke-tt-text-secondary stroke-2"
          />
        {/if}
        {#if showWpm}
          <circle
            cx={onlyPt.x}
            cy={onlyPt.yWpm}
            r="5"
            class="fill-tt-primary stroke-tt-surface stroke-2"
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
              r="8"
              class="fill-status-red/25"
            />
            <circle
              cx={err.x}
              cy={err.yWpm}
              r="5"
              class="fill-status-red stroke-tt-surface stroke-1.5"
            />
            <line
              x1={err.x - 2.2}
              y1={err.yWpm - 2.2}
              x2={err.x + 2.2}
              y2={err.yWpm + 2.2}
              stroke="white"
              stroke-width="1.5"
              stroke-linecap="round"
            />
            <line
              x1={err.x + 2.2}
              y1={err.yWpm - 2.2}
              x2={err.x - 2.2}
              y2={err.yWpm + 2.2}
              stroke="white"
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
            stroke="currentColor"
            class="text-tt-primary/60"
            stroke-width="1.5"
            stroke-dasharray="3,3"
          />

          {#if showRaw}
            <circle
              cx={activePoint.x}
              cy={activePoint.yRaw}
              r="4"
              class="fill-tt-surface-2 stroke-tt-text stroke-2"
            />
          {/if}

          {#if showWpm}
            <circle
              cx={activePoint.x}
              cy={activePoint.yWpm}
              r="5"
              class="fill-tt-primary stroke-tt-surface stroke-2"
            />
          {/if}
        </g>
      {/if}
    </svg>

    <!-- Solid Layer-3 Hover / Scrub Tooltip (Zero Backdrop Blur) -->
    {#if activePoint}
      <div
        class="absolute pointer-events-none z-30 transition-[transform,left,top] duration-75 ease-out"
        style={tooltipStyle}
        data-chart-tooltip="true"
      >
        <div class="px-3 py-2 rounded-xl bg-tt-surface-elevated border border-tt-separator/70 shadow-md text-[0.8125rem] select-none space-y-1 min-w-[148px]">
          <div class="flex items-center justify-between gap-3 pb-1 border-b border-tt-separator/45 font-semibold text-tt-text tabular-nums">
            <span>{t('result.chartTimeAxis', { second: activePoint.second })}</span>
            {#if activePoint.errors > 0}
              <span class="text-status-red font-bold">
                {t('result.chartErrCount', { count: activePoint.errors })}
              </span>
            {/if}
          </div>

          {#if showWpm}
            <div class="flex items-center justify-between gap-3 text-tt-primary font-bold tabular-nums">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2 h-2 rounded-full bg-tt-primary inline-block" aria-hidden="true"></span>
                <span>{unit}:</span>
              </span>
              <span>{activePoint.wpm}</span>
            </div>
          {/if}

          {#if showRaw}
            <div class="flex items-center justify-between gap-3 text-tt-text-secondary tabular-nums">
              <span class="inline-flex items-center gap-1.5">
                <span class="w-2.5 h-0 border-t-2 border-dashed border-tt-text-secondary inline-block" aria-hidden="true"></span>
                <span>{t('result.chartRawTooltip')}</span>
              </span>
              <span class="font-semibold text-tt-text">{activePoint.rawWpm}</span>
            </div>
          {/if}

          {#if showErrors && activePoint.errors > 0}
            <div class="flex items-center justify-between gap-3 text-status-red font-semibold pt-0.5 tabular-nums">
              <span>{t('result.chartErrorsTooltip')}</span>
              <span class="font-bold">✕ {activePoint.errors}</span>
            </div>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>

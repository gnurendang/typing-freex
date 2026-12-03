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
  import {
    computeFloatingTooltipPosition,
    type ActivityTooltipViewModel,
    type RectBox,
    type SizeBox,
  } from "../logic/activity-heatmap-presenter";

  interface Props {
    tooltip: ActivityTooltipViewModel;
    anchorRect: RectBox;
    containerSize: SizeBox;
  }

  const { tooltip, anchorRect, containerSize }: Props = $props();

  const { t } = useI18n();

  let tooltipEl: HTMLDivElement | null = $state(null);
  let measuredSize = $state<SizeBox>({ width: 224, height: 92 });

  $effect(() => {
    void tooltip.dateKey;
    void tooltip.metrics.length;
    if (!tooltipEl) return;
    const width = tooltipEl.offsetWidth || 224;
    const height = tooltipEl.offsetHeight || 92;
    if (width !== measuredSize.width || height !== measuredSize.height) {
      measuredSize = { width, height };
    }
  });

  const coords = $derived(
    computeFloatingTooltipPosition(anchorRect, containerSize, measuredSize),
  );
</script>

<div
  bind:this={tooltipEl}
  role="tooltip"
  class="pointer-events-none absolute top-0 left-0 z-30 min-w-[196px] max-w-[264px] rounded-lg border border-tt-separator bg-tt-surface-elevated px-3 py-2 shadow-subtle select-none"
  style="transform: translate3d({coords.x}px, {coords.y}px, 0);"
>
  <div class="flex items-center justify-between gap-2">
    <span class="text-xs font-semibold font-mono text-tt-text leading-snug">
      {tooltip.headline}
    </span>
    {#if tooltip.isToday}
      <span class="text-[11px] font-mono font-semibold text-tt-primary shrink-0">
        {t("analytics.heatmapTodayBadge")}
      </span>
    {/if}
  </div>

  {#if tooltip.hasActivity && tooltip.metrics.length > 0}
    <dl class="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 border-t border-tt-separator/45 pt-1.5 text-xs font-mono">
      {#each tooltip.metrics as row (row.label)}
        <div class="flex flex-col min-w-0">
          <dt class="text-[11px] text-tt-text-secondary leading-tight truncate">{row.label}</dt>
          <dd class="text-xs font-semibold text-tt-text tabular-nums leading-tight">{row.value}</dd>
        </div>
      {/each}
    </dl>
  {/if}
</div>

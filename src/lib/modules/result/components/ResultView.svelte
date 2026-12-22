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
  import { AppPage } from '#lib/shared/ui/index.js';
  import { useResultController } from '../controllers/result.controller.svelte.js';
  import {
    RESULT_PAGE_MAX_WIDTH,
    resolveResultStageClasses,
  } from '../logic/result-layout-policy.js';
  import ResultHeader from './ResultHeader.svelte';
  import ResultHeroSummary from './ResultHeroSummary.svelte';
  import ResultChart from './ResultChart.svelte';
  import ResultTelemetryStrip from './ResultTelemetryStrip.svelte';
  import ResultActions from './ResultActions.svelte';
  import ResultEmptyState from './ResultEmptyState.svelte';

  interface Props {
    uuid?: string | null;
  }

  let { uuid = null }: Props = $props();

  const { t } = useI18n();
  const controller = useResultController();

  $effect(() => {
    controller.syncRouteUuid(uuid);
  });

  function handleKeyDown(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      void controller.startNextTest();
    }
  }
</script>

<svelte:window onkeydown={handleKeyDown} />

<AppPage
  maxWidth={RESULT_PAGE_MAX_WIDTH}
  verticalAlign="center"
  class="select-none motion-safe:animate-fade-in"
>
  {#if controller.isLoading}
    <div
      class="py-12 text-center text-sm text-tt-text-secondary font-medium"
      role="status"
      data-result-loading="true"
    >
      {t('result.loadingResult')}
    </div>
  {:else if controller.vm}
    {@const vm = controller.vm}
    {@const hasChart = vm.timelineChartData.length > 0}
    <div class="flex flex-col gap-5" data-result-content="true">
      <!-- Screen Reader Live Announcement -->
      <div class="sr-only" aria-live="polite" role="status">
        {vm.announcementText}
      </div>

      <!-- Status Title, Context Metadata & Wrappable Source Attribution -->
      <ResultHeader header={vm.header} />

      <!-- Unified Layer-2 Stage: Hero Metrics Left + Interactive Trajectory Right -->
      <section class={resolveResultStageClasses(hasChart)} data-result-stage="true">
        <ResultHeroSummary hero={vm.hero} {hasChart} />

        {#if hasChart}
          <div class="min-w-0">
            <ResultChart
              data={vm.timelineChartData}
              unit={vm.hero.speedUnitLabel}
            />
          </div>
        {/if}
      </section>

      <!-- Proportional 1px-Divided Telemetry Ledger Strip -->
      <ResultTelemetryStrip telemetry={vm.telemetry} />

      <!-- Save Status Notice + Single Centered Repeat Action -->
      <ResultActions
        actions={vm.actions}
        saveNotice={vm.saveNotice}
        onrepeat={controller.startNextTest}
      />
    </div>
  {:else}
    <ResultEmptyState loadError={controller.loadError} onstart={controller.startNextTest} />
  {/if}
</AppPage>

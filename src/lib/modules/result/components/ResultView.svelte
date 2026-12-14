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
  import { useResultController } from '../controllers/result.controller.svelte.js';
  import ResultHeader from './ResultHeader.svelte';
  import ResultHeroSummary from './ResultHeroSummary.svelte';
  import ResultChart from './ResultChart.svelte';
  import ResultTelemetryStrip from './ResultTelemetryStrip.svelte';
  import ResultActions from './ResultActions.svelte';
  import { AppButton, AppPage } from '#lib/shared/ui/index.js';
  import { ArrowRight, Keyboard } from 'phosphor-svelte';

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

<AppPage maxWidth="max-w-6xl" class="select-none animate-fade-in">
  {#if controller.isLoading}
    <div
      class="py-20 text-center text-sm text-tt-text-secondary font-medium"
      role="status"
      data-result-loading="true"
    >
      {t('result.loadingResult')}
    </div>
  {:else if controller.vm}
    {@const vm = controller.vm}
    {@const hasChart = vm.timelineChartData.length > 0}
    <div class="flex flex-col gap-5">
      <!-- Screen Reader Live Announcement -->
      <div class="sr-only" aria-live="polite" role="status">
        {vm.announcementText}
      </div>

      <!-- Status Title, Context Metadata & Wrappable Source Attribution -->
      <ResultHeader header={vm.header} />

      <!-- Unified Layer-2 Stage: Hero Metrics Left + Interactive Trajectory Right -->
      <section
        class={[
          'rounded-2xl bg-tt-surface border border-tt-separator/45 p-5 sm:p-6 grid gap-5 md:gap-6 items-center',
          hasChart
            ? 'grid-cols-1 md:grid-cols-[200px_minmax(0,1fr)] lg:grid-cols-[220px_minmax(0,1fr)]'
            : 'grid-cols-1 justify-items-center',
        ].join(' ')}
        data-result-stage="true"
      >
        <ResultHeroSummary hero={vm.hero} {hasChart} />

        {#if hasChart}
          <div class="min-w-0">
            <ResultChart
              data={vm.timelineChartData}
              unit={vm.hero.speedUnitLabel}
              height={196}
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
    <!-- Empty / Not-Found Fallback (Zero Fake Zeros) -->
    <section
      class="max-w-lg mx-auto py-16 text-center flex flex-col items-center gap-4"
      data-result-empty="true"
    >
      <div class="w-12 h-12 rounded-2xl bg-tt-surface border border-tt-separator/50 flex items-center justify-center text-tt-primary">
        <Keyboard class="w-6 h-6" aria-hidden="true" />
      </div>
      <div class="space-y-1.5">
        <h1 class="text-2xl font-bold tracking-tight text-tt-text">
          {controller.loadError ? t('result.resultNotFound') : t('result.emptyTitle')}
        </h1>
        <p class="text-sm text-tt-text-secondary leading-relaxed">
          {t('result.emptyDesc')}
        </p>
      </div>
      <AppButton
        inline
        variant="primary"
        class="min-h-[44px] px-6 rounded-xl font-semibold gap-2"
        onclick={controller.startNextTest}
      >
        <span>{t('result.startTyping')}</span>
        <ArrowRight class="w-4 h-4 shrink-0" aria-hidden="true" />
      </AppButton>
    </section>
  {/if}
</AppPage>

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
  /**
   * Global Bottles-Inspired About Dialog Orchestrator.
   * - Lazily imported on demand from `WindowChromeFrame.svelte` (0 KB Initial JS impact)
   * - Works globally across every route/mode (/welcome, /main-menu, /mode-select, /, /learning, /settings)
   * - Zero decorative badges, zero nested card cages, zero blur filters, >= 0.8125rem text
   */
  import { onDestroy } from 'svelte';
  import { ArrowLeft, X as PhX } from 'phosphor-svelte';
  import { APP_VERSION } from '$core/app/app-version';
  import { playMenuCancel } from '#lib/shared/audio/menu-sfx.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppDialog } from '#lib/shared/ui/index.js';
  import { createAboutController } from '../controllers/about.controller.svelte.js';
  import { buildAboutDialogViewModel } from '../logic/about-dialog-presenter.js';
  import type { AboutOverviewRowAction } from '../types/about-ui.types.js';
  import AboutOverview from './AboutOverview.svelte';
  import AboutSubView from './AboutSubView.svelte';

  interface Props {
    opened: boolean;
    onclose: () => void;
  }

  let { opened, onclose }: Props = $props();

  const { t } = useI18n();
  const controller = createAboutController();

  const viewModel = $derived(
    buildAboutDialogViewModel({
      activeView: controller.activeView,
      currentVersion: APP_VERSION,
      distribution: controller.distribution,
      copyState: controller.copyState,
      launchState: controller.launchState,
    }),
  );

  $effect(() => {
    if (opened) {
      void controller.ensureDistributionLoaded();
    } else {
      controller.resetTransientState();
    }
  });

  $effect(() => {
    if (!opened || typeof window === 'undefined') return;
    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && controller.activeView !== 'overview') {
        e.preventDefault();
        e.stopPropagation();
        controller.goBack();
      }
    };
    window.addEventListener('keydown', onKeydown, true);
    return () => {
      window.removeEventListener('keydown', onKeydown, true);
    };
  });

  onDestroy(() => {
    controller.dispose();
  });

  function handleClose() {
    playMenuCancel();
    onclose();
  }

  function handleRowAction(action: AboutOverviewRowAction) {
    if (action.kind === 'subview') {
      controller.navigateTo(action.target);
    } else {
      void controller.openExternalLink(action.url);
    }
  }
</script>

<AppDialog
  {opened}
  onclose={handleClose}
  size="md"
  maxWidth="max-w-[460px]"
  showCloseButton={false}
  panelClass="[contain:layout_style]"
>
  <div class="flex flex-col gap-3">
    <!-- Bottles / Adwaita Compact Modal Header -->
    <div class="flex items-center justify-between gap-2 min-h-[44px] -mt-1">
      {#if !viewModel.isOverview}
        <button
          type="button"
          data-about-action="back"
          aria-label={t('common.back')}
          class="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-tt-focus-ring"
          onclick={() => controller.goBack()}
        >
          <ArrowLeft class="w-4 h-4" weight="bold" aria-hidden="true" />
        </button>
      {:else}
        <span class="w-11 shrink-0" aria-hidden="true"></span>
      {/if}

      <h2 class="text-base font-bold text-tt-text tracking-tight text-center leading-snug">
        {#if viewModel.subViewTitleKey}
          {t(viewModel.subViewTitleKey)}
        {:else}
          <span class="sr-only">{t('settings.about')}</span>
        {/if}
      </h2>

      <button
        type="button"
        data-about-action="close"
        aria-label={t('common.close')}
        class="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer shrink-0 focus-visible:outline-2 focus-visible:outline-tt-focus-ring"
        onclick={handleClose}
      >
        <PhX class="w-4 h-4" weight="bold" aria-hidden="true" />
      </button>
    </div>

    {#if viewModel.isOverview}
      <AboutOverview
        {viewModel}
        onCopyDiagnostic={() => void controller.copyDiagnosticSummary()}
        onRowAction={handleRowAction}
      />
    {:else}
      <AboutSubView {viewModel} />
    {/if}
  </div>
</AppDialog>

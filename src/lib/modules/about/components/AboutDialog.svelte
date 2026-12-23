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
   * Global Bottles-Inspired About Dialog Orchestrator (Stage 4 of About UNIX Pipeline).
   * - Lazily imported on demand from `WindowChromeFrame.svelte` (0 KB Initial JS impact)
   * - Imports pre-parsed single-version `virtual:current-changelog` strictly inside this lazy chunk
   * - Zero decorative badges, zero nested card cages, zero blur filters, zero blue-box outlines
   */
  import { onDestroy } from 'svelte';
  import currentChangelog from 'virtual:current-changelog';
  import { ArrowLeft, X as PhX } from 'phosphor-svelte';
  import { APP_VERSION } from '$core/app/app-version';
  import { playMenuCancel } from '#lib/shared/audio/menu-sfx.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppDialog } from '#lib/shared/ui/index.js';
  import { createAboutController } from '../controllers/about.controller.svelte.js';
  import { buildAboutDialogViewModel } from '../logic/about-dialog-presenter.js';
  import type { AboutOverviewRowAction } from '../types/about-ui.types.js';
  import AboutCreditsView from './AboutCreditsView.svelte';
  import AboutDetailsView from './AboutDetailsView.svelte';
  import AboutLegalView from './AboutLegalView.svelte';
  import AboutOverview from './AboutOverview.svelte';
  import AboutWhatsNewView from './AboutWhatsNewView.svelte';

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
      currentChangelog,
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
  maxWidth={viewModel.activeView === 'whats-new' ? 'max-w-[560px]' : 'max-w-[480px]'}
  showCloseButton={false}
  panelClass="[contain:layout_style]"
>
  <div class="flex flex-col gap-3 min-w-0 w-full">
    <!-- Bottles / Adwaita Compact Modal Header -->
    <div class="flex items-center justify-between gap-2 min-h-[44px] -mt-1">
      {#if !viewModel.isOverview}
        <button
          type="button"
          data-about-action="back"
          aria-label={t('common.back')}
          class="min-h-[44px] min-w-[44px] -ml-2 rounded-xl flex items-center justify-center text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer shrink-0"
          onclick={() => controller.goBack()}
        >
          <ArrowLeft class="w-4 h-4" weight="bold" aria-hidden="true" />
        </button>
      {:else}
        <span class="w-11 shrink-0" aria-hidden="true"></span>
      {/if}

      <h2 class="text-base font-bold text-tt-text tracking-tight text-center leading-snug min-w-0 break-words">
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
        class="min-h-[44px] min-w-[44px] -mr-2 rounded-xl flex items-center justify-center text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2 motion-safe:transition-colors duration-150 cursor-pointer shrink-0"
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
    {:else if viewModel.activeView === 'whats-new'}
      <AboutWhatsNewView whatsNew={viewModel.whatsNew} />
    {:else if viewModel.activeView === 'details'}
      <AboutDetailsView rows={viewModel.detailRows} />
    {:else if viewModel.activeView === 'legal'}
      <AboutLegalView licenseCopyright={viewModel.licenseCopyright} />
    {:else if viewModel.activeView === 'credits'}
      <AboutCreditsView credits={viewModel.credits} />
    {/if}
  </div>
</AppDialog>

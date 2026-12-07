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
   * Pure `$props()` Backup & Export Card (`DataToolsExportCard.svelte`).
   * Flat single-surface `<AppCard>` with 1px hairline separation, editorial `<dl>` summary,
   * >= 0.8125rem (13px) typography, zero nested card cages, and >= 44px touch targets.
   */
  import { Check, CheckCircle, Copy, DownloadSimple, Export } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppCard } from '#lib/shared/ui/index.js';
  import type { DataToolsExportViewModel } from '../types/data-tools-ui.types.js';

  interface Props {
    viewModel: DataToolsExportViewModel;
    onExport: () => void;
    onCopyHash: (hash: string) => void;
  }

  let { viewModel, onExport, onCopyHash }: Props = $props();

  const { t } = useI18n();
</script>

<AppCard padding="p-5 sm:p-6" class="h-full flex flex-col justify-between gap-5">
  <div class="space-y-4">
    <!-- Flat Card Header -->
    <div class="flex items-start gap-3">
      <DownloadSimple class="w-5 h-5 text-tt-primary shrink-0 mt-1" weight="bold" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <h3 class="text-base sm:text-lg font-semibold text-tt-text leading-snug">
          {t('dataTools.exportTitle')}
        </h3>
        <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary mt-0.5 leading-snug">
          {t('dataTools.exportSubtitle')}
        </p>
      </div>
    </div>

    <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary leading-relaxed">
      {t('dataTools.exportDesc')}
    </p>

    <!-- Status / Summary Flow (1px Hairline Divider, Zero Nested Boxes) -->
    <div class="border-t border-tt-separator/45 pt-4">
      {#if viewModel.state === 'saved'}
        <div role="status" class="border-l-2 border-tt-success pl-3.5 space-y-2.5">
          <div class="flex items-center gap-2 text-sm font-semibold text-tt-success">
            <CheckCircle class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t('dataTools.exportSavedTitle')}</span>
          </div>

          <dl class="space-y-1.5 text-[0.8125rem]">
            <div class="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-3">
              <dt class="text-tt-text-secondary shrink-0">{t('dataTools.fileLabel')}</dt>
              <dd class="font-mono text-tt-text break-all">{viewModel.fileName}</dd>
            </div>
            {#if viewModel.locationPath}
              <div class="flex flex-col sm:flex-row sm:justify-between gap-0.5 sm:gap-3">
                <dt class="text-tt-text-secondary shrink-0">{t('dataTools.locationLabel')}</dt>
                <dd class="font-mono text-tt-text break-all">{viewModel.locationPath}</dd>
              </div>
            {/if}
            <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div class="flex items-center gap-2 min-w-0">
                <dt class="text-tt-text-secondary shrink-0">SHA-256</dt>
                <dd
                  class="font-mono tabular-nums text-tt-text break-all"
                  title={viewModel.sha256Full}
                >
                  {viewModel.sha256Preview}
                </dd>
              </div>
              <AppButton
                variant="ghost"
                size="small"
                class="min-h-[44px] px-3 text-[0.8125rem] shrink-0"
                data-datatools-action="copy-hash"
                onclick={() => onCopyHash(viewModel.sha256Full)}
              >
                {#if viewModel.copiedHash}
                  <Check class="w-4 h-4 text-tt-success shrink-0" weight="bold" aria-hidden="true" />
                  <span>{t('dataTools.copiedTooltip')}</span>
                {:else}
                  <Copy class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
                  <span>{t('dataTools.copyChecksumLabel')}</span>
                {/if}
              </AppButton>
            </div>
          </dl>
        </div>
      {:else}
        <div class="space-y-1">
          <h4 class="text-[0.8125rem] sm:text-sm font-semibold text-tt-text">
            {t('dataTools.destinationTitle')}
          </h4>
          <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary leading-relaxed">
            {t('dataTools.destinationDesc')}
          </p>
        </div>
      {/if}
    </div>
  </div>

  <!-- Primary Action -->
  <div class="pt-1">
    <AppButton
      variant="primary"
      size="large"
      block
      class="min-h-[44px] font-semibold"
      data-datatools-action="export-backup"
      disabled={viewModel.isBusy}
      onclick={onExport}
    >
      <Export class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
      <span>{t(viewModel.buttonLabelKey)}</span>
    </AppButton>
  </div>
</AppCard>

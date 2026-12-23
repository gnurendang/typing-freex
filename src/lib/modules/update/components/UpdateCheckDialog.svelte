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
   * Bottles-Inspired Software Updates Dialog (Stage 4d of Update UNIX Pipeline).
   * - Lazily imported on demand from `WindowChromeFrame.svelte` (0 KB Initial JS impact)
   * - Strictly manual in-app download/install via Rust-only `tauri-plugin-updater` 2.14.1
   * - Flat Layer 2 specification sheet with 1px dividers, semantic `--tt-update-*` tokens,
   *   >= 0.8125rem (13px) typography, zero badges, zero nested card cages, zero blur.
   */
  import {
    ArrowClockwise,
    ArrowCircleUp,
    ArrowSquareOut,
    Check,
    CheckCircle,
    DownloadSimple,
    EyeSlash,
    WarningCircle,
    WifiSlash,
  } from 'phosphor-svelte';
  import { APP_VERSION } from '$core/app/app-version';
  import { playMenuCancel } from '#lib/shared/audio/menu-sfx.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { typingActivity } from '#lib/shared/stores/typing-activity.svelte.js';
  import { AppButton, AppDialog, AppToggle } from '#lib/shared/ui/index.js';
  import { updateController } from '../controllers/update.controller.svelte.js';
  import { buildUpdateDialogViewModel } from '../logic/update-presenter.js';
  import UpdateProgressSection from './UpdateProgressSection.svelte';

  interface Props {
    opened: boolean;
    onclose: () => void;
  }

  let { opened, onclose }: Props = $props();

  const { t } = useI18n();

  const viewModel = $derived(
    buildUpdateDialogViewModel({
      status: updateController.status,
      currentVersion: APP_VERSION,
      latestTag: updateController.latestTag,
      publishedAt: updateController.publishedAt,
      distribution: updateController.distribution,
      assets: updateController.assets,
      autoCheckEnabled: updateController.autoCheckEnabled,
      isSkipped: Boolean(
        updateController.skippedVersion &&
          updateController.latestTag &&
          !updateController.hasAvailableUpdate,
      ),
      lastCheckedAtMs: updateController.lastCheckedAtMs,
      launchState: updateController.launchState,
      errorMessage: updateController.errorMessage,
      capability: updateController.capability,
      installPhase: updateController.installPhase,
      downloadedBytes: updateController.downloadedBytes,
      totalBytes: updateController.totalBytes,
      installErrorCode: updateController.installErrorCode,
      installErrorMessage: updateController.installErrorMessage,
      isTypingBlocked: updateController.isTypingBlocked && Boolean(typingActivity.isTyping),
    }),
  );

  $effect(() => {
    if (opened && updateController.status === 'idle') {
      void updateController.checkNow({ manual: true });
    }
    if (!opened) {
      updateController.resetTransientDialogState();
    }
  });

  function handleClose() {
    playMenuCancel();
    onclose();
  }
</script>

<AppDialog
  {opened}
  title={t('update.modalTitle')}
  onclose={handleClose}
  showCloseButton={true}
  size="lg"
  maxWidth="max-w-[540px]"
  panelClass="[contain:layout_style]"
>
  <div class="flex flex-col gap-4">
    <!-- Hero Status Header (Zero decorative eyebrow, direct h4 heading) -->
    <div class="flex items-start gap-3.5 px-1">
      <div class="shrink-0 mt-0.5" aria-hidden="true">
        {#if viewModel.statusTone === 'success'}
          <CheckCircle class="w-8 h-8 text-tt-success" weight="fill" />
        {:else if viewModel.statusTone === 'warning'}
          {#if viewModel.status === 'offline'}
            <WifiSlash class="w-8 h-8 text-status-orange" weight="bold" />
          {:else}
            <WarningCircle class="w-8 h-8 text-status-orange" weight="bold" />
          {/if}
        {:else}
          <ArrowCircleUp class="w-8 h-8 text-tt-primary" weight="fill" />
        {/if}
      </div>

      <div class="min-w-0 flex-1">
        <h4 class="text-base sm:text-lg font-bold tracking-tight text-tt-text leading-snug">
          {t(viewModel.heroTitleKey, { version: viewModel.heroVersionParam })}
        </h4>
        <p class="text-[0.8125rem] sm:text-sm text-[var(--tt-update-text-muted)] leading-relaxed mt-1 max-w-[65ch]">
          {t(viewModel.heroSubtitleKey, { version: viewModel.heroVersionParam })}
        </p>
      </div>
    </div>

    <!-- Single Flat Layer 2 Specification Sheet -->
    <section
      aria-label={t('update.detailsTitle')}
      class="rounded-2xl bg-[var(--tt-update-panel-bg)] border border-[var(--tt-update-panel-border)] px-4 sm:px-5 py-3.5"
    >
      <dl class="divide-y divide-tt-separator/35">
        {#each viewModel.specRows as row (row.id)}
          <div class="py-2.5 first:pt-0.5 last:pb-0.5 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
            <dt class="text-[0.8125rem] font-medium text-[var(--tt-update-text-muted)] shrink-0">
              {t(row.labelKey)}
            </dt>
            <dd
              class={[
                'text-[0.8125rem] sm:text-sm font-semibold text-tt-text break-words sm:text-right',
                row.tabular ? 'tabular-nums' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {row.value}
            </dd>
          </div>
        {/each}
      </dl>

      {#if viewModel.capabilityNoteKey}
        <p class="mt-3 pt-3 border-t border-tt-separator/35 text-[0.8125rem] text-[var(--tt-update-text-muted)] leading-relaxed">
          {t(viewModel.capabilityNoteKey)}
        </p>
      {/if}

      <UpdateProgressSection
        progress={viewModel.progress}
        oncancel={() => void updateController.cancelInAppUpdate()}
      />

      <!-- Action Stack (At most 1 primary CTA; Official Download Website always preserved) -->
      <div class="flex flex-col gap-2.5 mt-4 pt-3.5 border-t border-tt-separator/35">
        {#if viewModel.showRestartButton}
          <AppButton
            variant="primary"
            size="large"
            block
            rounded
            class="min-h-[44px] text-sm font-semibold"
            data-update-action="restart-app"
            onclick={() => void updateController.restartNow()}
          >
            <ArrowClockwise class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t('update.restartNowCta')}</span>
          </AppButton>
        {:else if viewModel.showInAppUpdateButton || viewModel.showRetryUpdateButton}
          <AppButton
            variant="primary"
            size="large"
            block
            rounded
            disabled={viewModel.isChecking || viewModel.isInstallActive}
            class="min-h-[44px] text-sm font-semibold"
            data-update-action="install-in-app"
            onclick={() => void updateController.startInAppUpdate()}
          >
            <DownloadSimple class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>
              {viewModel.showRetryUpdateButton
                ? t('update.retryUpdateAction')
                : t('update.updateNowCta', { version: viewModel.heroVersionParam })}
            </span>
          </AppButton>
        {:else if viewModel.hasUpdate && !viewModel.isInstallActive}
          <AppButton
            variant="primary"
            size="large"
            block
            rounded
            disabled={viewModel.isLaunching}
            class="min-h-[44px] text-sm font-semibold"
            data-update-action="open-official-download"
            onclick={() => void updateController.openOfficialDownload()}
          >
            <ArrowSquareOut class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>
              {viewModel.isLaunching ? t('update.openingBrowser') : t('update.downloadOfficialCta')}
            </span>
          </AppButton>
        {/if}

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {#if !viewModel.isInstallActive && !viewModel.showRestartButton}
            <button
              type="button"
              disabled={viewModel.isChecking}
              class={[
                'min-h-[44px] px-4 py-2 rounded-full bg-[var(--tt-update-control-bg)] hover:bg-[var(--tt-update-control-hover)] text-tt-text text-[0.8125rem] sm:text-sm font-medium inline-flex items-center justify-center gap-2 motion-safe:transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed',
                viewModel.hasUpdate && !viewModel.showInAppUpdateButton && !viewModel.showRetryUpdateButton && !viewModel.canSkipVersion
                  ? 'sm:col-span-2'
                  : '',
              ]
                .filter(Boolean)
                .join(' ')}
              data-update-action="check-now"
              onclick={() => void updateController.checkNow({ manual: true })}
            >
              <ArrowClockwise
                class={[
                  'w-4 h-4 shrink-0',
                  viewModel.isChecking ? 'motion-safe:animate-spin' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                weight="bold"
                aria-hidden="true"
              />
              <span>{viewModel.isChecking ? t('update.checkingAction') : t('update.checkNowAction')}</span>
            </button>
          {/if}

          {#if viewModel.showInAppUpdateButton || viewModel.showRetryUpdateButton || !viewModel.hasUpdate || viewModel.isInstallActive || viewModel.showRestartButton}
            <button
              type="button"
              disabled={viewModel.isLaunching}
              class={[
                'min-h-[44px] px-4 py-2 rounded-full bg-[var(--tt-update-control-bg)] hover:bg-[var(--tt-update-control-hover)] text-tt-text text-[0.8125rem] sm:text-sm font-medium inline-flex items-center justify-center gap-2 motion-safe:transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none disabled:opacity-50 disabled:cursor-not-allowed',
                viewModel.isInstallActive || viewModel.showRestartButton ? 'sm:col-span-2' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              data-update-action="open-official-download"
              onclick={() => void updateController.openOfficialDownload()}
            >
              <ArrowSquareOut class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
              <span>
                {viewModel.isLaunching ? t('update.openingBrowser') : t('update.officialWebsiteAction')}
              </span>
            </button>
          {/if}

          {#if viewModel.canSkipVersion}
            <button
              type="button"
              class={[
                'min-h-[44px] px-4 py-2 rounded-full bg-[var(--tt-update-control-bg)] hover:bg-[var(--tt-update-control-hover)] text-tt-text text-[0.8125rem] sm:text-sm font-medium inline-flex items-center justify-center gap-2 motion-safe:transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none',
                viewModel.showInAppUpdateButton || viewModel.showRetryUpdateButton ? 'sm:col-span-2' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              data-update-action="skip-version"
              onclick={() => void updateController.skipAvailableVersion()}
            >
              <EyeSlash class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
              <span>{t('update.skipVersionAction')}</span>
            </button>
          {/if}
        </div>

        {#if viewModel.feedback}
          <p
            role="status"
            class={[
              'text-[0.8125rem] font-medium flex items-center gap-1.5 leading-snug',
              viewModel.feedback.tone === 'success' ? 'text-tt-success' : 'text-tt-incorrect',
            ].join(' ')}
          >
            {#if viewModel.feedback.tone === 'success'}
              <Check class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            {:else}
              <WarningCircle class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            {/if}
            <span>{t(viewModel.feedback.messageKey)}</span>
          </p>
        {/if}
      </div>
    </section>

    <!-- Optional Auto-Check Preference Row (Metadata only; downloads are always manual) -->
    <div class="flex items-center justify-between gap-4 px-1 py-1">
      <div class="min-w-0 flex-1">
        <label
          for="update-auto-check-toggle"
          class="block text-[0.8125rem] sm:text-sm font-medium text-tt-text cursor-pointer"
        >
          {t('update.autoCheckLabel')}
        </label>
        <p class="text-[0.8125rem] text-[var(--tt-update-text-muted)] leading-snug mt-0.5">
          {t('update.autoCheckDesc')}
        </p>
      </div>
      <AppToggle
        id="update-auto-check-toggle"
        checked={viewModel.autoCheckEnabled}
        onchange={(e) => {
          const target = e.currentTarget as HTMLInputElement | null;
          void updateController.setAutoCheckEnabled(Boolean(target?.checked ?? !viewModel.autoCheckEnabled));
        }}
      />
    </div>
  </div>
</AppDialog>

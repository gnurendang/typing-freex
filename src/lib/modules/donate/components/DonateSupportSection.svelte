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
   * Pure `$props()` Trakteer Support Card (`DonateSupportSection.svelte`).
   * Bottles-inspired single surface panel featuring an optical `--tt-donate-qr-bg`
   * page-link QR plate, full-width rounded-full primary CTA, 2-column tonal pill actions,
   * and explicit non-direct-QRIS scanner compatibility clarity.
   */
  import {
    ArrowSquareOut,
    Check,
    Copy,
    Heart,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    QrCode,
    WarningCircle,
  } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton } from '#lib/shared/ui/index.js';
  import type { DonateDialogViewModel } from '../types/donate-ui.types.js';

  interface Props {
    viewModel: DonateDialogViewModel;
    qrAssetPath: string;
    trakteerHandle: string;
    qrLoadFailed: boolean;
    onOpenTrakteer: () => void;
    onCopyLink: () => void;
    onToggleZoom: () => void;
    onQrError: () => void;
  }

  let {
    viewModel,
    qrAssetPath,
    trakteerHandle,
    qrLoadFailed,
    onOpenTrakteer,
    onCopyLink,
    onToggleZoom,
    onQrError,
  }: Props = $props();

  const { t } = useI18n();
</script>

<section
  aria-label={t('donate.cardTitle')}
  class="rounded-2xl bg-[var(--tt-donate-panel-bg)] border border-[var(--tt-donate-panel-border)] p-4 sm:p-5"
>
  <div class="flex items-baseline justify-between gap-3 flex-wrap">
    <h5 class="text-sm sm:text-base font-semibold text-tt-text leading-snug">
      {t('donate.cardTitle')}
    </h5>
    <span class="font-mono tabular-nums text-[0.8125rem] text-[var(--tt-donate-text-muted)] select-all">
      {trakteerHandle}
    </span>
  </div>

  <div
    class={viewModel.isQrZoomed
      ? 'flex flex-col items-center gap-4 mt-3.5'
      : 'grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 sm:gap-5 items-center mt-3.5'}
  >
    <!-- Optical High-Contrast QR Plate -->
    <div class="flex flex-col items-center gap-1.5 shrink-0 mx-auto sm:mx-0">
      <div
        class="bg-[var(--tt-donate-qr-bg)] p-2.5 rounded-xl border border-[var(--tt-donate-panel-border)] shadow-xs"
      >
        {#if qrLoadFailed}
          <div
            class={`${viewModel.qrSizeClass} flex flex-col items-center justify-center gap-2 rounded-lg text-center px-2 text-black`}
          >
            <QrCode class="w-8 h-8 opacity-80" weight="bold" aria-hidden="true" />
            <span class="font-mono text-[0.8125rem] font-semibold break-all">
              {trakteerHandle}
            </span>
          </div>
        {:else}
          <img
            src={qrAssetPath}
            alt={t('donate.qrAlt')}
            class={`${viewModel.qrSizeClass} block object-contain rounded-lg select-none`}
            decoding="async"
            onerror={onQrError}
          />
        {/if}
      </div>
      <p class="text-[0.8125rem] text-[var(--tt-donate-text-muted)] font-medium text-center max-w-[12.5rem] leading-snug">
        {t('donate.qrCaption')}
      </p>
    </div>

    <!-- Bottles-Style Action Stack & Verified Scanner Note -->
    <div class="w-full min-w-0 flex flex-col gap-3">
      <p class="text-[0.8125rem] text-[var(--tt-donate-text-muted)] leading-relaxed">
        <span class="font-semibold text-tt-text">{t('donate.qrCompatTitle')}</span>
        {t('donate.qrCompatNote')}
      </p>

      <AppButton
        variant="primary"
        size="large"
        block
        rounded
        disabled={viewModel.isLaunching}
        class="min-h-[44px] text-sm font-semibold"
        data-donate-action="open-trakteer"
        onclick={onOpenTrakteer}
      >
        <Heart class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
        <span>{t(viewModel.primaryCtaKey)}</span>
        <ArrowSquareOut class="w-4 h-4 shrink-0 opacity-90" weight="bold" aria-hidden="true" />
      </AppButton>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          class="min-h-[44px] px-4 py-2 rounded-full bg-[var(--tt-donate-control-bg)] hover:bg-[var(--tt-donate-control-hover)] text-tt-text text-[0.8125rem] sm:text-sm font-medium inline-flex items-center justify-center gap-2 motion-safe:transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-tt-focus-ring"
          data-donate-action="copy-link"
          onclick={onCopyLink}
        >
          {#if viewModel.isCopied}
            <Check class="w-4 h-4 text-tt-success shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.copyActionKey)}</span>
          {:else}
            <Copy class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.copyActionKey)}</span>
          {/if}
        </button>

        <button
          type="button"
          class="min-h-[44px] px-4 py-2 rounded-full bg-[var(--tt-donate-control-bg)] hover:bg-[var(--tt-donate-control-hover)] text-tt-text text-[0.8125rem] sm:text-sm font-medium inline-flex items-center justify-center gap-2 motion-safe:transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-tt-focus-ring"
          data-donate-action="zoom-qr"
          aria-pressed={viewModel.isQrZoomed}
          onclick={onToggleZoom}
        >
          {#if viewModel.isQrZoomed}
            <MagnifyingGlassMinus class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.zoomActionKey)}</span>
          {:else}
            <MagnifyingGlassPlus class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.zoomActionKey)}</span>
          {/if}
        </button>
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
  </div>
</section>

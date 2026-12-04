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
   * Bottles-Inspired Support / Donate Dialog (`DonateDialog.svelte`).
   * - Lazily imported on demand from `WindowChromeFrame.svelte` (0 KB Initial JS impact)
   * - Pure Layer Economy + semantic `--tt-*` tokens (WCAG 2.2 AA Light & Dark)
   * - Zero backdrop-filter blur, zero transition-all, zero hardcoded hex colors
   */
  import { onDestroy } from 'svelte';
  import {
    ArrowSquareOut,
    Check,
    Copy,
    Heart,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    WarningCircle,
  } from 'phosphor-svelte';
  import {
    DONATE_QR_ASSET_PATH,
    DONATE_TRAKTEER_HANDLE,
    resolveDonateQrDimensionClass,
  } from '$core/donate';
  import { playMenuCancel } from '#lib/shared/audio/menu-sfx.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppBadge,
    AppBrandMark,
    AppButton,
    AppDialog,
  } from '#lib/shared/ui/index.js';
  import { createDonateController } from '../controllers/donate.controller.svelte.js';

  interface Props {
    opened: boolean;
    onclose: () => void;
  }

  let { opened, onclose }: Props = $props();

  const { t } = useI18n();
  const controller = createDonateController();

  const qrSizeClass = $derived(resolveDonateQrDimensionClass(controller.qrZoomed));

  $effect(() => {
    if (!opened) {
      controller.resetTransientState();
    }
  });

  onDestroy(() => {
    controller.dispose();
  });

  function handleClose() {
    playMenuCancel();
    onclose();
  }
</script>

<AppDialog
  {opened}
  onclose={handleClose}
  showCloseButton={true}
  size="lg"
  maxWidth="max-w-[540px]"
  panelClass="[contain:layout_style]"
>
  {#snippet titleSlot()}
    <span class="block w-full text-center pl-8 font-bold text-base sm:text-lg text-tt-text">
      {t('donate.modalTitle')}
    </span>
  {/snippet}

  <div class="flex flex-col gap-4">
    <!-- Hero Block (Bottles Support Modal Style) -->
    <div class="flex items-start gap-4">
      <Heart
        class="w-10 h-10 text-[var(--tt-donate-heart)] shrink-0 mt-0.5"
        weight="fill"
        aria-hidden="true"
      />
      <div class="min-w-0 flex-1">
        <h4 class="text-lg sm:text-xl font-bold text-tt-text leading-snug tracking-tight">
          {t('donate.heroTitle')}
        </h4>
        <p class="text-xs sm:text-sm text-tt-text-secondary leading-relaxed mt-1">
          {t('donate.heroSubtitle')}
        </p>
      </div>
    </div>

    <!-- Primary Support Surface Card (Layer 2) -->
    <section
      aria-label={t('donate.cardTitle')}
      class="rounded-xl bg-tt-surface-2/60 dark:bg-tt-surface/75 border border-tt-separator/40 p-4 sm:p-5"
    >
      <div
        class={controller.qrZoomed
          ? 'flex flex-col items-center gap-4'
          : 'grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-4 sm:gap-5 items-center'}
      >
        <!-- Offline Trakteer QR Code Frame -->
        <div class="flex flex-col items-center gap-2 shrink-0">
          <div
            class="bg-[var(--tt-donate-qr-bg)] p-2.5 rounded-xl border border-tt-separator/35 shadow-subtle"
          >
            <img
              src={DONATE_QR_ASSET_PATH}
              alt={t('donate.qrAlt')}
              class={`${qrSizeClass} block object-contain rounded-lg select-none`}
              decoding="async"
            />
          </div>
          <span class="text-xs text-tt-text-secondary font-medium text-center">
            {t('donate.qrCaption')}
          </span>
        </div>

        <!-- Primary CTA + Secondary Actions -->
        <div class="w-full min-w-0 flex flex-col gap-3">
          <div class="flex items-center justify-between gap-2 flex-wrap">
            <span class="text-sm font-semibold text-tt-text">
              {t('donate.cardTitle')}
            </span>
            <AppBadge variant="muted" size="sm">
              {t('donate.methodsBadge')}
            </AppBadge>
          </div>

          <p class="text-xs text-tt-text-secondary leading-relaxed">
            {t('donate.cardDesc')}
          </p>

          <AppButton
            variant="primary"
            size="large"
            block
            disabled={controller.launchState === 'opening'}
            class="min-h-[44px] font-semibold"
            data-donate-action="open-trakteer"
            onclick={() => void controller.openTrakteer()}
          >
            <Heart class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
            <span>
              {controller.launchState === 'opening'
                ? t('donate.openingBrowser')
                : t('donate.openTrakteerCta')}
            </span>
            <ArrowSquareOut class="w-4 h-4 shrink-0 opacity-90" weight="bold" aria-hidden="true" />
          </AppButton>

          <div class="grid grid-cols-2 gap-2.5">
            <AppButton
              variant="tonal"
              class="min-h-[44px] text-xs sm:text-sm"
              data-donate-action="copy-link"
              onclick={() => void controller.copyLink()}
            >
              {#if controller.copied}
                <Check class="w-4 h-4 text-tt-success shrink-0" weight="bold" aria-hidden="true" />
                <span>{t('donate.copied')}</span>
              {:else}
                <Copy class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
                <span>{t('donate.copyLink')}</span>
              {/if}
            </AppButton>

            <AppButton
              variant="tonal"
              class="min-h-[44px] text-xs sm:text-sm"
              data-donate-action="zoom-qr"
              aria-pressed={controller.qrZoomed}
              onclick={() => controller.toggleQrZoom()}
            >
              {#if controller.qrZoomed}
                <MagnifyingGlassMinus class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
                <span>{t('donate.compactQr')}</span>
              {:else}
                <MagnifyingGlassPlus class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
                <span>{t('donate.zoomQr')}</span>
              {/if}
            </AppButton>
          </div>

          {#if controller.launchState === 'opened'}
            <p
              role="status"
              class="text-xs text-tt-success font-medium flex items-center gap-1.5"
            >
              <Check class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              <span>{t('donate.openedStatus')}</span>
            </p>
          {:else if controller.launchState === 'error'}
            <p
              role="status"
              class="text-xs text-tt-incorrect font-medium flex items-center gap-1.5"
            >
              <WarningCircle class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
              <span>{t('donate.launchError')}</span>
            </p>
          {/if}
        </div>
      </div>
    </section>

    <!-- Bottom Transparency Banner (Bottles Bottom Card Style) -->
    <div
      class="rounded-xl bg-tt-surface-2/45 dark:bg-tt-surface/60 border border-tt-separator/35 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <AppBrandMark class="w-5 h-5 shrink-0" variant="emblem" />
        <div class="min-w-0">
          <p class="text-xs font-semibold text-tt-text leading-tight">
            {t('donate.offlineTitle')}
          </p>
          <p class="text-xs text-tt-text-secondary leading-tight mt-0.5">
            {t('donate.offlineDesc')}
          </p>
        </div>
      </div>
      <span class="font-mono text-xs text-tt-text-secondary select-all shrink-0">
        {DONATE_TRAKTEER_HANDLE}
      </span>
    </div>
  </div>
</AppDialog>

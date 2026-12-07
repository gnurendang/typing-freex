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
   * Pure `$props()` Trakteer QR & Primary Actions Section (`DonateSupportSection.svelte`).
   * Preserves an optical `--tt-donate-qr-bg` scan plate while avoiding nested card cages,
   * sub-13px typography, or decorative non-interactive pills.
   */
  import {
    ArrowSquareOut,
    Check,
    Copy,
    Heart,
    MagnifyingGlassMinus,
    MagnifyingGlassPlus,
    WarningCircle,
  } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton } from '#lib/shared/ui/index.js';
  import type { DonateDialogViewModel } from '../logic/donate-presenter.js';

  interface Props {
    viewModel: DonateDialogViewModel;
    qrAssetPath: string;
    trakteerHandle: string;
    copied: boolean;
    qrZoomed: boolean;
    onOpenTrakteer: () => void;
    onCopyLink: () => void;
    onToggleZoom: () => void;
  }

  let {
    viewModel,
    qrAssetPath,
    trakteerHandle,
    copied,
    qrZoomed,
    onOpenTrakteer,
    onCopyLink,
    onToggleZoom,
  }: Props = $props();

  const { t } = useI18n();
</script>

<section aria-label={t('donate.cardTitle')} class="pt-4">
  <div
    class={qrZoomed
      ? 'flex flex-col items-center gap-4'
      : 'grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-5 items-start'}
  >
    <!-- Optical High-Contrast QR Plate -->
    <div class="flex flex-col items-center gap-2 shrink-0 mx-auto sm:mx-0">
      <div
        class="bg-[var(--tt-donate-qr-bg)] p-3 rounded-xl border border-tt-separator/50 shadow-subtle"
      >
        <img
          src={qrAssetPath}
          alt={t('donate.qrAlt')}
          class={`${viewModel.qrSizeClass} block object-contain rounded-lg select-none`}
          decoding="async"
        />
      </div>
      <p class="text-[0.8125rem] text-tt-text-secondary font-medium text-center max-w-[13rem] leading-snug">
        {t('donate.qrCaption')}
      </p>
    </div>

    <!-- Direct Actions & Verified Scanner Compatibility Notice -->
    <div class="w-full min-w-0 flex flex-col gap-3">
      <div class="flex items-baseline justify-between gap-2 flex-wrap">
        <h4 class="text-sm sm:text-base font-semibold text-tt-text leading-snug">
          {t('donate.cardTitle')}
        </h4>
        <span class="font-mono text-[0.8125rem] text-tt-text-secondary select-all">
          {trakteerHandle}
        </span>
      </div>

      <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary leading-relaxed">
        {t('donate.cardDesc')}
      </p>

      <div
        role="note"
        class="border-l-2 border-tt-primary pl-3 py-0.5 text-[0.8125rem] text-tt-text leading-relaxed"
      >
        <span class="font-semibold">{t('donate.qrCompatTitle')}</span> <span class="text-tt-text-secondary">{t('donate.qrCompatNote')}</span>
      </div>

      <AppButton
        variant="primary"
        size="large"
        block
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
        <AppButton
          variant="tonal"
          class="min-h-[44px] text-[0.8125rem] sm:text-sm"
          data-donate-action="copy-link"
          onclick={onCopyLink}
        >
          {#if copied}
            <Check class="w-4 h-4 text-tt-success shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.copyActionKey)}</span>
          {:else}
            <Copy class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.copyActionKey)}</span>
          {/if}
        </AppButton>

        <AppButton
          variant="tonal"
          class="min-h-[44px] text-[0.8125rem] sm:text-sm"
          data-donate-action="zoom-qr"
          aria-pressed={qrZoomed}
          onclick={onToggleZoom}
        >
          {#if qrZoomed}
            <MagnifyingGlassMinus class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.zoomActionKey)}</span>
          {:else}
            <MagnifyingGlassPlus class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t(viewModel.zoomActionKey)}</span>
          {/if}
        </AppButton>
      </div>

      {#if viewModel.statusKind === 'opened'}
        <p
          role="status"
          class="text-[0.8125rem] text-tt-success font-medium flex items-center gap-1.5"
        >
          <Check class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
          <span>{t('donate.openedStatus')}</span>
        </p>
      {:else if viewModel.statusKind === 'error'}
        <p
          role="status"
          class="text-[0.8125rem] text-tt-incorrect font-medium flex items-center gap-1.5"
        >
          <WarningCircle class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
          <span>{t('donate.launchError')}</span>
        </p>
      {/if}
    </div>
  </div>
</section>

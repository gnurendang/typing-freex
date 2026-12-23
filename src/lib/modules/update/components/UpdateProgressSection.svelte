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
   * Pure $props() In-App Update Progress Section.
   * Flat 1px-separated row inside the dialog specification sheet (zero nested card cages),
   * GPU-only transform progress fill (scaleX / translateX), >= 0.8125rem tabular-nums text.
   */
  import { CheckCircle, WarningCircle, X } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { UpdateProgressViewModel } from '../types/update-ui.types.js';

  interface Props {
    progress: UpdateProgressViewModel;
    oncancel: () => void;
  }

  let { progress, oncancel }: Props = $props();

  const { t } = useI18n();
</script>

{#if progress.visible}
  <div class="mt-4 pt-3.5 border-t border-tt-separator/35 flex flex-col gap-2.5">
    <div class="flex items-baseline justify-between gap-3">
      <div
        role="status"
        aria-live="polite"
        class={[
          'text-[0.8125rem] sm:text-sm font-medium flex items-center gap-1.5 min-w-0',
          progress.statusTone === 'success'
            ? 'text-tt-success'
            : progress.statusTone === 'error'
              ? 'text-tt-incorrect'
              : 'text-tt-text',
        ].join(' ')}
      >
        {#if progress.statusTone === 'success'}
          <CheckCircle class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
        {:else if progress.statusTone === 'error'}
          <WarningCircle class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
        {/if}
        <span class="break-words">{t(progress.statusLabelKey)}</span>
      </div>

      {#if progress.percentText || progress.sizeText}
        <div class="flex items-baseline gap-2 shrink-0 tabular-nums text-[0.8125rem] font-medium text-[var(--tt-update-text-muted)]">
          {#if progress.sizeText}
            <span>{progress.sizeText}</span>
          {/if}
          {#if progress.percentText}
            <span class="text-tt-text font-semibold">{progress.percentText}</span>
          {/if}
        </div>
      {/if}
    </div>

    {#if progress.phase !== 'error' && progress.phase !== 'cancelled'}
      <div
        role="progressbar"
        aria-label={t(progress.statusLabelKey)}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent ?? undefined}
        class="h-2 w-full rounded-full bg-[var(--tt-update-progress-track)] overflow-hidden"
      >
        {#if progress.isIndeterminate}
          <div class="tf-update-indeterminate h-full w-2/5 rounded-full bg-[var(--tt-update-progress-fill)]"></div>
        {:else}
          <div
            class="h-full w-full rounded-full bg-[var(--tt-update-progress-fill)] origin-left motion-safe:transition-transform duration-150 ease-out"
            style={`transform: scaleX(${progress.scaleX});`}
          ></div>
        {/if}
      </div>
    {/if}

    {#if progress.errorDetail}
      <p class="text-[0.8125rem] text-[var(--tt-update-text-muted)] break-words leading-snug">
        {progress.errorDetail}
      </p>
    {/if}

    <div class="flex items-center justify-between gap-3">
      <p class="text-[0.8125rem] text-[var(--tt-update-text-muted)] leading-snug">
        {t('update.safetyNote')}
      </p>

      {#if progress.canCancel}
        <button
          type="button"
          class="min-h-[44px] px-4 py-2 rounded-full bg-[var(--tt-update-control-bg)] hover:bg-[var(--tt-update-control-hover)] text-tt-text text-[0.8125rem] font-medium inline-flex items-center justify-center gap-1.5 shrink-0 motion-safe:transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none"
          data-update-action="cancel-download"
          onclick={oncancel}
        >
          <X class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
          <span>{t('update.cancelUpdateAction')}</span>
        </button>
      {/if}
    </div>
  </div>
{/if}

<style>
  @keyframes tf-update-slide {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(350%);
    }
  }

  .tf-update-indeterminate {
    animation: tf-update-slide 1.2s cubic-bezier(0.22, 1, 0.36, 1) infinite;
  }

  @media (prefers-reduced-motion: reduce) {
    .tf-update-indeterminate {
      animation: none;
      transform: translateX(75%);
    }
  }
</style>

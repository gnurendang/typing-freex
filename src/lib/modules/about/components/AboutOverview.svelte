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
   * Pure $props() Bottles-Inspired About Root Overview.
   * Centered AppBrandMark, min-h-[44px] interactive version copy button with solid tokens,
   * grouped 1px-divided list blocks, and reserved CLS-free status feedback row.
   */
  import { ArrowSquareOut, CaretRight, Check, Copy, WarningCircle } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBrandMark } from '#lib/shared/ui/index.js';
  import type {
    AboutDialogViewModel,
    AboutOverviewRowAction,
  } from '../types/about-ui.types.js';

  interface Props {
    viewModel: AboutDialogViewModel;
    onCopyDiagnostic: () => void;
    onRowAction: (action: AboutOverviewRowAction) => void;
  }

  let { viewModel, onCopyDiagnostic, onRowAction }: Props = $props();

  const { t } = useI18n();
</script>

<div class="flex flex-col items-center gap-4 pb-1 min-w-0 w-full">
  <!-- Centered Identity Hero -->
  <div class="flex flex-col items-center text-center gap-1.5 pt-1 min-w-0 max-w-full">
    <AppBrandMark class="w-16 h-16 mb-1" variant="emblem" />

    <h3 class="text-xl font-bold tracking-tight text-tt-text leading-tight break-words max-w-full">
      {viewModel.brandName}
    </h3>

    <p class="text-[0.8125rem] sm:text-sm text-[var(--tt-about-text-muted)] break-words max-w-full">
      {viewModel.contributorsLabel}
    </p>

    <button
      type="button"
      data-about-action="copy-version"
      title={t(viewModel.copyVersionTooltipKey)}
      aria-label={t('aboutDialog.copyVersionAria', viewModel.copyVersionAriaParams)}
      class="mt-1.5 min-h-[44px] max-w-full px-4 py-2 rounded-full bg-[var(--tt-about-pill-bg)] hover:bg-[var(--tt-about-pill-hover)] text-[var(--tt-about-pill-fg)] text-[0.8125rem] font-semibold tabular-nums inline-flex flex-wrap items-center justify-center gap-2 motion-safe:transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer select-none"
      onclick={onCopyDiagnostic}
    >
      <span class="break-words">{viewModel.versionTag} ({t(viewModel.packageFormatKey)})</span>
      {#if viewModel.isVersionCopied}
        <Check class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
      {:else}
        <Copy class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
      {/if}
    </button>
  </div>

  <!-- Grouped Navigation & Links Lists (Bottles / Adwaita Pattern) -->
  <div class="w-full flex flex-col gap-3 mt-1">
    {#each viewModel.groups as group (group.id)}
      <div
        class="rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] overflow-hidden"
      >
        {#each group.rows as row (row.id)}
          <button
            type="button"
            data-about-row={row.id}
            class="w-full min-h-[44px] px-4 py-2.5 flex items-center justify-between gap-3 text-left text-[0.8125rem] sm:text-sm font-medium text-tt-text hover:bg-[var(--tt-about-row-hover)] focus-visible:bg-[var(--tt-about-row-hover)] motion-safe:transition-colors duration-100 cursor-pointer select-none"
            onclick={() => onRowAction(row.action)}
          >
            <span class="leading-snug min-w-0 break-words">{t(row.labelKey)}</span>
            {#if row.action.kind === 'external'}
              <ArrowSquareOut
                class="w-4 h-4 shrink-0 text-[var(--tt-about-text-muted)]"
                weight="bold"
                aria-hidden="true"
              />
            {:else}
              <CaretRight
                class="w-4 h-4 shrink-0 text-[var(--tt-about-text-muted)]"
                weight="bold"
                aria-hidden="true"
              />
            {/if}
          </button>
        {/each}
      </div>
    {/each}
  </div>

  <!-- Reserved status slot to prevent vertical layout shift (CLS = 0) -->
  <div class="w-full min-h-[22px] flex items-center justify-center" aria-live="polite">
    {#if viewModel.feedback}
      <p
        role="status"
        class={[
          'w-full text-[0.8125rem] font-medium flex items-center justify-center gap-1.5 leading-snug',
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

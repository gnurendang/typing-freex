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
   * Pure `$props()` Database Integrity Card (`DataToolsIntegrityCard.svelte`).
   * Flat single-surface `<AppCard>` rendering clean audit outcomes without nested card cages,
   * synthetic status pills, or sub-13px typography.
   */
  import { Check, CheckCircle, ShieldCheck, ShieldWarning } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppCard } from '#lib/shared/ui/index.js';
  import type { DataToolsIntegrityViewModel } from '../types/data-tools-ui.types.js';

  interface Props {
    viewModel: DataToolsIntegrityViewModel;
    onRunCheck: () => void;
  }

  let { viewModel, onRunCheck }: Props = $props();

  const { t } = useI18n();
</script>

<AppCard padding="p-5 sm:p-6" class="h-full flex flex-col justify-between gap-5">
  <div class="space-y-4">
    <!-- Flat Card Header -->
    <div class="flex items-start gap-3">
      <ShieldCheck class="w-5 h-5 text-tt-primary shrink-0 mt-1" weight="bold" aria-hidden="true" />
      <div class="min-w-0 flex-1">
        <h3 class="text-base sm:text-lg font-semibold text-tt-text leading-snug">
          {t('dataTools.integrityTitle')}
        </h3>
        <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary mt-0.5 leading-snug">
          {t('dataTools.integritySubtitle')}
        </p>
      </div>
    </div>

    <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary leading-relaxed">
      {t('dataTools.integrityDesc')}
    </p>

    <!-- Audit Scope / Report Flow (1px Hairline Divider, Zero Nested Boxes) -->
    <div class="border-t border-tt-separator/45 pt-4">
      {#if viewModel.state === 'passed'}
        <div role="status" class="border-l-2 border-tt-success pl-3.5 space-y-2">
          <div class="flex items-center gap-2 text-sm font-semibold text-tt-success">
            <CheckCircle class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t('dataTools.databaseHealthy')}</span>
          </div>
          <ul class="space-y-1.5 text-[0.8125rem] text-tt-text">
            {#each viewModel.checkKeys as checkKey (checkKey)}
              <li class="flex items-center gap-2">
                <Check class="w-4 h-4 text-tt-success shrink-0" weight="bold" aria-hidden="true" />
                <span>{t(checkKey)}</span>
              </li>
            {/each}
          </ul>
        </div>
      {:else if viewModel.state === 'failed'}
        <div role="alert" class="border-l-2 border-tt-incorrect pl-3.5 space-y-2">
          <div class="flex items-center gap-2 text-sm font-semibold text-tt-incorrect">
            <ShieldWarning class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
            <span>{t('dataTools.issuesDetected')}</span>
          </div>
          <ul class="space-y-1.5 text-[0.8125rem] font-mono text-tt-incorrect">
            {#each viewModel.errors as err, i (i)}
              <li class="break-words">{err}</li>
            {/each}
          </ul>
        </div>
      {:else}
        <div class="space-y-1">
          <h4 class="text-[0.8125rem] sm:text-sm font-semibold text-tt-text">
            {t('dataTools.diagnosticScopeTitle')}
          </h4>
          <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary leading-relaxed">
            {t('dataTools.diagnosticScopeDesc')}
          </p>
        </div>
      {/if}
    </div>
  </div>

  <!-- Action Button -->
  <div class="pt-1">
    <AppButton
      variant="tonal"
      size="large"
      block
      class="min-h-[44px] font-semibold"
      data-datatools-action="run-integrity"
      disabled={viewModel.isBusy}
      onclick={onRunCheck}
    >
      <ShieldCheck class="w-4 h-4 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
      <span>{t(viewModel.buttonLabelKey)}</span>
    </AppButton>
  </div>
</AppCard>

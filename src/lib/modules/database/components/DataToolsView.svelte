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
   * Thin Database & Data Tools Orchestrator (`DataToolsView.svelte`).
   * Stage 4b of the Database & Data Tools UNIX pipeline — clean header without synthetic pills,
   * semantic WCAG 2.2 AA tokens, zero nested boxes, and zero sub-13px typography.
   */
  import { onDestroy } from 'svelte';
  import { Warning } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppPage } from '#lib/shared/ui/index.js';
  import { useDatabaseToolsController } from '../controllers/database-tools.controller.svelte';
  import {
    buildExportCardViewModel,
    buildIntegrityCardViewModel,
    resolveActiveDataToolsError,
  } from '../logic/data-tools-presenter.js';
  import DataToolsExportCard from './DataToolsExportCard.svelte';
  import DataToolsIntegrityCard from './DataToolsIntegrityCard.svelte';

  interface Props {
    embedded?: boolean;
  }

  let { embedded = false }: Props = $props();

  const { t } = useI18n();
  const dbTools = useDatabaseToolsController();

  let copiedHash = $state(false);
  let copyTimeoutId: ReturnType<typeof setTimeout> | null = null;

  const exportViewModel = $derived(
    buildExportCardViewModel({
      isExporting: dbTools.isExporting,
      exportResult: dbTools.exportResult,
      copiedHash,
    }),
  );

  const integrityViewModel = $derived(
    buildIntegrityCardViewModel({
      isCheckingIntegrity: dbTools.isCheckingIntegrity,
      integrityReport: dbTools.integrityReport,
    }),
  );

  const activeError = $derived(
    resolveActiveDataToolsError({
      exportError: dbTools.exportError,
      integrityError: dbTools.integrityError,
    }),
  );

  async function copyHash(hash: string) {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(hash);
        copiedHash = true;
        if (copyTimeoutId) clearTimeout(copyTimeoutId);
        copyTimeoutId = setTimeout(() => {
          copiedHash = false;
          copyTimeoutId = null;
        }, 2000);
      } catch (err) {
        console.warn('Failed to copy checksum to clipboard:', err);
      }
    }
  }

  onDestroy(() => {
    if (copyTimeoutId) {
      clearTimeout(copyTimeoutId);
      copyTimeoutId = null;
    }
  });
</script>

{#snippet dataToolsContent()}
  <!-- Calm Editorial Section Header -->
  <div class="border-b border-tt-separator/50 pb-5">
    <h2 class="text-xl sm:text-2xl font-bold tracking-tight text-tt-text">
      {t('dataTools.title')}
    </h2>
    <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary mt-1">
      {t('dataTools.subtitle')}
    </p>
  </div>

  <!-- Error Status Line -->
  {#if activeError}
    <div
      role="alert"
      class="border-l-2 border-tt-incorrect pl-3.5 py-1.5 flex items-center gap-2.5 text-[0.8125rem] sm:text-sm text-tt-incorrect font-medium my-4 animate-fade-in"
    >
      <Warning class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
      <span>{activeError}</span>
    </div>
  {/if}

  <!-- Symmetrical 2-Column Content Grid -->
  <div class="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch my-5">
    <DataToolsExportCard
      viewModel={exportViewModel}
      onExport={dbTools.handleExport}
      onCopyHash={copyHash}
    />
    <DataToolsIntegrityCard
      viewModel={integrityViewModel}
      onRunCheck={dbTools.runIntegrityCheck}
    />
  </div>
{/snippet}

{#if embedded}
  <div class="w-full select-none space-y-5 animate-fade-in">
    {@render dataToolsContent()}
  </div>
{:else}
  <AppPage maxWidth="max-w-5xl" class="select-none space-y-5 animate-fade-in pb-12">
    {@render dataToolsContent()}
  </AppPage>
{/if}

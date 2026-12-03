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
  import { onDestroy, onMount } from 'svelte';
  import { beforeNavigate } from '$app/navigation';
  import { i18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppPage, AppConfirmDialog } from '#lib/shared/ui/index.js';
  import { useCustomTextEditorController } from '../controllers/custom-text-editor.controller.svelte';
  import EditorToolbar from './EditorToolbar.svelte';
  import EditorTextarea from './EditorTextarea.svelte';
  import EditorSidebar from './EditorSidebar.svelte';
  import DiffInspector from './DiffInspector.svelte';

  interface Props {
    id?: string | null;
  }

  let { id = null }: Props = $props();

  const t = i18n.t;
  const controller = useCustomTextEditorController(() => id);

  try {
    beforeNavigate((navigation) => {
      controller.handleBeforeNavigate(navigation);
    });
  } catch {
    // Ignore when mounted in isolated unit tests outside SvelteKit runtime
  }

  $effect(() => {
    void controller.syncRouteId(id);
  });

  onMount(() => {
    controller.mount();
  });

  onDestroy(() => {
    controller.destroy();
  });
</script>

<AppPage maxWidth="max-w-6xl" class="animate-fade-in space-y-5 [contain:layout_style]">
  <EditorToolbar
    isEditing={controller.isEditing}
    baseRevision={controller.baseRevision}
    isDirty={controller.isDirty}
    isSaving={controller.isSaving}
    canSave={controller.canSave}
    canPractice={controller.canPractice}
    showRevisions={controller.sidebarTab === 'revisions'}
    revisionCount={controller.revisions.length}
    saveError={controller.saveError}
    saveSuccessNotice={controller.saveSuccessNotice}
    onsave={controller.save}
    onsaveAndPractice={controller.saveAndPractice}
    ontoggleRevisions={controller.toggleRevisionsTab}
    onback={controller.requestBack}
    ondismissError={controller.dismissError}
  />

  <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
    <div class="lg:col-span-8 flex flex-col gap-4 min-w-0">
      <!-- Title Field -->
      <div class="space-y-1.5">
        <div class="flex items-center justify-between gap-2 px-0.5">
          <label
            class="text-xs font-bold uppercase tracking-wider text-tt-text-secondary"
            for="custom-text-title-input"
          >
            {t('customText.titleLabel')}
          </label>
          <span class="text-xs font-mono tabular-nums text-tt-text-secondary">
            {t('customText.titleCharsCount', { current: controller.title.length, max: 100 })}
          </span>
        </div>
        <input
          id="custom-text-title-input"
          bind:value={controller.title}
          type="text"
          maxlength={100}
          placeholder={t('customText.titlePlaceholder')}
          class="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-tt-surface border border-tt-separator text-sm font-semibold text-tt-text placeholder:text-tt-untyped focus:outline-none focus:border-tt-primary focus:ring-2 focus:ring-tt-primary/20 motion-safe:transition-[border-color,box-shadow] duration-150"
        />
      </div>

      <!-- Distraction-Free Plain-Text Editor -->
      <EditorTextarea
        bind:body={controller.body}
        lineCount={controller.lineCount}
        charCount={controller.charCount}
        maxChars={50000}
        oncopied={controller.notifyCopied}
      />
    </div>

    <aside class="lg:col-span-4 min-w-0">
      <EditorSidebar
        isEditing={controller.isEditing}
        sidebarTab={controller.sidebarTab}
        wordCount={controller.wordCount}
        charCount={controller.charCount}
        lineCount={controller.lineCount}
        estimatedDuration={controller.estimatedDurationSecs}
        longestWord={controller.longestWord}
        groupedIssues={controller.groupedIssues}
        totalIssuesCount={controller.totalIssuesCount}
        hasAutoFixable={controller.hasAutoFixable}
        canUndoFix={controller.canUndoFix}
        revisions={controller.revisions}
        activeRevision={controller.baseRevision}
        onselectTab={controller.setSidebarTab}
        onfixIssues={controller.fixAllIssues}
        onundoFix={controller.undoFix}
        onopenDiff={(rev) => controller.openDiffModal(rev)}
        onrestore={controller.requestRestore}
      />
    </aside>
  </div>

  <!-- Revision Diff Inspector Modal -->
  <DiffInspector
    opened={controller.isDiffModalOpen}
    diff={controller.activeDiff}
    revisions={controller.revisions}
    activeRevision={controller.baseRevision}
    baseRevision={controller.diffBaseRev}
    targetRevision={controller.diffTargetRev}
    isLoading={controller.isDiffLoading}
    onselectComparison={controller.selectDiffComparison}
    onswapRevisions={controller.swapDiffRevisions}
    onclose={controller.closeDiffModal}
    onrestore={controller.restoreFromDiff}
  />

  <!-- Restore Revision Confirmation Dialog -->
  <AppConfirmDialog
    opened={controller.restoreConfirmOpen}
    title={t('customText.restoreConfirmTitle')}
    message={t('customText.restoreConfirmMessage', { rev: controller.revisionToRestore ?? 0 })}
    danger={false}
    confirmText={t('customText.restoreConfirmAction')}
    cancelText={t('common.cancel')}
    onconfirm={controller.handleConfirmRestore}
    oncancel={controller.cancelRestore}
  />

  <!-- Unsaved Changes Confirmation Dialog -->
  <AppConfirmDialog
    opened={controller.discardConfirmOpen}
    title={t('customText.discardConfirmTitle')}
    message={t('customText.discardConfirmMessage')}
    danger={true}
    confirmText={t('customText.discardConfirmAction')}
    cancelText={t('customText.keepEditing')}
    onconfirm={controller.confirmDiscard}
    oncancel={controller.cancelDiscard}
  />
</AppPage>

/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { goto } from '$app/navigation';
import { customTextStore } from '../stores/custom-text.store.svelte';
import { typingStore } from '#lib/modules/modes/classic/stores/typing.store.svelte.js';
import { i18n } from '#lib/shared/stores/i18n.svelte.js';
import {
  analyzeText,
  smartNormalizeText,
  groupIssues,
  type GroupedIssueSummary,
} from '../logic/text-analysis';
import {
  canSaveDocument,
  computeEditorDirtyState,
  hasAutoFixableIssues,
} from '../logic/editor-state.logic';
import { resolveDefaultBaseRevision } from '../logic/diff-presenter';
import type { RevisionDiffResult } from '@/core/ipc';
import type { EditorSidebarTab, NormalizationSnapshot } from '../types/editor.types';

export interface NavigationAttempt {
  cancel: () => void;
  to: { url: URL } | null;
}

export function useCustomTextEditorController(getRouteId: () => string | null) {
  const t = i18n.t;

  const isEditing = $derived(Boolean(getRouteId()));
  let title = $state(t('customText.untitledTitle'));
  let body = $state('');
  let savedTitle = $state(t('customText.untitledTitle'));
  let savedBody = $state('');
  let language = $state('en');
  let baseRevision = $state(1);

  let isLoadingDoc = $state(false);
  let isSaving = $state(false);
  let saveError = $state<string | null>(null);
  let saveSuccessNotice = $state<string | null>(null);
  let noticeTimer: ReturnType<typeof setTimeout> | null = null;

  let sidebarTab = $state<EditorSidebarTab>('overview');
  let loadedTextId: string | null | undefined = undefined;
  let undoSnapshot = $state<NormalizationSnapshot | null>(null);

  // Diff Inspector state
  let isDiffModalOpen = $state(false);
  let activeDiff = $state<RevisionDiffResult | null>(null);
  let isDiffLoading = $state(false);
  let diffTargetRev = $state(1);
  let diffBaseRev = $state(0);

  // Restore confirmation state
  let restoreConfirmOpen = $state(false);
  let revisionToRestore = $state<number | null>(null);

  // Unsaved-changes guard state
  let discardConfirmOpen = $state(false);
  let pendingNavigationPath = $state<string | null>(null);
  let allowNavigationOnce = false;

  // Derived text analysis & states
  const analysis = $derived(analyzeText(body, 50));
  const charCount = $derived(analysis.charCount);
  const wordCount = $derived(analysis.wordCount);
  const lineCount = $derived(analysis.lineCount);
  const estimatedDurationSecs = $derived(analysis.estimatedDurationSeconds);
  const longestWord = $derived(analysis.longestWordSample);
  const groupedIssues = $derived<GroupedIssueSummary[]>(groupIssues(analysis.issues));
  const totalIssuesCount = $derived(analysis.issues.length);
  const hasAutoFixable = $derived(hasAutoFixableIssues(groupedIssues));
  const isDirty = $derived(computeEditorDirtyState(title, body, savedTitle, savedBody));
  const canSave = $derived(
    canSaveDocument({ title, body, isDirty, isEditing, isSaving })
  );
  const canPractice = $derived(
    !isSaving && title.trim().length > 0 && body.trim().length > 0
  );
  const canUndoFix = $derived(
    undoSnapshot !== null && undoSnapshot.previousBody !== body
  );

  async function navigate(path: string, bypassGuard = false): Promise<void> {
    if (bypassGuard) {
      allowNavigationOnce = true;
    }
    try {
      await goto(path);
    } catch {
      window.location.href = path;
    }
  }

  function showNotice(msg: string): void {
    saveSuccessNotice = msg;
    if (noticeTimer) clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      saveSuccessNotice = null;
      noticeTimer = null;
    }, 2600);
  }

  function fixAllIssues(): void {
    if (!body || !hasAutoFixable) return;
    const normalized = smartNormalizeText(body);
    if (normalized === body) return;
    undoSnapshot = {
      previousBody: body,
      timestamp: Date.now(),
    };
    body = normalized;
    showNotice(t('customText.fixedNotice'));
  }

  function undoFix(): void {
    if (!undoSnapshot) return;
    body = undoSnapshot.previousBody;
    undoSnapshot = null;
  }

  async function save(): Promise<boolean> {
    const id = getRouteId();
    if (!title.trim()) {
      saveError = t('customText.errorTitleEmpty');
      return false;
    }
    if (!body.trim()) {
      saveError = t('customText.errorBodyEmpty');
      return false;
    }

    isSaving = true;
    saveError = null;

    try {
      if (id) {
        const updated = await customTextStore.updateText(
          id,
          title.trim(),
          body,
          baseRevision
        );
        title = updated.title;
        body = updated.body;
        savedTitle = updated.title;
        savedBody = updated.body;
        baseRevision = updated.revision;
        undoSnapshot = null;
        showNotice(t('customText.save'));
      } else {
        const created = await customTextStore.createText(
          title.trim(),
          body,
          language
        );
        savedTitle = created.title;
        savedBody = created.body;
        baseRevision = created.revision;
        undoSnapshot = null;
        await navigate(`/custom-text/edit/${created.id}`, true);
      }
      return true;
    } catch (err: unknown) {
      console.error('Save failed:', err);
      saveError = err instanceof Error ? err.message : String(err);
      return false;
    } finally {
      isSaving = false;
    }
  }

  async function saveAndPractice(): Promise<void> {
    if (isEditing && !isDirty && canPractice) {
      typingStore.setCustomPractice(body, title.trim(), getRouteId());
      await navigate('/', true);
      return;
    }
    const ok = await save();
    if (ok) {
      typingStore.setCustomPractice(body, title.trim(), getRouteId());
      await navigate('/', true);
    }
  }

  function toggleRevisionsTab(): void {
    sidebarTab = sidebarTab === 'revisions' ? 'overview' : 'revisions';
  }

  function setSidebarTab(tab: EditorSidebarTab): void {
    sidebarTab = tab;
  }

  function requestRestore(revisionNumber: number): void {
    revisionToRestore = revisionNumber;
    restoreConfirmOpen = true;
  }

  async function handleConfirmRestore(): Promise<void> {
    if (revisionToRestore === null) return;
    const rev = revisionToRestore;
    restoreConfirmOpen = false;
    revisionToRestore = null;
    await restoreRev(rev);
  }

  function cancelRestore(): void {
    restoreConfirmOpen = false;
    revisionToRestore = null;
  }

  async function restoreRev(revisionNumber: number): Promise<void> {
    const id = getRouteId();
    if (!id) return;
    try {
      const restored = await customTextStore.restoreRevision(id, revisionNumber);
      if (restored) {
        title = restored.title;
        body = restored.body;
        savedTitle = restored.title;
        savedBody = restored.body;
        baseRevision = restored.revision;
        undoSnapshot = null;
        sidebarTab = 'overview';
        showNotice(t('customText.restoredNotice', { rev: revisionNumber }));
      }
    } catch (err: unknown) {
      console.error('Failed to restore revision:', err);
      saveError = err instanceof Error ? err.message : String(err);
    }
  }

  async function loadDiffPair(baseRev: number, targetRev: number): Promise<void> {
    const id = getRouteId();
    if (!id) return;
    diffBaseRev = baseRev;
    diffTargetRev = targetRev;
    isDiffLoading = true;
    try {
      const diff = await customTextStore.loadRevisionDiff(id, targetRev, baseRev);
      activeDiff = diff;
    } catch (err) {
      console.error('Failed to load revision diff:', err);
      activeDiff = null;
    } finally {
      isDiffLoading = false;
    }
  }

  async function openDiffModal(targetRev: number, baseRev?: number): Promise<void> {
    const id = getRouteId();
    if (!id) return;
    const resolvedBase = baseRev ?? resolveDefaultBaseRevision(targetRev);
    activeDiff = null;
    isDiffModalOpen = true;
    await loadDiffPair(resolvedBase, targetRev);
  }

  async function selectDiffComparison(baseRev: number, targetRev: number): Promise<void> {
    await loadDiffPair(baseRev, targetRev);
  }

  async function swapDiffRevisions(): Promise<void> {
    if (diffBaseRev < 1) return;
    await loadDiffPair(diffTargetRev, diffBaseRev);
  }

  function closeDiffModal(): void {
    isDiffModalOpen = false;
  }

  function restoreFromDiff(revisionNumber: number): void {
    isDiffModalOpen = false;
    requestRestore(revisionNumber);
  }

  function requestBack(): void {
    if (isDirty) {
      pendingNavigationPath = '/custom-text';
      discardConfirmOpen = true;
      return;
    }
    void navigate('/custom-text', true);
  }

  function handleBeforeNavigate(navigation: NavigationAttempt): void {
    if (allowNavigationOnce) {
      allowNavigationOnce = false;
      return;
    }
    if (!isDirty || !navigation.to) return;
    navigation.cancel();
    pendingNavigationPath = `${navigation.to.url.pathname}${navigation.to.url.search}`;
    discardConfirmOpen = true;
  }

  function confirmDiscard(): void {
    const dest = pendingNavigationPath ?? '/custom-text';
    discardConfirmOpen = false;
    pendingNavigationPath = null;
    void navigate(dest, true);
  }

  function cancelDiscard(): void {
    discardConfirmOpen = false;
    pendingNavigationPath = null;
  }

  function handleGlobalKeydown(e: KeyboardEvent): void {
    if (typeof document !== 'undefined') {
      const hasOpenDialog = document.querySelector('[role="dialog"][aria-modal="true"]') !== null;
      if (hasOpenDialog || isDiffModalOpen || restoreConfirmOpen || discardConfirmOpen) {
        return;
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (canSave) void save();
    } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (canPractice) void saveAndPractice();
    }
  }

  async function syncRouteId(targetId: string | null): Promise<void> {
    if (loadedTextId === targetId) return;
    loadedTextId = targetId;
    saveError = null;
    undoSnapshot = null;
    isDiffModalOpen = false;
    activeDiff = null;
    sidebarTab = 'overview';

    if (targetId) {
      isLoadingDoc = true;
      try {
        const text = await customTextStore.loadText(targetId);
        if (text && loadedTextId === targetId) {
          title = text.title;
          body = text.body;
          savedTitle = text.title;
          savedBody = text.body;
          language = text.language;
          baseRevision = text.revision;
        }
      } catch (err: unknown) {
        console.error('Failed to load custom text:', err);
        saveError = err instanceof Error ? err.message : String(err);
      } finally {
        isLoadingDoc = false;
      }
    } else {
      customTextStore.clearEditorContext();
      const untitled = t('customText.untitledTitle');
      title = untitled;
      body = '';
      savedTitle = untitled;
      savedBody = '';
      language = 'en';
      baseRevision = 1;
    }
  }

  function mount(): void {
    void syncRouteId(getRouteId());
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', handleGlobalKeydown);
    }
  }

  function destroy(): void {
    if (noticeTimer) {
      clearTimeout(noticeTimer);
      noticeTimer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('keydown', handleGlobalKeydown);
    }
  }

  return {
    get isEditing() {
      return isEditing;
    },
    get title() {
      return title;
    },
    set title(v: string) {
      title = v;
    },
    get body() {
      return body;
    },
    set body(v: string) {
      body = v;
    },
    get baseRevision() {
      return baseRevision;
    },
    get isLoadingDoc() {
      return isLoadingDoc;
    },
    get isSaving() {
      return isSaving;
    },
    get saveError() {
      return saveError;
    },
    get saveSuccessNotice() {
      return saveSuccessNotice;
    },
    get sidebarTab() {
      return sidebarTab;
    },
    get revisions() {
      return customTextStore.revisions;
    },
    get charCount() {
      return charCount;
    },
    get wordCount() {
      return wordCount;
    },
    get lineCount() {
      return lineCount;
    },
    get estimatedDurationSecs() {
      return estimatedDurationSecs;
    },
    get longestWord() {
      return longestWord;
    },
    get groupedIssues() {
      return groupedIssues;
    },
    get totalIssuesCount() {
      return totalIssuesCount;
    },
    get hasAutoFixable() {
      return hasAutoFixable;
    },
    get canUndoFix() {
      return canUndoFix;
    },
    get isDirty() {
      return isDirty;
    },
    get canSave() {
      return canSave;
    },
    get canPractice() {
      return canPractice;
    },
    get isDiffModalOpen() {
      return isDiffModalOpen;
    },
    get activeDiff() {
      return activeDiff;
    },
    get isDiffLoading() {
      return isDiffLoading;
    },
    get diffTargetRev() {
      return diffTargetRev;
    },
    get diffBaseRev() {
      return diffBaseRev;
    },
    get restoreConfirmOpen() {
      return restoreConfirmOpen;
    },
    get revisionToRestore() {
      return revisionToRestore;
    },
    get discardConfirmOpen() {
      return discardConfirmOpen;
    },
    dismissError: () => {
      saveError = null;
    },
    notifyCopied: () => {
      showNotice(t('customText.copiedNotice'));
    },
    setSidebarTab,
    toggleRevisionsTab,
    fixAllIssues,
    undoFix,
    save,
    saveAndPractice,
    requestRestore,
    handleConfirmRestore,
    cancelRestore,
    openDiffModal,
    selectDiffComparison,
    swapDiffRevisions,
    closeDiffModal,
    restoreFromDiff,
    requestBack,
    handleBeforeNavigate,
    confirmDiscard,
    cancelDiscard,
    syncRouteId,
    mount,
    destroy,
  };
}

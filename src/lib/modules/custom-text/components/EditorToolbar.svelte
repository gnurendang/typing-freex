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
  import {
    FloppyDisk as PhFloppyDisk,
    Play as PhPlay,
    Warning as PhWarning,
    ClockCounterClockwise as PhClockCounterClockwise,
    ArrowLeft as PhArrowLeft,
    CheckCircle as PhCheckCircle,
    X as PhX,
  } from 'phosphor-svelte';
  import { AppButton, AppBadge } from '#lib/shared/ui/index.js';
  import { i18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    isEditing: boolean;
    baseRevision: number;
    isDirty: boolean;
    isSaving: boolean;
    canSave: boolean;
    canPractice: boolean;
    showRevisions: boolean;
    revisionCount: number;
    saveError: string | null;
    saveSuccessNotice: string | null;
    onsave: () => void;
    onsaveAndPractice: () => void;
    ontoggleRevisions: () => void;
    onback: () => void;
    ondismissError: () => void;
  }

  let {
    isEditing,
    baseRevision,
    isDirty,
    isSaving,
    canSave,
    canPractice,
    showRevisions,
    revisionCount,
    saveError,
    saveSuccessNotice,
    onsave,
    onsaveAndPractice,
    ontoggleRevisions,
    onback,
    ondismissError,
  }: Props = $props();

  const t = i18n.t;
</script>

<div class="space-y-3 [contain:layout_style]">
  <div
    class="flex flex-col md:flex-row md:items-center justify-between gap-4 p-4 rounded-2xl bg-tt-surface border border-tt-separator/70 shadow-xs"
  >
    <!-- Left: Back navigation & document identity -->
    <div class="flex items-center gap-3 min-w-0">
      <button
        type="button"
        class="min-h-[44px] min-w-[44px] rounded-xl bg-tt-surface-2 hover:bg-tt-surface-3 border border-tt-separator/70 text-tt-text flex items-center justify-center motion-safe:transition-colors duration-150 cursor-pointer shrink-0"
        title={t('customText.backToLibrary')}
        aria-label={t('customText.backToLibrary')}
        onclick={onback}
      >
        <PhArrowLeft class="w-4 h-4" aria-hidden="true" />
      </button>

      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <h1 class="text-lg sm:text-xl font-bold text-tt-text leading-tight">
            {isEditing ? t('customText.edit') : t('customText.newText')}
          </h1>
          <AppBadge variant="primary" size="md" class="font-mono text-xs">
            #{baseRevision}
          </AppBadge>
          {#if isDirty}
            <AppBadge variant="warning" size="md" class="text-xs">
              {t('customText.unsavedChanges')}
            </AppBadge>
          {:else if isEditing}
            <AppBadge variant="surface" size="md" class="text-xs">
              {t('customText.savedState')}
            </AppBadge>
          {/if}
        </div>
        <p class="text-xs text-tt-text-secondary mt-0.5 line-clamp-2">
          {t('customText.editorSubtitle')}
        </p>
      </div>
    </div>

    <!-- Right: Action Buttons -->
    <div class="flex items-center gap-2.5 flex-wrap sm:flex-nowrap shrink-0">
      {#if isEditing}
        <AppButton
          tonal={!showRevisions}
          outline={showRevisions}
          rounded
          inline
          class={[
            'min-h-[44px] px-4 font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0',
            showRevisions ? 'border-tt-primary text-tt-primary bg-tt-surface-2' : '',
          ].join(' ')}
          aria-pressed={showRevisions}
          onclick={ontoggleRevisions}
        >
          <PhClockCounterClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t('customText.revisions', { count: revisionCount })}</span>
        </AppButton>
      {/if}

      <AppButton
        tonal
        rounded
        inline
        class="min-h-[44px] px-4 font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0"
        disabled={!canSave}
        title={canSave ? t('customText.save') : t('customText.saveNoChanges')}
        onclick={onsave}
      >
        <PhFloppyDisk class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{isSaving ? t('common.loading') : t('customText.save')}</span>
      </AppButton>

      <AppButton
        rounded
        inline
        class="min-h-[44px] px-5 font-semibold text-xs sm:text-sm whitespace-nowrap shrink-0"
        disabled={!canPractice}
        onclick={onsaveAndPractice}
      >
        <PhPlay class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
        <span>{t('customText.saveAndPractice')}</span>
      </AppButton>
    </div>
  </div>

  <!-- Error Banner -->
  {#if saveError}
    <div
      role="alert"
      class="px-4 py-2.5 rounded-xl bg-tt-gitdiff-del-bg border border-tt-gitdiff-del-accent/50 text-tt-gitdiff-del-fg text-xs sm:text-sm flex items-center justify-between gap-3 font-medium"
    >
      <div class="flex items-center gap-2 min-w-0">
        <PhWarning class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
        <span class="break-words">{saveError}</span>
      </div>
      <button
        type="button"
        class="min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
        aria-label={t('common.close')}
        onclick={ondismissError}
      >
        <PhX class="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  {/if}

  <!-- Success Status Notice -->
  {#if saveSuccessNotice}
    <div
      role="status"
      aria-live="polite"
      class="px-4 py-2.5 rounded-xl bg-tt-gitdiff-add-bg border border-tt-gitdiff-add-accent/50 text-tt-gitdiff-add-fg text-xs sm:text-sm flex items-center gap-2 font-medium"
    >
      <PhCheckCircle class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
      <span>{saveSuccessNotice}</span>
    </div>
  {/if}
</div>

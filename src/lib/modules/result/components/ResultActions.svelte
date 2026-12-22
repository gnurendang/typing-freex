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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton } from '#lib/shared/ui/index.js';
  import { ArrowCounterClockwise } from 'phosphor-svelte';
  import type { ResultActionViewModel, ResultSaveNoticeViewModel } from '../types/result-ui.types.js';

  interface Props {
    actions: ResultActionViewModel;
    saveNotice: ResultSaveNoticeViewModel | null;
    onrepeat: () => void;
  }

  let { actions, saveNotice, onrepeat }: Props = $props();
  const { t } = useI18n();
</script>

<div class="flex flex-col items-center justify-center gap-3 pt-1">
  {#if saveNotice}
    <p
      class={[
        'w-full max-w-2xl rounded-r-xl border-l-[3px] px-4 py-2.5 text-[0.875rem] bg-tt-surface border border-tt-separator/45 text-tt-text-secondary',
        saveNotice.tone === 'warning'
          ? 'border-l-status-orange'
          : 'border-l-tt-primary',
      ].join(' ')}
      role="status"
      data-result-save-notice="true"
    >
      {saveNotice.text}
    </p>
  {/if}

  <AppButton
    inline
    large
    rounded
    tonal
    class="min-h-[44px] min-w-[210px] px-6 font-semibold border border-tt-separator/60 hover:border-tt-primary/40"
    onclick={onrepeat}
  >
    <ArrowCounterClockwise class="w-4 h-4 shrink-0 text-tt-result-speed-fg" aria-hidden="true" />
    <span>{actions.repeatLabel}</span>
  </AppButton>

  <p class="text-[0.8125rem] text-tt-text-secondary flex items-center gap-1.5">
    <span>{t('arena.hintPress')}</span>
    <kbd
      class="px-2 py-0.5 bg-tt-surface rounded-md border border-tt-separator/70 font-semibold text-tt-text text-[0.8125rem] tabular-nums"
      >Ctrl</kbd
    >
    <span>+</span>
    <kbd
      class="px-2 py-0.5 bg-tt-surface rounded-md border border-tt-separator/70 font-semibold text-tt-text text-[0.8125rem] tabular-nums"
      >Enter</kbd
    >
    <span>{actions.shortcutVerb}</span>
  </p>
</div>

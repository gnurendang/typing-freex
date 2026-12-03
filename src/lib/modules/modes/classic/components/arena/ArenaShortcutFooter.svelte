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

  interface Props {
    mode: string;
    isRunning: boolean;
  }

  let { mode, isRunning }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="w-full flex-shrink-0 text-center text-xs text-tt-text-secondary py-1.5 transition-opacity duration-150 {isRunning
    ? 'opacity-20 hover:opacity-100'
    : 'opacity-100'}"
>
  {#if mode === 'zen'}
    <span class="mr-1">
      {t('arena.hintPress')} <kbd
        class="px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator text-[11px]"
        >Shift</kbd
      >
      +
      <kbd
        class="px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator text-[11px]"
        >Enter</kbd
      > {t('arena.hintToFinishZen')} ·
    </span>
  {/if}
  {t('arena.hintPress')}
  <kbd
    class="px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator text-[11px]"
    >Tab</kbd
  >
  +
  <kbd
    class="px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator text-[11px]"
    >Enter</kbd
  >
  {t('arena.hintToRestart')} ·
  <kbd
    class="px-1.5 py-0.5 bg-tt-surface-2 rounded-md text-tt-text font-mono border border-tt-separator text-[11px]"
    >Esc</kbd
  > {t('arena.hintToAbort')}
</div>

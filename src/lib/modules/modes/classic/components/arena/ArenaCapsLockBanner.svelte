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
  import { fly } from 'svelte/transition';
  import { Lock } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    visible: boolean;
    compactTop?: boolean;
  }

  let { visible, compactTop = false }: Props = $props();

  const { t } = useI18n();
</script>

{#if visible}
  <div
    transition:fly={{ y: -8, duration: 200 }}
    class={[
      'absolute left-1/2 -translate-x-1/2 z-20 pointer-events-none flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-tt-surface-elevated border border-tt-separator/60 text-status-orange text-xs font-semibold shadow-sm',
      compactTop ? 'top-10' : 'top-14',
    ].join(' ')}
  >
    <span
      class="inline-flex items-center justify-center w-4 h-4 rounded bg-status-orange/25 text-[10px] font-mono font-bold leading-none"
      >⇪</span
    >
    <Lock class="w-3.5 h-3.5 shrink-0" />
    <span>{t('arena.capsLock')}</span>
  </div>
{/if}

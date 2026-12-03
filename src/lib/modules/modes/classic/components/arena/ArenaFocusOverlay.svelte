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
  import { Cursor } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    visible: boolean;
    onRefocus: () => void;
  }

  let { visible, onRefocus }: Props = $props();

  const { t } = useI18n();
</script>

{#if visible}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="absolute inset-0 z-30 flex items-center justify-center cursor-pointer select-none animate-fade-in"
    onclick={(e) => {
      e.stopPropagation();
      onRefocus();
    }}
  >
    <div
      class="flex items-center gap-2.5 font-mono text-sm sm:text-base text-tt-text-secondary hover:text-tt-text transition-colors duration-150 select-none"
    >
      <Cursor size={18} weight="fill" class="shrink-0 text-tt-text-secondary" />
      <span>{t('arena.clickToFocus')}</span>
    </div>
  </div>
{/if}

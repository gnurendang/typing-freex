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
  import type { Component } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  const { t } = useI18n();
  let ViewComponent = $state<Component | null>(null);
  let hasError = $state(false);

  function loadView() {
    hasError = false;
    import('#lib/modules/mode-select/components/ModeSelectView.svelte')
      .then((mod) => {
        ViewComponent = mod.default;
      })
      .catch(() => {
        hasError = true;
      });
  }

  loadView();
</script>

{#if ViewComponent}
  <ViewComponent />
{:else if hasError}
  <div class="flex items-center justify-center min-h-[50vh] w-full">
    <button
      type="button"
      class="px-4 py-2 rounded-xl bg-tt-surface-elevated border border-tt-separator/60 text-tt-text-secondary hover:text-tt-text text-sm font-medium"
      onclick={loadView}
    >
      {t('modeSelect.back')}
    </button>
  </div>
{:else}
  <div class="flex items-center justify-center min-h-[50vh] w-full">
    <div class="w-8 h-8 rounded-full border-2 border-tt-primary/20 border-t-tt-primary animate-spin"></div>
  </div>
{/if}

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
   * Pure $props() About Dialog Credits & Acknowledgements Sub-View.
   * Flat Layer 2 panel with 1px dividers and 100% localized descriptions.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { AboutCreditView } from '../types/about-ui.types.js';

  interface Props {
    credits: readonly AboutCreditView[];
  }

  let { credits }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="w-full min-w-0 max-w-full overflow-hidden rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] px-4 sm:px-5 py-1"
>
  {#each credits as credit (credit.id)}
    <div class="py-3 flex flex-col gap-0.5 min-w-0">
      <div class="flex items-baseline justify-between gap-3 flex-wrap min-w-0">
        <span class="text-sm font-semibold text-tt-text break-words [overflow-wrap:anywhere]">
          {credit.name}
        </span>
        <span class="text-[0.8125rem] font-medium text-[var(--tt-about-text-muted)] break-words">
          {t(credit.roleKey)}
        </span>
      </div>
      <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-snug break-words [overflow-wrap:anywhere]">
        {t(credit.detailKey)}
      </p>
    </div>
  {/each}
</div>

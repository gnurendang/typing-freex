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
  import { ArrowsDownUp as PhArrowsDownUp } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    headerLabel: string;
    hiddenCount: number;
    ontoggle: () => void;
  }

  let { headerLabel, hiddenCount, ontoggle }: Props = $props();

  const { t } = useI18n();
</script>

<button
  type="button"
  class="w-full min-h-[44px] py-2 px-4 bg-tt-gitdiff-hunk-bg hover:bg-tt-surface-2 text-tt-gitdiff-hunk-fg text-[0.8125rem] font-sans font-semibold flex items-center justify-center gap-2.5 cursor-pointer select-none border-y border-tt-gitdiff-hunk-border motion-safe:transition-colors duration-150"
  onclick={ontoggle}
>
  <PhArrowsDownUp class="w-4 h-4 shrink-0" aria-hidden="true" />
  <span class="font-mono text-[0.8125rem]">{headerLabel}</span>
  <span aria-hidden="true">·</span>
  <span>{t('customText.diffShowHidden', { count: hiddenCount })}</span>
</button>

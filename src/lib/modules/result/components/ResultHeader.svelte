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
  import { RESULT_ATTRIBUTION_MAX_WIDTH } from '../logic/result-layout-policy.js';
  import type { ResultHeaderViewModel } from '../types/result-ui.types.js';

  interface Props {
    header: ResultHeaderViewModel;
  }

  let { header }: Props = $props();
  const { t } = useI18n();
</script>

<header class="text-center space-y-2">
  <h1
    class={[
      'flex flex-wrap items-baseline justify-center gap-x-2.5 text-3xl sm:text-4xl font-extrabold tracking-tight',
      header.isFailed ? 'text-tt-result-failed-title' : 'text-tt-text',
    ].join(' ')}
  >
    <span>{header.titleText}</span>
    {#if header.difficultyAccent}
      <span
        class="text-xl sm:text-2xl font-bold tracking-wide text-tt-text-secondary select-none"
      >
        · {header.difficultyAccent}
      </span>
    {/if}
  </h1>

  <!-- Row 1: Calm Typographic Context Metadata (Zero Badge Soup) -->
  {#if header.contextItems.length > 0}
    <p
      class="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-tt-text-secondary font-medium"
      data-result-context="true"
    >
      {#each header.contextItems as item, idx (idx)}
        {#if idx > 0}
          <span aria-hidden="true" class="text-tt-separator">·</span>
        {/if}
        <span class={idx === 0 ? 'text-tt-text font-semibold' : ''}>{item}</span>
      {/each}
    </p>
  {/if}

  <!-- Row 2: Dedicated Wrappable Source Attribution (Zero Clipping) -->
  {#if header.attributionText}
    <p
      class={[
        RESULT_ATTRIBUTION_MAX_WIDTH,
        'mx-auto px-2 text-[0.875rem] text-tt-text-secondary leading-relaxed break-words [overflow-wrap:anywhere]',
      ].join(' ')}
      data-result-attribution="true"
    >
      <span class="font-semibold text-tt-text">
        {header.attributionKind === 'custom'
          ? t('result.customTitleLabel')
          : t('result.sourceLabel')}
      </span>
      <span>{header.attributionText}</span>
    </p>
  {/if}
</header>

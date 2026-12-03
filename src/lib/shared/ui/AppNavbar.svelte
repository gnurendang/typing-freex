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
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  interface Props extends HTMLAttributes<HTMLElement> {
    title?: string;
    subtitle?: string;
    class?: string;
    left?: Snippet;
    right?: Snippet;
    titleSlot?: Snippet;
    [key: string]: unknown;
  }

  let {
    title = '',
    subtitle = '',
    class: className = '',
    left,
    right,
    titleSlot,
    ...rest
  }: Props = $props();
</script>

<header
  class={[
    'sticky top-0 z-20 w-full h-12 border-b border-[var(--tt-glass-border)] bg-[var(--tt-glass-bg)] shadow-glass flex items-center justify-between px-4 select-none shrink-0',
    className,
  ].filter(Boolean).join(' ')}
  style="isolation: isolate; transform: translateZ(0); contain: layout style;"
  {...rest}
>
  <div class="flex items-center gap-2 min-w-0">
    {#if left}
      {@render left()}
    {/if}
    <div class="flex flex-col min-w-0">
      {#if titleSlot}
        {@render titleSlot()}
      {:else if title}
        <span class="font-bold text-sm text-tt-text truncate">{title}</span>
      {/if}
      {#if subtitle}
        <span class="text-[11px] text-tt-text-secondary truncate">{subtitle}</span>
      {/if}
    </div>
  </div>

  {#if right}
    <div class="flex items-center gap-2 shrink-0">
      {@render right()}
    </div>
  {/if}
</header>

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
    icons?: boolean;
    class?: string;
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    icons: _icons = false,
    class: className = '',
    children,
    ...rest
  }: Props = $props();
</script>

<nav
  class={[
    'w-full h-14 border-t border-[var(--tt-glass-border)] bg-[var(--tt-glass-bg)] shadow-glass flex items-center justify-around px-2 z-20 shrink-0',
    className,
  ].filter(Boolean).join(' ')}
  {...rest}
>
  {@render children?.()}
</nav>

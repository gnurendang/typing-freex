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

  interface Props extends HTMLAttributes<HTMLDivElement> {
    maxWidth?: string;
    padded?: boolean;
    verticalAlign?: 'start' | 'center';
    class?: string;
    children?: Snippet;
    [key: string]: unknown;
  }

  let {
    maxWidth = 'max-w-5xl',
    padded = true,
    verticalAlign = 'start',
    class: className = '',
    children,
    ...rest
  }: Props = $props();
</script>

<div
  class={[
    'relative w-full min-h-full flex flex-col items-center bg-transparent',
    verticalAlign === 'center' ? 'flex-none justify-start' : 'flex-1 justify-start',
    className,
  ].filter(Boolean).join(' ')}
  {...rest}
>
  <div
    class={[
      'w-full mx-auto flex flex-col',
      verticalAlign === 'center' ? 'my-auto' : '',
      maxWidth,
      padded ? 'p-4 sm:p-6 lg:p-8 gap-6' : '',
    ].filter(Boolean).join(' ')}
    style="contain: layout style;"
  >
    {@render children?.()}
  </div>
</div>

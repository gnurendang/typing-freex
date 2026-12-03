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
   * Pure Reusable Empty Search State for Settings Views (UNIX Presentation Layer).
   * Zero store dependencies — receives display strings via `$props()`.
   */
  import { MagnifyingGlass } from 'phosphor-svelte';

  interface Props {
    query: string;
    noResultsText: string;
  }

  let { query, noResultsText }: Props = $props();
</script>

<div
  class="flex flex-col items-center justify-center py-16 text-tt-text-secondary"
  role="status"
>
  <MagnifyingGlass class="w-10 h-10 mb-3 opacity-40" aria-hidden="true" />
  <p class="text-sm font-medium text-tt-text">{noResultsText}</p>
  <p class="text-xs mt-1 opacity-75">"{query}"</p>
</div>


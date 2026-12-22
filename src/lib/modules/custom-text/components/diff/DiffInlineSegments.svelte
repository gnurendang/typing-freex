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
  import type { DiffSegment } from '../../types/diff.types';

  interface Props {
    segments?: readonly DiffSegment[] | null;
    fallbackText?: string | null;
    highlightKind: 'delete' | 'insert';
  }

  let { segments, fallbackText, highlightKind }: Props = $props();
</script>

{#if segments && segments.length > 0}
  {#each segments as seg, sIdx (sIdx)}
    {#if highlightKind === 'delete' && seg.type === 'delete'}
      <del class="no-underline line-through decoration-current/80 bg-tt-gitdiff-del-word-bg text-tt-gitdiff-del-fg font-semibold px-0.5 rounded-xs">{seg.text}</del>
    {:else if highlightKind === 'insert' && seg.type === 'insert'}
      <ins class="no-underline underline decoration-2 underline-offset-2 decoration-current/80 bg-tt-gitdiff-add-word-bg text-tt-gitdiff-add-fg font-semibold px-0.5 rounded-xs">{seg.text}</ins>
    {:else}
      <span>{seg.text}</span>
    {/if}
  {/each}
{:else}
  {fallbackText && fallbackText.length > 0 ? fallbackText : '\u00A0'}
{/if}

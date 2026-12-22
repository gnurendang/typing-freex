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
   * Pure $props() What's New View (single current version from CHANGELOG.md).
   * Declarative inline segments (`text` | `strong` | `code`), zero `{@html}`,
   * zero nested card cages, flat 1px dividers, >= 0.8125rem typography.
   */
  import type { ChangelogEntryItem } from '$core/app/changelog-parser';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { AboutWhatsNewViewModel } from '../types/about-ui.types.js';

  interface Props {
    whatsNew: AboutWhatsNewViewModel;
  }

  let { whatsNew }: Props = $props();

  const { t } = useI18n();
</script>

{#snippet renderEntry(item: ChangelogEntryItem, depth: number)}
  <li class="text-[0.8125rem] leading-relaxed text-tt-text break-words [overflow-wrap:anywhere]">
    <span>
      {#each item.segments as segment, segIndex (segIndex)}
        {#if segment.kind === 'strong'}
          <strong class="font-semibold text-tt-text">{segment.text}</strong>
        {:else if segment.kind === 'code'}
          <code
            class="px-1 py-0.5 rounded bg-tt-surface-2 text-tt-text text-[0.8125rem] font-mono break-words [overflow-wrap:anywhere]"
          >{segment.text}</code>
        {:else}
          {segment.text}
        {/if}
      {/each}
    </span>
    {#if item.children.length > 0}
      <ul
        class={[
          'list-disc space-y-1.5 mt-1.5 marker:text-[var(--tt-about-text-muted)]',
          depth < 2 ? 'pl-4' : 'pl-3',
        ].join(' ')}
      >
        {#each item.children as child, childIndex (childIndex)}
          {@render renderEntry(child, depth + 1)}
        {/each}
      </ul>
    {/if}
  </li>
{/snippet}

<div
  class="rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] px-4 sm:px-5 py-1"
>
  <header class="py-3.5 flex flex-col gap-1">
    <div class="flex items-baseline justify-between gap-3">
      <h4 class="text-sm font-bold text-tt-text tabular-nums">
        {whatsNew.versionTag}
      </h4>
      {#if whatsNew.date}
        <span class="text-[0.8125rem] text-[var(--tt-about-text-muted)] tabular-nums shrink-0">
          {whatsNew.date}
        </span>
      {:else if whatsNew.statusLabelKey}
        <span class="text-[0.8125rem] font-medium text-[var(--tt-about-text-muted)] shrink-0">
          {t(whatsNew.statusLabelKey)}
        </span>
      {/if}
    </div>
    {#if whatsNew.source === 'unreleased'}
      <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-relaxed max-w-[65ch]">
        {t(whatsNew.sourceNoteKey, whatsNew.sourceNoteParams)}
      </p>
    {/if}
  </header>

  {#if whatsNew.emptyMessageKey}
    <p class="py-4 text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-relaxed max-w-[65ch]">
      {t(whatsNew.emptyMessageKey, whatsNew.sourceNoteParams)}
    </p>
  {:else}
    {#each whatsNew.groups as group, groupIndex (group.heading || groupIndex)}
      <section class="py-3.5 flex flex-col gap-2">
        {#if group.heading}
          <h5 class="text-[0.8125rem] sm:text-sm font-semibold text-tt-text leading-snug">
            {group.heading}
          </h5>
        {/if}
        <ul class="list-disc pl-4 space-y-2 marker:text-[var(--tt-about-text-muted)]">
          {#each group.items as item, itemIndex (itemIndex)}
            {@render renderEntry(item, 0)}
          {/each}
        </ul>
      </section>
    {/each}
  {/if}

  <footer class="py-3">
    <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)]">
      {t(whatsNew.footerKey)}
    </p>
  </footer>
</div>

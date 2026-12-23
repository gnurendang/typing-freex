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
   * Uses unlayered scoped wrapping rules so long paths/identifiers never clip
   * against the dialog edge in WebKitGTK, WKWebView, or WebView2.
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
  <li class="about-changelog-entry text-[0.8125rem] leading-relaxed text-tt-text">
    <span class="about-changelog-inline">
      {#each item.segments as segment, segIndex (segIndex)}
        {#if segment.kind === 'strong'}
          <strong class="about-changelog-inline font-semibold text-tt-text">{segment.text}</strong>
        {:else if segment.kind === 'code'}
          <code
            class="about-changelog-code px-1 py-0.5 rounded bg-tt-surface-2 text-tt-text text-[0.8125rem] font-mono"
          >{segment.text}</code>
        {:else}
          {segment.text}
        {/if}
      {/each}
    </span>
    {#if item.children.length > 0}
      <ul
        class={[
          'list-disc space-y-1.5 mt-1.5 min-w-0 max-w-full marker:text-[var(--tt-about-text-muted)]',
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
  class="w-full min-w-0 max-w-full overflow-hidden rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] px-4 sm:px-5 py-1"
>
  <header class="py-3.5 flex flex-col gap-1 min-w-0">
    <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 min-w-0">
      <h4 class="text-sm font-bold text-tt-text tabular-nums break-words">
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
      <p class="about-changelog-entry text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-relaxed">
        {t(whatsNew.sourceNoteKey, whatsNew.sourceNoteParams)}
      </p>
    {/if}
  </header>

  {#if whatsNew.emptyMessageKey}
    <p class="about-changelog-entry py-4 text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-relaxed">
      {t(whatsNew.emptyMessageKey, whatsNew.sourceNoteParams)}
    </p>
  {:else}
    {#each whatsNew.groups as group, groupIndex (group.heading || groupIndex)}
      <section class="py-3.5 flex flex-col gap-2 min-w-0">
        {#if group.heading}
          <h5 class="about-changelog-entry text-[0.8125rem] sm:text-sm font-semibold text-tt-text leading-snug">
            {group.heading}
          </h5>
        {/if}
        <ul class="list-disc pl-4 space-y-2 min-w-0 max-w-full marker:text-[var(--tt-about-text-muted)]">
          {#each group.items as item, itemIndex (itemIndex)}
            {@render renderEntry(item, 0)}
          {/each}
        </ul>
      </section>
    {/each}
  {/if}

  <footer class="py-3 min-w-0">
    <p class="about-changelog-entry text-[0.8125rem] text-[var(--tt-about-text-muted)]">
      {t(whatsNew.footerKey)}
    </p>
  </footer>
</div>

<style>
  .about-changelog-entry {
    min-width: 0;
    max-width: 100%;
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  .about-changelog-inline {
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-word;
  }

  code.about-changelog-code {
    display: inline;
    white-space: normal;
    overflow-wrap: anywhere;
    word-break: break-all;
    -webkit-box-decoration-break: clone;
    box-decoration-break: clone;
  }
</style>

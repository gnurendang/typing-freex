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
   * Stage 6 — Pure $props() Learning Shortcuts Help Popup.
   * Classic-parity structured 2-column category panels with active-context indicator,
   * tactile <kbd> keycaps, sentence-case headings, >= 0.8125rem text, zero AI slop.
   */
  import {
    BookOpen,
    Compass,
    CornersOut,
    FlagCheckered,
    Keyboard,
    SlidersHorizontal,
  } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppDialog } from '#lib/shared/ui/index.js';
  import { buildLearningShortcutsPopupViewModel } from '../logic/learning-shortcut-presenter.js';
  import type {
    LearningShortcutCategory,
    LearningShortcutContext,
  } from '../logic/learning-shortcut-types.js';

  interface Props {
    isOpen?: boolean;
    activeContext?: LearningShortcutContext;
    onclose?: () => void;
  }

  let {
    isOpen = false,
    activeContext = 'global',
    onclose,
  }: Props = $props();

  const { t } = useI18n();

  const vm = $derived(buildLearningShortcutsPopupViewModel(activeContext));

  function resolveCategoryIcon(category: LearningShortcutCategory) {
    switch (category) {
      case 'navigation':
        return Compass;
      case 'curriculum':
        return BookOpen;
      case 'arena':
        return SlidersHorizontal;
      case 'typing':
        return Keyboard;
      case 'result':
        return FlagCheckered;
      case 'app':
      default:
        return CornersOut;
    }
  }
</script>

<AppDialog
  {isOpen}
  maxWidth="max-w-4xl"
  showCloseButton={true}
  {onclose}
>
  {#snippet titleSlot()}
    <span class="inline-flex items-center gap-2.5">
      <Keyboard class="w-5 h-5 text-tt-primary shrink-0" weight="duotone" aria-hidden="true" />
      <span>{t('learning.shortcuts.modalTitle')}</span>
    </span>
  {/snippet}

  <div class="flex flex-col gap-4 py-1">
    <!-- Active Screen Context & Typing Safety Bar -->
    <div class="rounded-xl bg-tt-bg/75 dark:bg-tt-surface px-4 py-2.5 border border-tt-separator/35 flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2 text-[0.8125rem] text-tt-text">
        <span class="text-tt-text-secondary">{t('learning.shortcuts.activeContextPrefix')}</span>
        <span class="font-semibold text-tt-primary">{t(vm.activeContextLabelKey)}</span>
      </div>
      <span class="text-[0.8125rem] text-tt-text-secondary">
        {t('learning.shortcuts.typingSafeNote')}
      </span>
    </div>

    <!-- Structured 2-Column Category Panels (Classic-Parity Readability, Zero AI Slop) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      {#each vm.groups as group (group.id)}
        {@const CategoryIcon = resolveCategoryIcon(group.id)}
        <section
          aria-labelledby="learning-shortcut-group-{group.id}"
          class={[
            'rounded-xl bg-tt-bg/70 dark:bg-tt-surface p-4 border flex flex-col gap-3 min-w-0',
            group.isActiveContextGroup
              ? 'border-tt-primary/65 border-l-[3px] border-l-tt-primary'
              : 'border-tt-separator/35',
          ].join(' ')}
        >
          <div class="border-b border-tt-separator/35 pb-2 flex flex-col gap-0.5">
            <div class="flex items-center justify-between gap-2">
              <h4
                id="learning-shortcut-group-{group.id}"
                class="text-sm font-semibold text-tt-text inline-flex items-center gap-2 min-w-0"
              >
                <CategoryIcon
                  class={[
                    'w-4 h-4 shrink-0',
                    group.isActiveContextGroup ? 'text-tt-primary' : 'text-tt-text-secondary',
                  ].join(' ')}
                  weight={group.isActiveContextGroup ? 'fill' : 'regular'}
                  aria-hidden="true"
                />
                <span>{t(group.titleKey)}</span>
              </h4>
              {#if group.isActiveContextGroup}
                <span class="text-[0.8125rem] font-semibold text-tt-primary shrink-0">
                  {t('learning.shortcuts.activeGroupMarker')}
                </span>
              {/if}
            </div>
            <p class="text-[0.8125rem] text-tt-text-secondary leading-snug">
              {t(group.subtitleKey)}
            </p>
          </div>

          <ul class="divide-y divide-tt-separator/25">
            {#each group.items as item (item.id)}
              <li class="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <span class="text-[0.875rem] text-tt-text leading-snug min-w-0">
                  {t(item.i18nKey)}
                </span>

                <span class="inline-flex flex-wrap items-center justify-end gap-1.5 shrink-0">
                  {#each item.keyCombos as combo, comboIdx (`${item.id}-combo-${comboIdx}`)}
                    {#if comboIdx > 0}
                      <span class="text-[0.8125rem] text-tt-text-secondary select-none px-0.5">
                        {t('learning.shortcuts.orSeparator')}
                      </span>
                    {/if}
                    <span
                      class="inline-flex items-center gap-1 whitespace-nowrap"
                      aria-label={combo.join(' + ')}
                    >
                      {#each combo as token, tokenIdx (`${item.id}-${comboIdx}-${tokenIdx}-${token}`)}
                        {#if tokenIdx > 0}
                          <span class="text-[0.8125rem] text-tt-text-secondary select-none" aria-hidden="true">+</span>
                        {/if}
                        <kbd
                          class="min-w-[1.625rem] px-2 py-0.5 text-center text-[0.8125rem] font-mono font-semibold rounded-md bg-tt-surface-elevated text-tt-text border border-tt-separator border-b-2 tabular-nums"
                        >
                          {token}
                        </kbd>
                      {/each}
                    </span>
                  {/each}
                </span>
              </li>
            {/each}
          </ul>
        </section>
      {/each}
    </div>
  </div>

  {#snippet buttonsSlot()}
    <div class="flex flex-wrap items-center justify-between w-full gap-3">
      <span class="text-[0.8125rem] text-tt-text-secondary">
        {t('learning.shortcuts.hintFooter', { key: 'Esc / Ctrl + / / F1' })}
      </span>
      <AppButton variant="tonal" inline={true} class="min-h-[44px]" onclick={onclose}>
        {t('common.close')}
      </AppButton>
    </div>
  {/snippet}
</AppDialog>

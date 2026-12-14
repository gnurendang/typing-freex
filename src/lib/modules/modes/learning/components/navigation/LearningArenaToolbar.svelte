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
   * Stage 3 — Pure $props() Distraction-Free Learning Arena Toolbar.
   * Maintains the exact `h-11` (`44px`) single-row chrome geometry of Classic `Navigation.svelte`
   * while exposing lesson context, language scope (or Universal Keys badge), and compact session actions.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { fullscreenStore } from '#lib/shared/utils/fullscreen.svelte.js';
  import { AppBadge, AppBrandMark, AppSelect, type SelectOption } from '#lib/shared/ui/index.js';
  import {
    ArrowLeft,
    ArrowsClockwise,
    Gear,
    Keyboard,
    SpeakerHigh,
    SpeakerSlash,
  } from 'phosphor-svelte';

  interface Props {
    arenaTitle?: string | null;
    arenaStageLabel?: string | null;
    arenaSupportsLanguage?: boolean;
    arenaShowUniversalBadge?: boolean;
    arenaLanguageMenuHeader?: string;
    arenaLanguage?: string;
    languageOptions?: SelectOption[];
    soundEnabled?: boolean;
    onback: () => void;
    onarenalanguagechange?: (lang: string) => void;
    onlangmenuopenchange?: (open: boolean) => void;
    onrestart?: () => void;
    ontogglesound?: () => void;
    onopensettings?: () => void;
    onopenshortcuts?: () => void;
  }

  let {
    arenaTitle = null,
    arenaStageLabel = null,
    arenaSupportsLanguage = false,
    arenaShowUniversalBadge = false,
    arenaLanguageMenuHeader,
    arenaLanguage = 'en',
    languageOptions = [],
    soundEnabled = true,
    onback,
    onarenalanguagechange,
    onlangmenuopenchange,
    onrestart,
    ontogglesound,
    onopensettings,
    onopenshortcuts,
  }: Props = $props();

  const { t } = useI18n();
  const hasCustomWindowChrome = $derived(
    typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window && !fullscreenStore.isFullscreen,
  );
</script>

<div class="w-full h-full flex items-center justify-between gap-2.5">
  <!-- Left: Brand Monogram (non-custom chrome only) + Clean Exit to Curriculum -->
  <div class="flex items-center gap-2 shrink-0">
    {#if !hasCustomWindowChrome}
      <AppBrandMark class="w-6 h-6 hidden sm:block" variant="emblem" />
    {/if}

    <button
      type="button"
      title={t('learning.header.backToCurriculum')}
      aria-label={t('learning.header.backToCurriculum')}
      class="h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5 motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary"
      onclick={onback}
    >
      <ArrowLeft class="w-4 h-4 shrink-0" weight="bold" aria-hidden="true" />
      <span class="hidden sm:inline truncate">{t('learning.header.backToCurriculum')}</span>
    </button>
  </div>

  <!-- Center: Single-Row Lesson Context & Language Scope -->
  <div class="flex items-center justify-center gap-2 min-w-0 flex-1">
    {#if arenaTitle}
      <h1 class="text-xs sm:text-sm font-semibold tracking-tight text-tt-text truncate max-w-[14rem] sm:max-w-[22rem]">
        {arenaTitle}
      </h1>
    {/if}

    {#if arenaStageLabel}
      <AppBadge variant="muted" size="sm" class="shrink-0">
        {arenaStageLabel}
      </AppBadge>
    {/if}

    {#if arenaSupportsLanguage && languageOptions.length > 0 && onarenalanguagechange}
      <div class="w-36 sm:w-44 shrink-0">
        <AppSelect
          value={arenaLanguage}
          options={languageOptions}
          size="xs"
          block={true}
          align="right"
          menuHeader={arenaLanguageMenuHeader}
          ariaLabel={t('learning.levelCard.levelLanguageAria')}
          onchange={(val) => onarenalanguagechange(String(val))}
          onopenchange={(open) => onlangmenuopenchange?.(open)}
        />
      </div>
    {:else if arenaShowUniversalBadge}
      <AppBadge variant="muted" size="sm" class="shrink-0 hidden md:inline-flex">
        {t('learning.levelCard.universalBadge')}
      </AppBadge>
    {/if}
  </div>

  <!-- Right: Compact Classic-Style Session Utilities (Redo / Sound / Settings) -->
  <div class="flex items-center gap-1 shrink-0">
    {#if onrestart}
      <button
        type="button"
        title={t('learning.arena.restartShortcut')}
        aria-label={t('learning.stageInstruction.redoButton')}
        class="h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5 motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary"
        onclick={onrestart}
      >
        <ArrowsClockwise class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span class="hidden lg:inline truncate">{t('learning.stageInstruction.redoButton')}</span>
      </button>
    {/if}

    {#if ontogglesound}
      <button
        type="button"
        title={t('learning.arena.toggleSound')}
        aria-label={t('learning.arena.toggleSound')}
        aria-pressed={soundEnabled}
        class={[
          'h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary',
          soundEnabled
            ? 'bg-tt-primary/15 text-tt-primary font-semibold'
            : 'text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5',
        ].join(' ')}
        onclick={ontogglesound}
      >
        {#if soundEnabled}
          <SpeakerHigh class="w-4 h-4 shrink-0" weight="fill" aria-hidden="true" />
        {:else}
          <SpeakerSlash class="w-4 h-4 shrink-0" aria-hidden="true" />
        {/if}
        <span class="hidden xl:inline truncate">{t('learning.arena.toggleSound')}</span>
      </button>
    {/if}

    {#if onopensettings || onopenshortcuts}
      <div class="w-px h-3.5 bg-[var(--tt-separator)] mx-0.5" aria-hidden="true"></div>

      {#if onopenshortcuts}
        <button
          type="button"
          title={t('learning.shortcuts.openButtonTooltip')}
          aria-label={t('learning.shortcuts.openButtonAria')}
          class="h-7 px-2 rounded-lg flex items-center justify-center text-xs font-medium text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5 motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary"
          onclick={onopenshortcuts}
        >
          <Keyboard class="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      {/if}

      {#if onopensettings}
        <button
          type="button"
          title={t('learning.arena.openSettings')}
          aria-label={t('learning.arena.openSettings')}
          class="h-7 px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-medium text-tt-text-secondary hover:text-tt-text hover:bg-black/5 dark:hover:bg-white/5 motion-safe:transition-[background-color,color,transform] duration-150 cursor-pointer shrink-0 active:scale-95 focus-visible:outline-2 focus-visible:outline-tt-primary"
          onclick={onopensettings}
        >
          <Gear class="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      {/if}
    {/if}
  </div>
</div>

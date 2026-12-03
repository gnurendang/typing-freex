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
  import { onMount } from 'svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '../stores/settings.store.svelte';
  import {
    AppPage,
    AppSearchbar,
    AppSegmented,
    AppSegmentedButton,
    AppSettingsSearchEmpty,
  } from '#lib/shared/ui/index.js';
  import { Gear, Database } from 'phosphor-svelte';
  import DataToolsView from '#lib/modules/database/components/DataToolsView.svelte';
  import AppearanceSettingsSection from './AppearanceSettingsSection.svelte';
  import EngineSettingsSection from './EngineSettingsSection.svelte';
  import KeymapSettingsSection from './KeymapSettingsSection.svelte';
  import HandGuideSettingsSection from './HandGuideSettingsSection.svelte';
  import TapeSettingsSection from './TapeSettingsSection.svelte';
  import AboutSettingsSection from './AboutSettingsSection.svelte';
  import SoundSettingsSection from '#lib/modules/typing-sound/components/SoundSettingsSection.svelte';
  import { filterSettings } from '../logic/settings-search.js';
  import { SETTINGS_ITEMS, SETTINGS_SECTIONS } from '../logic/settings-registry.js';

  const { t } = useI18n();
  const settingsStore = useSettingsStore();

  let activeTab = $state<'general' | 'database'>('general');
  let searchQuery = $state('');

  const filterResult = $derived.by(() =>
    filterSettings(searchQuery, SETTINGS_ITEMS, SETTINGS_SECTIONS, t)
  );

  function isSectionVisible(sectionId: string): boolean {
    return filterResult.visibleSectionIds.has(sectionId);
  }

  function isItemVisible(itemId: string): boolean {
    return filterResult.matchedItemIds.has(itemId);
  }

  onMount(() => {
    settingsStore.loadSettings();
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'database' || tab === 'data') {
        activeTab = 'database';
      }
    }
  });

  function switchTab(tab: 'general' | 'database') {
    activeTab = tab;
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  }
</script>

<AppPage maxWidth="max-w-5xl" class="select-none space-y-6 animate-fade-in pb-12">
  <!-- Header with Segmented Navigation -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-tt-separator/50 pb-5">
    <div>
      <h1 class="text-2xl font-bold tracking-tight text-tt-text">{t('settings.title')}</h1>
      <p class="text-sm text-tt-text-secondary mt-1">
        {t('settings.subtitle')}
      </p>
    </div>

    <!-- Segmented Tab Switcher -->
    <AppSegmented rounded strong class="w-full sm:w-80 shrink-0">
      <AppSegmentedButton
        active={activeTab === 'general'}
        onclick={() => switchTab('general')}
      >
        <div class="flex items-center justify-center gap-1.5">
          <Gear class="w-3.5 h-3.5" />
          <span>{t('settings.tabGeneral')}</span>
        </div>
      </AppSegmentedButton>
      <AppSegmentedButton
        active={activeTab === 'database'}
        onclick={() => switchTab('database')}
      >
        <div class="flex items-center justify-center gap-1.5">
          <Database class="w-3.5 h-3.5" />
          <span>{t('settings.tabDatabase')}</span>
        </div>
      </AppSegmentedButton>
    </AppSegmented>
  </div>

  <!-- Tab 1: General Preferences -->
  {#if activeTab === 'general'}
    <div class="space-y-6 animate-fade-in">
      <!-- Real-time Settings Search Bar -->
      <AppSearchbar
        bind:value={searchQuery}
        placeholder={t('settings.search.placeholder')}
        onclear={() => {
          searchQuery = '';
        }}
      />

      {#if isSectionVisible('appearance')}
        <AppearanceSettingsSection />
      {/if}

      {#if isSectionVisible('engine')}
        <EngineSettingsSection {isItemVisible} />
      {/if}

      {#if isSectionVisible('sound')}
        <SoundSettingsSection />
      {/if}

      {#if isSectionVisible('tape')}
        <TapeSettingsSection />
      {/if}

      {#if isSectionVisible('hand_guide')}
        <HandGuideSettingsSection {isItemVisible} />
      {/if}

      {#if isSectionVisible('keymap')}
        <KeymapSettingsSection />
      {/if}

      {#if isSectionVisible('about')}
        <AboutSettingsSection />
      {/if}

      {#if filterResult.isEmpty && searchQuery}
        <AppSettingsSearchEmpty
          query={searchQuery}
          noResultsText={t('settings.search.noResults')}
        />
      {/if}
    </div>
  {:else}
    <!-- Tab 2: Database & Data Tools -->
    <div class="animate-fade-in">
      <DataToolsView embedded={true} />
    </div>
  {/if}
</AppPage>

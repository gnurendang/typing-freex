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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppBadge,
    AppConfirmDialog,
    AppSearchbar,
    AppSettingsSearchEmpty,
    type SelectOption,
  } from '#lib/shared/ui/index.js';
  import { filterSettings } from '#lib/shared/settings/settings-search.js';
  import {
    LEARNING_SETTINGS_ITEMS,
    LEARNING_SETTINGS_SECTIONS,
  } from '../logic/learning-settings-registry.js';
  import { CheckCircle } from 'phosphor-svelte';
  import { useLearningStore } from '../stores/learning.store.svelte.js';
  import { useLearningSettingsStore } from '../stores/learning-settings.store.svelte.js';
  import LearningLanguageSettingsSection from './settings/LearningLanguageSettingsSection.svelte';
  import LearningArenaSettingsSection from './settings/LearningArenaSettingsSection.svelte';
  import LearningKeymapSettingsSection from './settings/LearningKeymapSettingsSection.svelte';
  import LearningHandGuideSettingsSection from './settings/LearningHandGuideSettingsSection.svelte';
  import LearningSoundSettingsSection from './settings/LearningSoundSettingsSection.svelte';
  import LearningDataSettingsSection from './settings/LearningDataSettingsSection.svelte';

  interface Props {
    languageOptions: SelectOption[];
  }

  let { languageOptions }: Props = $props();

  const { t } = useI18n();
  const learningStore = useLearningStore();
  const learningSettings = useLearningSettingsStore();

  let statusBanner = $state<string | null>(null);
  let searchQuery = $state<string>('');
  let confirmResetProgressOpen = $state<boolean>(false);
  let isResettingProgress = $state<boolean>(false);
  let statusTimer: ReturnType<typeof setTimeout> | null = null;

  const filterResult = $derived.by(() =>
    filterSettings(searchQuery, LEARNING_SETTINGS_ITEMS, LEARNING_SETTINGS_SECTIONS, t),
  );

  function isSectionVisible(sectionId: string): boolean {
    return filterResult.visibleSectionIds.has(sectionId);
  }

  function isItemVisible(itemId: string): boolean {
    return filterResult.matchedItemIds.has(itemId);
  }

  function showStatus(msg: string) {
    statusBanner = msg;
    if (statusTimer) clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      statusBanner = null;
      statusTimer = null;
    }, 2400);
  }

  async function updatePref(key: string, value: string) {
    await learningSettings.updateLearningSetting(key, value);
    showStatus(t('learning.settings.statusSaved'));
  }

  async function handleResetPreferences() {
    await learningSettings.resetLearningSettingsToDefault();
    showStatus(t('learning.settings.statusResetDone'));
  }

  async function handleConfirmResetProgress() {
    isResettingProgress = true;
    try {
      await learningStore.resetCurrentLanguageProgress();
      confirmResetProgressOpen = false;
      showStatus(t('learning.settings.statusSaved'));
    } finally {
      isResettingProgress = false;
    }
  }
</script>

<div class="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6 pb-12">
  <!-- Header Banner -->
  <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-tt-separator/40 pb-4">
    <div class="min-w-0">
      <div class="flex flex-wrap items-center gap-2">
        <h2 class="text-xl sm:text-2xl font-bold tracking-tight text-tt-text">
          {t('learning.settings.title')}
        </h2>
        <AppBadge variant="primary" size="sm">
          {t('learning.settings.isolationBadge')}
        </AppBadge>
      </div>
      <p class="text-xs sm:text-sm text-tt-text-secondary mt-1">
        {t('learning.settings.subtitle')}
      </p>
    </div>

    {#if statusBanner}
      <AppBadge variant="success" size="md" role="status" class="shrink-0">
        {#snippet icon()}
          <CheckCircle class="w-3.5 h-3.5" weight="fill" />
        {/snippet}
        {statusBanner}
      </AppBadge>
    {/if}
  </div>

  <!-- Real-time Settings Search Bar (Classic Mode Parity) -->
  <AppSearchbar
    bind:value={searchQuery}
    placeholder={t('settings.search.placeholder')}
    onclear={() => {
      searchQuery = '';
    }}
  />

  {#if isSectionVisible('language_mode')}
    <LearningLanguageSettingsSection {languageOptions} {isItemVisible} onstatus={showStatus} />
  {/if}
  {#if isSectionVisible('arena')}
    <LearningArenaSettingsSection {isItemVisible} onupdate={(k, v) => void updatePref(k, v)} />
  {/if}
  {#if isSectionVisible('keymap')}
    <LearningKeymapSettingsSection {isItemVisible} onupdate={(k, v) => void updatePref(k, v)} />
  {/if}
  {#if isSectionVisible('hand_guide')}
    <LearningHandGuideSettingsSection {isItemVisible} onupdate={(k, v) => void updatePref(k, v)} />
  {/if}
  {#if isSectionVisible('sound')}
    <LearningSoundSettingsSection {isItemVisible} onupdate={(k, v) => void updatePref(k, v)} />
  {/if}
  {#if isSectionVisible('data')}
    <LearningDataSettingsSection
      {isItemVisible}
      onresetpreferences={() => void handleResetPreferences()}
      onrequestresetprogress={() => {
        confirmResetProgressOpen = true;
      }}
    />
  {/if}

  {#if filterResult.isEmpty && searchQuery.trim().length > 0}
    <AppSettingsSearchEmpty
      query={searchQuery}
      noResultsText={t('settings.search.noResults')}
    />
  {/if}

  <AppConfirmDialog
    opened={confirmResetProgressOpen}
    title={t('learning.settings.resetProgressConfirmTitle')}
    message={t('learning.settings.resetProgressConfirmMessage')}
    confirmText={t('learning.settings.resetProgressConfirmAction')}
    danger={true}
    loading={isResettingProgress}
    oncancel={() => {
      confirmResetProgressOpen = false;
    }}
    onconfirm={() => void handleConfirmResetProgress()}
  />
</div>

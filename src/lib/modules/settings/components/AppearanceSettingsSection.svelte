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
  import { Palette } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '../stores/settings.store.svelte';
  import {
    AppCard,
    AppSectionHeader,
    AppSegmented,
    AppSegmentedButton,
  } from '#lib/shared/ui/index.js';

  const { t, setLocale: applyLocale } = useI18n();
  const settingsStore = useSettingsStore();

  function setLocale(loc: 'en' | 'id') {
    settingsStore.updateSetting('ui.locale', loc);
    applyLocale(loc);
  }
</script>

<div class="flex flex-col gap-3">
  <AppSectionHeader
    title={t('settings.appearance')}
    icon={Palette}
  />

  <AppCard padding="p-4 sm:p-5">
    <div class="space-y-5">
      <!-- Interface Language -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div class="font-semibold text-sm text-tt-text">{t('settings.interfaceLanguage')}</div>
          <div class="text-xs text-tt-text-secondary">{t('settings.interfaceLanguageDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-72 sm:shrink-0">
          <AppSegmentedButton
            active={settingsStore.locale === 'en'}
            onclick={() => setLocale('en')}
          >
            English
          </AppSegmentedButton>
          <AppSegmentedButton
            active={settingsStore.locale === 'id'}
            onclick={() => setLocale('id')}
          >
            Bahasa Indonesia
          </AppSegmentedButton>
        </AppSegmented>
      </div>
    </div>
  </AppCard>
</div>

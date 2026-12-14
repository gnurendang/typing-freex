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
  import { Gauge } from 'phosphor-svelte';
  import {
    VALID_SMOOTH_CARET_SPEEDS,
    type SmoothCaretSpeed,
  } from '@/core/caret';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '../stores/settings.store.svelte';
  import {
    AppCard,
    AppSectionHeader,
    AppSegmented,
    AppSegmentedButton,
    AppSpeedUnitToggle,
    AppToggle,
  } from '#lib/shared/ui/index.js';

  interface Props {
    isItemVisible?: (itemId: string) => boolean;
  }

  let { isItemVisible = () => true }: Props = $props();

  const { t } = useI18n();
  const settingsStore = useSettingsStore();

  function setSpeedUnit(unit: 'wpm' | 'cpm') {
    settingsStore.updateSetting('test.speed_unit', unit);
  }

  function setCaretStyle(style: 'line' | 'block' | 'underline' | 'outline') {
    settingsStore.updateSetting('test.caret_style', style);
  }

  function setSmoothCaretSpeed(speed: SmoothCaretSpeed) {
    settingsStore.smoothCaret = speed;
  }

  const SMOOTH_CARET_OPTION_KEYS: Record<SmoothCaretSpeed, string> = {
    off: 'settings.smoothCaretOff',
    slow: 'settings.smoothCaretSlow',
    medium: 'settings.smoothCaretMedium',
    fast: 'settings.smoothCaretFast',
  };

  function toggleBackspaceThroughWords(val: boolean) {
    settingsStore.updateSetting('test.backspace_through_words', val ? 'true' : 'false');
  }

  function toggleForgivingAccuracy(val: boolean) {
    settingsStore.updateSetting('test.forgiving_accuracy', val ? 'true' : 'false');
  }

  function toggleRememberLanguage(val: boolean) {
    void settingsStore.updateSetting('test.remember_language', val ? 'true' : 'false');
  }
</script>

<div class="flex flex-col gap-3">
  <AppSectionHeader
    title={t('settings.engineAndUnits')}
    icon={Gauge}
  />

  <AppCard padding="p-4 sm:p-5">
    <div class="divide-y divide-tt-separator/40">
      {#if isItemVisible('speed_unit')}
        <!-- Speed Unit Toggle -->
        <AppSpeedUnitToggle
          value={settingsStore.speedUnit}
          title={t('settings.speedUnit')}
          description={t('settings.speedUnitDesc')}
          onchange={(unit) => setSpeedUnit(unit)}
          class="py-5 first:pt-0 last:pb-0"
        />
      {/if}

      {#if isItemVisible('caret_style')}
        <!-- Caret Style -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 first:pt-0 last:pb-0">
          <div>
            <div class="font-semibold text-sm text-tt-text">{t('settings.caretStyle')}</div>
            <div class="text-xs text-tt-text-secondary">{t('settings.caretStyleDesc')}</div>
          </div>
          <AppSegmented rounded strong class="w-full sm:w-72 sm:shrink-0">
            {#each ['line', 'block', 'underline', 'outline'] as const as st (st)}
              <AppSegmentedButton
                active={settingsStore.caretStyle === st}
                class="capitalize"
                onclick={() => setCaretStyle(st)}
              >
                {st}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      {/if}

      {#if isItemVisible('smooth_caret')}
        <!-- Smooth Caret Speed -->
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-5 first:pt-0 last:pb-0">
          <div>
            <div class="font-semibold text-sm text-tt-text">{t('settings.smoothCaret')}</div>
            <div class="text-[0.8125rem] text-tt-text-secondary">{t('settings.smoothCaretDesc')}</div>
          </div>
          <AppSegmented rounded strong class="w-full sm:w-80 sm:shrink-0">
            {#each VALID_SMOOTH_CARET_SPEEDS as speed (speed)}
              <AppSegmentedButton
                active={settingsStore.smoothCaret === speed}
                onclick={() => setSmoothCaretSpeed(speed)}
              >
                {t(SMOOTH_CARET_OPTION_KEYS[speed])}
              </AppSegmentedButton>
            {/each}
          </AppSegmented>
        </div>
      {/if}

      {#if isItemVisible('backspace_through_words')}
        <!-- Backspace Across Words -->
        <div class="flex items-center justify-between py-5 first:pt-0 last:pb-0">
          <div>
            <div class="font-semibold text-sm text-tt-text">{t('settings.backspaceThroughWords')}</div>
            <div class="text-xs text-tt-text-secondary">{t('settings.backspaceThroughWordsDesc')}</div>
          </div>
          <AppToggle
            checked={settingsStore.backspaceThroughWords}
            onchange={(e) => {
              const target = e.target as HTMLInputElement;
              toggleBackspaceThroughWords(target.checked);
            }}
          />
        </div>
      {/if}

      {#if isItemVisible('forgiving_accuracy')}
        <!-- Forgiving Accuracy -->
        <div class="flex items-center justify-between py-5 first:pt-0 last:pb-0">
          <div>
            <div class="font-semibold text-sm text-tt-text">{t('settings.forgivingAccuracy')}</div>
            <div class="text-xs text-tt-text-secondary">{t('settings.forgivingAccuracyDesc')}</div>
          </div>
          <AppToggle
            checked={settingsStore.forgivingAccuracy}
            onchange={(e) => {
              const target = e.target as HTMLInputElement;
              toggleForgivingAccuracy(target.checked);
            }}
          />
        </div>
      {/if}

      {#if isItemVisible('remember_language')}
        <!-- Remember Last Classic Language (Per Account) -->
        <div class="flex items-center justify-between gap-4 min-h-[44px] py-5 first:pt-0 last:pb-0">
          <div class="min-w-0 flex-1">
            <div class="font-semibold text-sm text-tt-text">{t('settings.rememberLanguage')}</div>
            <div class="text-[0.8125rem] leading-relaxed text-tt-text-secondary max-w-[65ch]">
              {t('settings.rememberLanguageDesc')}
            </div>
          </div>
          <AppToggle
            class="shrink-0"
            aria-label={t('settings.rememberLanguage')}
            checked={settingsStore.rememberLanguage}
            onchange={(e) => {
              const target = e.target as HTMLInputElement;
              toggleRememberLanguage(target.checked);
            }}
          />
        </div>
      {/if}
    </div>
  </AppCard>
</div>

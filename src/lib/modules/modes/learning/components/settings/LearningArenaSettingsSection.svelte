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
    AppCard,
    AppSectionHeader,
    AppSegmented,
    AppSegmentedButton,
    AppSpeedUnitToggle,
    AppToggle,
  } from '#lib/shared/ui/index.js';
  import { Gauge } from 'phosphor-svelte';
  import { useLearningSettingsStore } from '../../stores/learning-settings.store.svelte.js';
  import {
    VALID_LEARNING_CARET_STYLES,
    VALID_LEARNING_SMOOTH_CARET_SPEEDS,
  } from '../../logic/learning-settings-defaults.js';

  interface Props {
    isItemVisible?: (itemId: string) => boolean;
    onupdate: (key: string, value: string) => void;
  }

  let { isItemVisible = () => true, onupdate }: Props = $props();

  const { t } = useI18n();
  const learningSettings = useLearningSettingsStore();
</script>

<section class="flex flex-col gap-3">
  <AppSectionHeader title={t('learning.settings.sections.arena')} icon={Gauge} />
  <AppCard padding="p-4 sm:p-5">
    <div class="divide-y divide-tt-separator/30">
      {#if isItemVisible('learning_speed_unit')}
        <AppSpeedUnitToggle
          value={learningSettings.speedUnit}
          title={t('learning.settings.speedUnit')}
          description={t('learning.settings.speedUnitDesc')}
          onchange={(unit) => onupdate('learning.pref.speed_unit', unit)}
          class="py-4 first:pt-0 last:pb-0"
        />
      {/if}

      {#if isItemVisible('learning_caret_style')}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.caretStyle')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.caretStyleDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-80 shrink-0">
          {#each VALID_LEARNING_CARET_STYLES as st (st)}
            <AppSegmentedButton
              active={learningSettings.caretStyle === st}
              onclick={() => onupdate('learning.pref.caret_style', st)}
            >
              {t(`learning.settings.caretStyles.${st}`)}
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
      {/if}

      {#if isItemVisible('learning_smooth_caret')}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.smoothCaret')}</div>
          <div class="text-[0.8125rem] text-tt-text-secondary mt-0.5">{t('learning.settings.smoothCaretDesc')}</div>
        </div>
        <AppSegmented rounded strong class="w-full sm:w-80 shrink-0">
          {#each VALID_LEARNING_SMOOTH_CARET_SPEEDS as speed (speed)}
            <AppSegmentedButton
              active={learningSettings.smoothCaret === speed}
              onclick={() => onupdate('learning.pref.smooth_caret', speed)}
            >
              {t(`learning.settings.smoothCaretOptions.${speed}`)}
            </AppSegmentedButton>
          {/each}
        </AppSegmented>
      </div>
      {/if}

      {#if isItemVisible('learning_show_live_targets')}
      <div class="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.showLiveTargets')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.showLiveTargetsDesc')}</div>
        </div>
        <AppToggle
          checked={learningSettings.showLiveTargets}
          aria-label={t('learning.settings.showLiveTargets')}
          onchange={(e) =>
            onupdate(
              'learning.pref.show_live_targets',
              String((e.currentTarget as HTMLInputElement).checked),
            )
          }
        />
      </div>
      {/if}
    </div>
  </AppCard>
</section>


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
   * Learning Mode Sound Settings Section
   * Composes `SoundConfigControls` bound exclusively to `useLearningSettingsStore()`.
   * Completely isolated from Classic Mode `useSettingsStore()`.
   */

  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppBadge,
    AppCard,
    AppSectionHeader,
    AppToggle,
  } from '#lib/shared/ui/index.js';
  import { SpeakerHigh } from 'phosphor-svelte';
  import SoundConfigControls from '#lib/modules/typing-sound/components/SoundConfigControls.svelte';
  import { useTypingSoundController } from '#lib/modules/typing-sound/controllers/typing-sound.controller.svelte.js';
  import { useLearningSettingsStore } from '../../stores/learning-settings.store.svelte.js';

  interface Props {
    isItemVisible?: (itemId: string) => boolean;
    onupdate: (key: string, value: string) => void;
  }

  let { isItemVisible = () => true, onupdate }: Props = $props();

  const { t } = useI18n();
  const learningSettings = useLearningSettingsStore();
  const soundController = useTypingSoundController();

  const showSoundEnabled = $derived(isItemVisible('learning_sound_enabled'));
  const visibleItems = $derived({
    volume: isItemVisible('learning_sound_volume'),
    clickPack: isItemVisible('learning_sound_click_pack'),
    errorPack: isItemVisible('learning_sound_error_pack'),
  });

  $effect(() => {
    soundController.ensurePackReady(learningSettings.soundClickPack, false);
    soundController.ensurePackReady(learningSettings.soundErrorPack, true);
  });

  function setVolume(vol: number) {
    const normalized = vol.toFixed(2);
    onupdate('learning.pref.sound_volume', normalized);
    soundController.previewClickPack(learningSettings.soundClickPack, vol);
  }

  function selectClickPack(packId: string) {
    onupdate('learning.pref.sound_click_pack', packId);
    soundController.previewClickPack(packId, learningSettings.soundVolume);
  }

  function selectErrorPack(packId: string) {
    onupdate('learning.pref.sound_error_pack', packId);
    soundController.previewErrorPack(packId, learningSettings.soundVolume);
  }
</script>

<section class="flex flex-col gap-3">
  <AppSectionHeader title={t('learning.settings.sections.sound')} icon={SpeakerHigh}>
    {#snippet actions()}
      <AppBadge variant="primary" size="sm" shape="pill">
        {t('learning.settings.soundIsolationBadge')}
      </AppBadge>
    {/snippet}
  </AppSectionHeader>

  {#snippet soundEnabledToggle()}
    <div class="flex items-center justify-between gap-4">
      <div class="min-w-0 flex-1">
        <div class="font-semibold text-sm text-tt-text">{t('learning.settings.soundEnabled')}</div>
        <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.soundEnabledDesc')}</div>
      </div>
      <AppToggle
        checked={learningSettings.soundEnabled}
        aria-label={t('learning.settings.soundEnabled')}
        onchange={(e) => {
          const next = (e.currentTarget as HTMLInputElement).checked;
          onupdate('learning.pref.sound_enabled', String(next));
          if (next) {
            soundController.previewClickPack(
              learningSettings.soundClickPack,
              learningSettings.soundVolume,
            );
          }
        }}
      />
    </div>
  {/snippet}

  <AppCard padding="p-4 sm:p-5">
    <SoundConfigControls
      volume={learningSettings.soundVolume}
      clickPack={learningSettings.soundClickPack}
      errorPack={learningSettings.soundErrorPack}
      showTimeWarning={false}
      {visibleItems}
      topSlot={showSoundEnabled ? soundEnabledToggle : undefined}
      onvolumechange={setVolume}
      onclickpackchange={selectClickPack}
      onerrorpackchange={selectErrorPack}
    />
  </AppCard>
</section>

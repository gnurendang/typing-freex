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
   * Classic Mode Sound Settings Section
   * Delegates reusable controls to `SoundConfigControls` bound exclusively to `useSettingsStore()`.
   */

  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import {
    AppCard,
    AppSectionHeader,
  } from '#lib/shared/ui/index.js';
  import { SpeakerHigh } from 'phosphor-svelte';
  import SoundConfigControls from './SoundConfigControls.svelte';
  import { useTypingSoundController } from '../controllers/typing-sound.controller.svelte.js';
  import type { TimeWarningSeconds } from '../types/sound-types.js';

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const soundController = useTypingSoundController();

  function setVolume(vol: number) {
    settingsStore.soundVolume = vol;
    soundController.previewClickPack(settingsStore.soundClickPack, vol);
  }

  function selectClickPack(packId: string) {
    settingsStore.soundClickPack = packId;
    soundController.previewClickPack(packId, settingsStore.soundVolume);
  }

  function selectErrorPack(packId: string) {
    settingsStore.soundErrorPack = packId;
    soundController.previewErrorPack(packId, settingsStore.soundVolume);
  }

  function selectWarningSeconds(sec: TimeWarningSeconds) {
    settingsStore.soundWarningSeconds = sec;
    soundController.previewWarning();
  }
</script>

<div class="flex flex-col gap-3">
  <AppSectionHeader title={t('settings.sound.title')} icon={SpeakerHigh} />

  <AppCard padding="p-4 sm:p-5">
    <SoundConfigControls
      volume={settingsStore.soundVolume}
      clickPack={settingsStore.soundClickPack}
      errorPack={settingsStore.soundErrorPack}
      warningSeconds={settingsStore.soundWarningSeconds}
      showTimeWarning={true}
      onvolumechange={setVolume}
      onclickpackchange={selectClickPack}
      onerrorpackchange={selectErrorPack}
      onwarningsecondschange={selectWarningSeconds}
    />
  </AppCard>
</div>

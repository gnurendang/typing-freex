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
   * Learning Mode Data & Reset Settings Section
   * Separated from audio configuration to follow UNIX Rule of Separation.
   */

  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import {
    AppButton,
    AppCard,
    AppSectionHeader,
  } from '#lib/shared/ui/index.js';
  import { ArrowsClockwise, Database, Trash } from 'phosphor-svelte';

  interface Props {
    isItemVisible?: (itemId: string) => boolean;
    onresetpreferences: () => void;
    onrequestresetprogress: () => void;
  }

  let {
    isItemVisible = () => true,
    onresetpreferences,
    onrequestresetprogress,
  }: Props = $props();

  const { t } = useI18n();
</script>

<section class="flex flex-col gap-3">
  <AppSectionHeader title={t('learning.settings.sections.data')} icon={Database} />
  <AppCard padding="p-4 sm:p-5">
    <div class="divide-y divide-tt-separator/30">
      {#if isItemVisible('learning_reset_preferences')}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">{t('learning.settings.resetPreferences')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.resetPreferencesDesc')}</div>
        </div>
        <AppButton
          variant="tonal"
          inline={true}
          class="min-h-[44px] shrink-0 whitespace-nowrap"
          onclick={onresetpreferences}
        >
          <ArrowsClockwise class="w-4 h-4" aria-hidden="true" />
          <span>{t('learning.settings.resetPreferencesButton')}</span>
        </AppButton>
      </div>
      {/if}

      {#if isItemVisible('learning_reset_progress')}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-status-red">{t('learning.settings.resetProgress')}</div>
          <div class="text-xs text-tt-text-secondary mt-0.5">{t('learning.settings.resetProgressDesc')}</div>
        </div>
        <AppButton
          variant="outline"
          inline={true}
          class="min-h-[44px] shrink-0 whitespace-nowrap border-status-red/50 text-status-red hover:bg-status-red/10"
          onclick={onrequestresetprogress}
        >
          <Trash class="w-4 h-4" aria-hidden="true" />
          <span>{t('learning.settings.resetProgressButton')}</span>
        </AppButton>
      </div>
      {/if}
    </div>
  </AppCard>
</section>


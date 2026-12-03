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
    AppSelect,
    AppToggle,
    type SelectOption,
  } from '#lib/shared/ui/index.js';
  import { BookOpen } from 'phosphor-svelte';
  import { useLearningStore } from '../../stores/learning.store.svelte.js';

  interface Props {
    languageOptions: SelectOption[];
    isItemVisible?: (itemId: string) => boolean;
    onstatus: (msg: string) => void;
  }

  let { languageOptions, isItemVisible = () => true, onstatus }: Props = $props();

  const { t } = useI18n();
  const learningStore = useLearningStore();
</script>

<section class="flex flex-col gap-3">
  <AppSectionHeader title={t('learning.settings.sections.languageMode')} icon={BookOpen} />
  <AppCard padding="p-4 sm:p-5">
    <div class="divide-y divide-tt-separator/30">
      {#if isItemVisible('curriculum_language')}
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">
            {t('learning.settings.curriculumLanguage')}
          </div>
          <div class="text-xs text-tt-text-secondary mt-0.5">
            {t('learning.settings.curriculumLanguageDesc')}
          </div>
        </div>
        <div class="w-full sm:w-56 shrink-0">
          <AppSelect
            value={learningStore.curriculumLanguage}
            options={languageOptions}
            block={true}
            ariaLabel={t('learning.settings.curriculumLanguage')}
            onchange={(val) => {
              void learningStore.setCurriculumLanguage(String(val));
              onstatus(t('learning.settings.statusSaved'));
            }}
          />
        </div>
      </div>
      {/if}

      {#if isItemVisible('free_explore_mode')}
      <div class="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
        <div class="min-w-0 flex-1">
          <div class="font-semibold text-sm text-tt-text">
            {t('learning.settings.freeExploreMode')}
          </div>
          <div class="text-xs text-tt-text-secondary mt-0.5">
            {t('learning.settings.freeExploreModeDesc')}
          </div>
        </div>
        <AppToggle
          checked={learningStore.freeExploreEnabled}
          aria-label={t('learning.settings.freeExploreMode')}
          onchange={(e) => {
            learningStore.setFreeExploreEnabled((e.currentTarget as HTMLInputElement).checked);
            onstatus(t('learning.settings.statusSaved'));
          }}
        />
      </div>
      {/if}
    </div>
  </AppCard>
</section>


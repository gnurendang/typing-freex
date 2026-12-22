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
  import { AppButton } from '#lib/shared/ui/index.js';
  import { ArrowRight, Keyboard } from 'phosphor-svelte';

  interface Props {
    loadError: boolean;
    onstart: () => void;
  }

  let { loadError, onstart }: Props = $props();
  const { t } = useI18n();
</script>

<section
  class="max-w-lg mx-auto py-12 text-center flex flex-col items-center gap-4"
  data-result-empty="true"
>
  <Keyboard class="w-8 h-8 text-tt-result-speed-fg shrink-0" aria-hidden="true" />
  <div class="space-y-1.5">
    <h1 class="text-2xl font-bold tracking-tight text-tt-text">
      {loadError ? t('result.resultNotFound') : t('result.emptyTitle')}
    </h1>
    <p class="text-sm text-tt-text-secondary leading-relaxed">
      {t('result.emptyDesc')}
    </p>
  </div>
  <AppButton
    inline
    variant="primary"
    class="min-h-[44px] px-6 rounded-xl font-semibold gap-2"
    onclick={onstart}
  >
    <span>{t('result.startTyping')}</span>
    <ArrowRight class="w-4 h-4 shrink-0" aria-hidden="true" />
  </AppButton>
</section>

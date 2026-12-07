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
   * Shared Trophy Sub-Route Page Header (Stage 4 UNIX Pipeline)
   * Unifies Achievements, Advancements, and Trophy Gallery mastheads with >= 44px back control
   * and connected `<AppSegmented>` sub-route navigation.
   */
  import { goto } from '$app/navigation';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppSegmented, AppSegmentedButton } from '#lib/shared/ui/index.js';
  import { ArrowLeft } from 'phosphor-svelte';
  import type { TrophySubRoute } from '../types/profile-ui.types';

  interface Props {
    activeRoute: TrophySubRoute;
    title: string;
    description: string;
  }

  let { activeRoute, title, description }: Props = $props();

  const { t } = useI18n();
</script>

<header class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-tt-separator/45 pb-5">
  <div class="flex items-start sm:items-center gap-3.5 min-w-0">
    <button
      type="button"
      onclick={() => goto('/profiles')}
      class="min-h-[44px] min-w-[44px] shrink-0 flex items-center justify-center rounded-xl bg-tt-surface-2 hover:bg-tt-surface-3 border border-tt-separator/45 text-tt-text-secondary hover:text-tt-text motion-safe:transition-[background-color,color] duration-150 cursor-pointer"
      title={t('achievements.backToProfile')}
      aria-label={t('achievements.backToProfile')}
    >
      <ArrowLeft class="w-4 h-4" aria-hidden="true" />
    </button>

    <div class="min-w-0">
      <h1 class="text-xl sm:text-2xl font-bold tracking-tight text-tt-text leading-tight">
        {title}
      </h1>
      <p class="text-[0.8125rem] sm:text-sm text-tt-text-secondary mt-0.5 leading-snug">
        {description}
      </p>
    </div>
  </div>

  <AppSegmented
    wrap={true}
    rounded={false}
    class="w-full sm:w-auto self-start lg:self-center shrink-0"
  >
    <AppSegmentedButton
      active={activeRoute === 'achievements'}
      class="flex-1 sm:flex-initial rounded-lg min-h-[40px] px-3.5 text-[0.8125rem]"
      onclick={() => goto('/profiles/achievements')}
    >
      {t('achievements.navAchievements')}
    </AppSegmentedButton>
    <AppSegmentedButton
      active={activeRoute === 'advancements'}
      class="flex-1 sm:flex-initial rounded-lg min-h-[40px] px-3.5 text-[0.8125rem]"
      onclick={() => goto('/profiles/advancements')}
    >
      {t('achievements.navAdvancements')}
    </AppSegmentedButton>
    <AppSegmentedButton
      active={activeRoute === 'gallery'}
      class="flex-1 sm:flex-initial rounded-lg min-h-[40px] px-3.5 text-[0.8125rem]"
      onclick={() => goto('/profiles/gallery')}
    >
      {t('achievements.navGallery')}
    </AppSegmentedButton>
  </AppSegmented>
</header>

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
   * Pure `$props()` Hero Lead (`DonateHeroHeader.svelte`).
   * Bottles-inspired composition: prominent rose heart paired with bold independent
   * heading and concise offline/AGPL-3.0 subtitle without decorative cards or badges.
   */
  import { Heart } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { DonateHeroModel } from '../types/donate-ui.types.js';

  interface Props {
    hero: DonateHeroModel;
  }

  let { hero }: Props = $props();

  const { t } = useI18n();
</script>

<header class="flex items-start gap-4 px-1">
  <Heart
    class="w-12 h-12 sm:w-14 sm:h-14 text-[var(--tt-donate-heart)] shrink-0 mt-0.5"
    weight="fill"
    aria-hidden="true"
  />
  <div class="min-w-0 flex-1">
    <h4 class="text-xl sm:text-[1.375rem] font-bold text-tt-text leading-tight tracking-tight">
      {t(hero.titleKey)}
    </h4>
    <p class="text-[0.8125rem] sm:text-sm text-[var(--tt-donate-text-muted)] leading-relaxed max-w-[54ch] mt-1.5">
      {t(hero.subtitleKey)}
    </p>
  </div>
</header>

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
   * Profile Identity Card (Stage 4 UNIX Pipeline)
   * Pure presentation component displaying active profile identity and flat `<dl>` metadata.
   * Zero store imports, zero nested card cages, zero ALL CAPS kickers.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppCard } from '#lib/shared/ui/index.js';
  import { formatShortCalendarDate } from '#lib/shared/utils/date-format.js';
  import { PencilSimple, User } from 'phosphor-svelte';
  import type { ProfileIdentitySummary } from '../types/profile-ui.types';

  interface Props {
    identity: ProfileIdentitySummary;
    onrename: () => void;
  }

  let { identity, onrename }: Props = $props();

  const { t } = useI18n();

  const createdDate = $derived(formatShortCalendarDate(identity.createdAtIso) || '-');
  const lastActiveDate = $derived(formatShortCalendarDate(identity.lastActiveAtIso) || '-');
</script>

<section aria-labelledby="active-profile-heading" class="[contain:layout_style]">
  <AppCard padding="p-5 sm:p-6">
    <div class="flex flex-col gap-5">
      <!-- Identity Row -->
      <div class="flex items-center justify-between gap-4">
        <div class="flex items-center gap-4 min-w-0 flex-1">
          <div
            class="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 bg-tt-surface-2 text-tt-text font-bold text-xl select-none"
            aria-hidden="true"
          >
            {#if identity.initial}
              <span>{identity.initial}</span>
            {:else}
              <User class="w-6 h-6 text-tt-text" />
            {/if}
          </div>

          <div class="min-w-0 flex-1">
            <h2
              id="active-profile-heading"
              class="font-bold text-xl sm:text-2xl text-tt-text tracking-tight leading-tight break-words"
            >
              {identity.name}
            </h2>
            <p class="text-[0.8125rem] text-tt-text-secondary mt-0.5 break-words">
              @{identity.slug}
            </p>
          </div>
        </div>

        <div class="shrink-0">
          <AppButton
            tonal
            inline
            class="min-h-[44px] px-4 rounded-xl text-[0.8125rem] font-semibold"
            onclick={onrename}
          >
            <PencilSimple class="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('profiles.rename')}</span>
          </AppButton>
        </div>
      </div>

      <!-- Flat Hairline Specification Row (Zero Nested Boxes) -->
      <dl
        class="pt-4 border-t border-tt-separator/35 divide-y divide-tt-separator/30 sm:divide-y-0 grid grid-cols-1 sm:grid-cols-2 sm:gap-6 m-0"
      >
        <div class="py-2.5 sm:py-0 flex items-baseline justify-between sm:flex-col sm:gap-1">
          <dt class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('mainMenu.memberSince')}
          </dt>
          <dd class="text-sm font-semibold tabular-nums text-tt-text m-0">
            {createdDate}
          </dd>
        </div>

        <div class="py-2.5 sm:py-0 flex items-baseline justify-between sm:flex-col sm:gap-1">
          <dt class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {t('mainMenu.lastActive')}
          </dt>
          <dd class="text-sm font-semibold tabular-nums text-tt-text m-0">
            {lastActiveDate}
          </dd>
        </div>
      </dl>
    </div>
  </AppCard>
</section>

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
  import { AppBrandMark } from '#lib/shared/ui/index.js';
  import { Star } from 'phosphor-svelte';
  import type { CertificateDocumentViewModel } from '../../types/learning-ui.types.js';

  interface Props {
    vm: CertificateDocumentViewModel;
  }

  let { vm }: Props = $props();

  const { t } = useI18n();
</script>

<header class="w-full flex flex-wrap items-center justify-between gap-2">
  <div class="inline-flex items-center gap-2 min-w-0">
    <AppBrandMark variant="emblem" class="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
    <span class="tf-cert-academy">
      {t('learning.certificates.academyHeading')}
    </span>
  </div>

  <div class="inline-flex items-center gap-2 shrink-0">
    <span class="tf-cert-tier-crest">
      {t('learning.certificates.tierRankBadge', {
        rank: vm.romanRank,
        tier: t(vm.titleKey),
      })}
    </span>
    <span
      class="inline-flex items-center gap-0.5"
      role="img"
      aria-label={t('learning.certificates.tierStarsAria', {
        stars: vm.filledStars,
      })}
    >
      {#each [1, 2, 3] as starIdx (starIdx)}
        <Star
          class={[
            'w-3.5 h-3.5',
            starIdx <= vm.filledStars ? 'tf-cert-star' : 'tf-cert-star-empty',
          ].join(' ')}
          weight={starIdx <= vm.filledStars ? 'fill' : 'regular'}
          aria-hidden="true"
        />
      {/each}
    </span>
  </div>
</header>

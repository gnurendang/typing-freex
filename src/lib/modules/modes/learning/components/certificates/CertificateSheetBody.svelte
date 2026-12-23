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
  import type { CertificateDocumentViewModel } from '../../types/learning-ui.types.js';

  interface Props {
    vm: CertificateDocumentViewModel;
    chapterTitle: string;
    profileName: string;
    languageLabel: string;
  }

  let { vm, chapterTitle, profileName, languageLabel }: Props = $props();

  const { t } = useI18n();

  const chapterOrderLabel = $derived(
    vm.chapterOrder !== null
      ? t('learning.sidebar.chapterPrefix', { order: vm.chapterOrder })
      : null,
  );
</script>

<div class="w-full flex flex-col items-center gap-2 sm:gap-2.5 px-1 sm:px-3">
  <div class="flex flex-col items-center gap-1.5">
    <h2 class="tf-cert-title">
      {t('learning.certificates.documentTitle')}
    </h2>
    <div class="w-20 h-px tf-cert-rule-line" aria-hidden="true"></div>
  </div>

  <div class="flex flex-col items-center gap-1 mt-0.5 max-w-full">
    <span class="tf-cert-lead">
      {t('learning.certificates.certifiesThat')}
    </span>
    <p
      class="tf-cert-recipient max-w-full break-words [overflow-wrap:anywhere] px-3"
      data-recipient-scale={vm.recipientScale}
    >
      {profileName}
    </p>
    <div class="w-44 sm:w-64 h-px tf-cert-rule-line mt-0.5" aria-hidden="true"></div>
  </div>

  <div class="flex flex-col items-center gap-1 mt-0.5 max-w-[90%]">
    <p class="tf-cert-citation">
      {t('learning.certificates.completedLead')}
    </p>
    <div class="tf-cert-chapter-line flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5">
      {#if chapterOrderLabel}
        <span class="tf-cert-accent">{chapterOrderLabel}:</span>
      {/if}
      <span>{chapterTitle}</span>
    </div>
    <p class="tf-cert-meta-line">
      {languageLabel}
    </p>
    {#if vm.isHistorical && vm.supersededRank && vm.supersededTitleKey}
      <p class="text-[0.8125rem] font-medium tf-cert-ink-muted mt-0.5">
        {t('learning.certificates.supersededNotice', {
          rank: vm.supersededRank,
          tier: t(vm.supersededTitleKey),
        })}
      </p>
    {/if}
  </div>
</div>

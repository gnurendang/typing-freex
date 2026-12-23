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
  import './CertificateDocument.css';
  import './certificates/certificate-print.css';
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningCertificateDto } from '@/core/ipc/contracts';
  import type {
    ChapterCertificateEvaluation,
    CertificateTier,
    LearningChapterDef,
  } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { resolveSpeedUnitLabelKey } from '../logic/learning-speed-format.js';
  import { buildCertificateDocumentViewModel } from '../logic/certificate-presenter.js';
  import CertificateSheetHeader from './certificates/CertificateSheetHeader.svelte';
  import CertificateSheetBody from './certificates/CertificateSheetBody.svelte';
  import CertificateLedgerBar from './certificates/CertificateLedgerBar.svelte';
  import CertificateSheetFooter from './certificates/CertificateSheetFooter.svelte';

  interface Props {
    certificate: LearningCertificateDto;
    chapter: LearningChapterDef | null;
    chapterTitle: string;
    profileName: string;
    languageLabel: string;
    speedUnit?: SpeedUnit;
    chapterEval?: ChapterCertificateEvaluation | null;
    isHistorical?: boolean;
    supersededByTier?: CertificateTier | null;
  }

  let {
    certificate,
    chapter,
    chapterTitle,
    profileName,
    languageLabel,
    speedUnit = 'wpm',
    chapterEval = null,
    isHistorical = false,
    supersededByTier = null,
  }: Props = $props();

  const i18n = useI18n();
  const { t } = i18n;

  const vm = $derived(
    buildCertificateDocumentViewModel({
      certificate,
      chapter,
      profileName,
      speedUnit,
      chapterEval,
      isHistorical,
      supersededByTier,
      locale: i18n.locale,
    }),
  );

  const speedUnitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));
</script>

<article
  class="tf-cert-sheet"
  data-cert-tier={vm.tier}
  data-cert-kind={vm.documentKind}
  aria-label={t('learning.certificates.documentAria', {
    tier: t(vm.titleKey),
    chapter: chapterTitle,
  })}
>
  <div class="tf-cert-mat">
    <CertificateSheetHeader {vm} />
    <CertificateSheetBody {vm} {chapterTitle} {profileName} {languageLabel} />
    <CertificateLedgerBar {vm} {speedUnitLabel} />
    <CertificateSheetFooter {vm} />
  </div>
</article>

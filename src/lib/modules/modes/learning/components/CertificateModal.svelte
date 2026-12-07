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
  import type { SpeedUnit } from '@/core/typing-engine';
  import type { LearningCertificateDto } from '@/core/ipc/contracts';
  import type { ChapterCertificateEvaluation, LearningChapterDef } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppDialog } from '#lib/shared/ui/index.js';
  import { ArrowUp, CheckCircle, Printer } from 'phosphor-svelte';
  import { resolveCertificateUpgradeGuidance } from '../logic/certificate-presenter.js';
  import CertificateDocument from './CertificateDocument.svelte';

  interface Props {
    certificate: LearningCertificateDto | null;
    chapters: readonly LearningChapterDef[];
    profileName: string;
    resolveLanguageLabel?: (langCode: string) => string;
    resolveChapterEvaluation?: (
      chapter: LearningChapterDef,
      language: string,
    ) => ChapterCertificateEvaluation;
    speedUnit?: SpeedUnit;
    onclose: () => void;
  }

  let {
    certificate,
    chapters,
    profileName,
    resolveLanguageLabel = (lang: string) => lang,
    resolveChapterEvaluation,
    speedUnit = 'wpm',
    onclose,
  }: Props = $props();

  const { t } = useI18n();

  const matchedChapter = $derived.by(() => {
    if (!certificate) return null;
    return chapters.find((c) => c.id === certificate.chapter_id) ?? null;
  });

  const chapterTitle = $derived.by(() => {
    if (!certificate) return '';
    return matchedChapter ? t(matchedChapter.titleKey) : certificate.chapter_id;
  });

  const languageLabel = $derived.by(() => {
    if (!certificate) return '';
    return resolveLanguageLabel(certificate.language);
  });

  const chapterEval = $derived.by(() => {
    if (!certificate || !matchedChapter || !resolveChapterEvaluation) return null;
    return resolveChapterEvaluation(matchedChapter, certificate.language);
  });

  const upgradeGuidance = $derived(
    certificate ? resolveCertificateUpgradeGuidance(certificate.tier, chapterEval) : null,
  );

  function handlePrint() {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    }
  }
</script>

<AppDialog
  isOpen={Boolean(certificate)}
  maxWidth="w-[95vw] max-w-[960px]"
  title={t('learning.certificates.modalTitle')}
  showCloseButton={true}
  {onclose}
>
  {#if certificate}
    <div class="flex flex-col gap-3.5">
      <CertificateDocument
        {certificate}
        chapter={matchedChapter}
        {chapterTitle}
        {profileName}
        {languageLabel}
        {speedUnit}
        {chapterEval}
      />

      <!-- Flat Left-Accented Tier Progression Guide (Zero Nested Card Cages) -->
      {#if upgradeGuidance?.kind === 'max_tier'}
        <div class="border-l-[3px] border-l-tt-success pl-3.5 py-1 flex items-center gap-2 text-[0.8125rem] text-tt-text">
          <CheckCircle class="w-4 h-4 text-tt-success shrink-0" weight="fill" aria-hidden="true" />
          <span class="font-medium">{t('learning.certificates.maxTierAchieved')}</span>
        </div>
      {:else if upgradeGuidance?.kind === 'upgrade_gold' || upgradeGuidance?.kind === 'upgrade_distinction'}
        <div class="border-l-[3px] border-l-tt-primary pl-3.5 py-1 flex flex-wrap items-center gap-2 text-[0.8125rem] text-tt-text-secondary">
          <ArrowUp class="w-4 h-4 text-tt-primary shrink-0" weight="bold" aria-hidden="true" />
          <span>
            {upgradeGuidance.kind === 'upgrade_gold'
              ? t('learning.certificates.upgradeHintGold', {
                  stars: upgradeGuidance.starsNeeded,
                })
              : t('learning.certificates.upgradeHintDistinction', {
                  stars: upgradeGuidance.starsNeeded,
                })}
          </span>
        </div>
      {/if}
    </div>
  {/if}

  {#snippet buttonsSlot()}
    <div class="flex items-center justify-end gap-2.5 w-full">
      <AppButton
        variant="tonal"
        inline={true}
        class="min-h-[44px]"
        onclick={handlePrint}
      >
        <Printer class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t('learning.certificates.printButton')}</span>
      </AppButton>
      <AppButton
        variant="primary"
        inline={true}
        class="min-h-[44px]"
        onclick={onclose}
      >
        {t('common.close')}
      </AppButton>
    </div>
  {/snippet}
</AppDialog>

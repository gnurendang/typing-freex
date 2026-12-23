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
  import "./CertificateDocument.css";
  import type { SpeedUnit } from "@/core/typing-engine";
  import type { LearningCertificateDto } from "@/core/ipc/contracts";
  import type {
    ChapterCertificateEvaluation,
    LearningChapterDef,
  } from "@/core/learning";
  import { createProgressiveBatch } from "#lib/shared/actions/progressive-batch.svelte.js";
  import { useI18n } from "#lib/shared/stores/i18n.svelte.js";
  import { AppButton, AppCard } from "#lib/shared/ui/index.js";
  import { Certificate } from "phosphor-svelte";
  import { resolveSpeedUnitLabelKey } from "../logic/learning-speed-format.js";
  import {
    buildCertificateChapterGroups,
    buildCertificateGalleryStats,
    buildCertificateLegendViewModels,
  } from "../logic/certificate-presenter.js";
  import CertificateTierLegend from "./certificates/CertificateTierLegend.svelte";
  import CertificateChapterGroup from "./certificates/CertificateChapterGroup.svelte";

  interface Props {
    certificates: readonly LearningCertificateDto[];
    chapters: readonly LearningChapterDef[];
    resolveLanguageLabel: (langCode: string) => string;
    resolveChapterEvaluation?: (
      chapter: LearningChapterDef,
      language: string,
    ) => ChapterCertificateEvaluation;
    speedUnit?: SpeedUnit;
    ongotocurriculum: () => void;
    oninspectcertificate: (cert: LearningCertificateDto) => void;
  }

  let {
    certificates,
    chapters,
    resolveLanguageLabel,
    resolveChapterEvaluation,
    speedUnit = "wpm",
    ongotocurriculum,
    oninspectcertificate,
  }: Props = $props();

  const i18n = useI18n();
  const { t } = i18n;

  const galleryStats = $derived(buildCertificateGalleryStats(certificates));
  const legendItems = $derived(buildCertificateLegendViewModels(certificates));
  const chapterGroups = $derived(
    buildCertificateChapterGroups({
      certificates,
      chapters,
      speedUnit,
      locale: i18n.locale,
      resolveChapterEvaluation,
    }),
  );
  const batch = createProgressiveBatch(() => chapterGroups.length, 16, 16);
  const visibleGroups = $derived(chapterGroups.slice(0, batch.visibleCount));
  const speedUnitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));

  function resolveChapterTitle(
    chapter: LearningChapterDef | null,
    fallbackId: string,
  ): string {
    return chapter ? t(chapter.titleKey) : fallbackId;
  }
</script>

<div
  class="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5 [contain:layout_style]"
>
  <CertificateTierLegend
    items={legendItems}
    totalEarned={galleryStats.totalCount}
    certifiedChapters={galleryStats.certifiedChapterCount}
  />

  <!-- Grouped Chapter Certificates (Active Highest Tier + Progress History) -->
  {#if chapterGroups.length === 0}
    <AppCard padding="p-8" class="text-center">
      <div class="flex flex-col items-center gap-3">
        <Certificate
          class="w-10 h-10 text-tt-text-secondary"
          aria-hidden="true"
        />
        <h2 class="text-lg font-bold text-tt-text">
          {t("learning.certificates.emptyTitle")}
        </h2>
        <p class="text-sm text-tt-text-secondary max-w-md leading-relaxed">
          {t("learning.certificates.emptyDescription")}
        </p>
        <AppButton
          variant="primary"
          inline={true}
          class="min-h-[44px] mt-1"
          onclick={ongotocurriculum}
        >
          {t("learning.certificates.goToCurriculum")}
        </AppButton>
      </div>
    </AppCard>
  {:else}
    <div
      class="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start [contain:layout_style]"
      role="list"
      aria-label={t("learning.tabs.certificates")}
    >
      {#each visibleGroups as group (group.groupKey)}
        <CertificateChapterGroup
          {group}
          chapterTitle={resolveChapterTitle(group.chapter, group.chapterId)}
          languageLabel={resolveLanguageLabel(group.language)}
          {speedUnitLabel}
          {oninspectcertificate}
        />
      {/each}
    </div>
  {/if}
</div>

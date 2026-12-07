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
    buildCertificateLegendViewModels,
    buildCertificateMiniCardViewModel,
    sortCertificatesByChapterOrder,
  } from "../logic/certificate-presenter.js";
  import CertificateTierLegend from "./certificates/CertificateTierLegend.svelte";
  import CertificateMiniCard from "./certificates/CertificateMiniCard.svelte";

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

  const { t } = useI18n();

  const legendItems = $derived(buildCertificateLegendViewModels(certificates));
  const sortedCertificates = $derived(
    sortCertificatesByChapterOrder(certificates, chapters),
  );
  const batch = createProgressiveBatch(() => sortedCertificates.length, 24, 24);
  const visibleCertificates = $derived(
    sortedCertificates.slice(0, batch.visibleCount),
  );
  const speedUnitLabel = $derived(t(resolveSpeedUnitLabelKey(speedUnit)));

  const chapterById = $derived.by(() => {
    const map: Record<string, LearningChapterDef> = {};
    for (const ch of chapters) {
      map[ch.id] = ch;
    }
    return map;
  });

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
    totalEarned={certificates.length}
  />

  <!-- 16:9 Miniature Diploma Gallery Grid or Empty State -->
  {#if sortedCertificates.length === 0}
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
      class="grid grid-cols-1 lg:grid-cols-2 gap-5 [contain:layout_style]"
      role="list"
      aria-label={t("learning.tabs.certificates")}
    >
      {#each visibleCertificates as cert (cert.certificate_id)}
        {@const chapter = chapterById[cert.chapter_id] ?? null}
        {@const evalData =
          chapter && resolveChapterEvaluation
            ? resolveChapterEvaluation(chapter, cert.language)
            : null}
        {@const vm = buildCertificateMiniCardViewModel({
          cert,
          chapter,
          evalData,
          speedUnit,
        })}

        <CertificateMiniCard
          {vm}
          chapterTitle={resolveChapterTitle(chapter, cert.chapter_id)}
          languageLabel={resolveLanguageLabel(cert.language)}
          {speedUnitLabel}
          oninspect={() => oninspectcertificate(cert)}
        />
      {/each}
    </div>
  {/if}
</div>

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
   * Thin Support / Donate Dialog Orchestrator (`DonateDialog.svelte`).
   * - Lazily imported on demand from `WindowChromeFrame.svelte` (0 KB Initial JS impact)
   * - Unified Layer Economy with 1px hairline dividers (no nested card cages)
   * - Zero decorative badges, zero sub-13px fonts, zero blur filters or unscoped transitions
   */
  import { onDestroy } from "svelte";
  import { Heart } from "phosphor-svelte";
  import { DONATE_QR_ASSET_PATH, DONATE_TRAKTEER_HANDLE } from "$core/donate";
  import { playMenuCancel } from "#lib/shared/audio/menu-sfx.js";
  import { useI18n } from "#lib/shared/stores/i18n.svelte.js";
  import { AppBrandMark, AppDialog } from "#lib/shared/ui/index.js";
  import { createDonateController } from "../controllers/donate.controller.svelte.js";
  import { buildDonateDialogViewModel } from "../logic/donate-presenter.js";
  import DonateGuideSteps from "./DonateGuideSteps.svelte";
  import DonateSupportSection from "./DonateSupportSection.svelte";

  interface Props {
    opened: boolean;
    onclose: () => void;
  }

  let { opened, onclose }: Props = $props();

  const { t } = useI18n();
  const controller = createDonateController();

  const viewModel = $derived(
    buildDonateDialogViewModel({
      launchState: controller.launchState,
      copied: controller.copied,
      qrZoomed: controller.qrZoomed,
    }),
  );

  $effect(() => {
    if (!opened) {
      controller.resetTransientState();
    }
  });

  onDestroy(() => {
    controller.dispose();
  });

  function handleClose() {
    playMenuCancel();
    onclose();
  }
</script>

<AppDialog
  {opened}
  title={t("donate.modalTitle")}
  onclose={handleClose}
  showCloseButton={true}
  size="lg"
  maxWidth="max-w-[580px]"
  panelClass="[contain:layout_style]"
>
  <div class="flex flex-col gap-4 divide-y divide-tt-separator/45">
    <!-- Hero Lead -->
    <div class="flex items-start gap-3.5">
      <Heart
        class="w-9 h-9 text-[var(--tt-donate-heart)] shrink-0 mt-0.5"
        weight="fill"
        aria-hidden="true"
      />
      <div class="min-w-0 flex-1">
        <h4
          class="text-lg sm:text-xl font-bold text-tt-text leading-snug tracking-tight"
        >
          {t("donate.heroTitle")}
        </h4>
        <p
          class="text-[0.8125rem] sm:text-sm text-tt-text-secondary leading-relaxed mt-1"
        >
          {t("donate.heroSubtitle")}
        </p>
      </div>
    </div>

    <!-- Primary Support QR & Actions -->
    <DonateSupportSection
      {viewModel}
      qrAssetPath={DONATE_QR_ASSET_PATH}
      trakteerHandle={DONATE_TRAKTEER_HANDLE}
      copied={controller.copied}
      qrZoomed={controller.qrZoomed}
      onOpenTrakteer={() => void controller.openTrakteer()}
      onCopyLink={() => void controller.copyLink()}
      onToggleZoom={() => controller.toggleQrZoom()}
    />

    <!-- Ordered 3-Step Trakteer Guide -->
    <DonateGuideSteps steps={viewModel.steps} />

    <!-- Privacy Transparency Footer -->
    <div class="pt-3.5 flex flex-wrap items-center justify-between gap-2.5">
      <div class="flex items-center gap-2.5 min-w-0">
        <AppBrandMark class="w-5 h-5 shrink-0" variant="emblem" />
        <div class="min-w-0">
          <p class="text-[0.8125rem] font-semibold text-tt-text leading-snug">
            {t("donate.offlineTitle")}
          </p>
          <p class="text-[0.8125rem] text-tt-text-secondary leading-snug">
            {t("donate.offlineDesc")}
          </p>
        </div>
      </div>
      <span
        class="font-mono text-[0.8125rem] text-tt-text-secondary select-all shrink-0"
      >
        {DONATE_TRAKTEER_HANDLE}
      </span>
    </div>
  </div>
</AppDialog>

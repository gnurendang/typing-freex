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
   * Thin Support / Donate Dialog Orchestrator (Stage 5 of Donate UNIX Pipeline).
   * - Lazily imported on demand from `WindowChromeFrame.svelte` (0 KB Initial JS impact)
   * - Bottles-inspired spacious surface hierarchy with strict Layer Economy
   * - Zero decorative badges, zero sub-13px fonts, zero blur filters or unscoped transitions
   */
  import { onDestroy } from 'svelte';
  import { DONATE_QR_ASSET_PATH, DONATE_TRAKTEER_HANDLE } from '$core/donate';
  import { playMenuCancel } from '#lib/shared/audio/menu-sfx.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppDialog } from '#lib/shared/ui/index.js';
  import { createDonateController } from '../controllers/donate.controller.svelte.js';
  import { buildDonateDialogViewModel } from '../logic/donate-presenter.js';
  import DonateGuideSteps from './DonateGuideSteps.svelte';
  import DonateHeroHeader from './DonateHeroHeader.svelte';
  import DonateSupportSection from './DonateSupportSection.svelte';
  import DonateTrustFooter from './DonateTrustFooter.svelte';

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
      copyState: controller.copyState,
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
  title={t('donate.modalTitle')}
  onclose={handleClose}
  showCloseButton={true}
  size="lg"
  maxWidth="max-w-[560px]"
  panelClass="[contain:layout_style]"
>
  <div class="flex flex-col gap-4">
    <DonateHeroHeader hero={viewModel.hero} />

    <DonateSupportSection
      {viewModel}
      qrAssetPath={DONATE_QR_ASSET_PATH}
      trakteerHandle={DONATE_TRAKTEER_HANDLE}
      qrLoadFailed={controller.qrLoadFailed}
      onOpenTrakteer={() => void controller.openTrakteer()}
      onCopyLink={() => void controller.copyLink()}
      onToggleZoom={() => controller.toggleQrZoom()}
      onQrError={() => controller.markQrLoadFailed()}
    />

    <DonateGuideSteps steps={viewModel.steps} />

    <DonateTrustFooter footer={viewModel.trustFooter} />
  </div>
</AppDialog>

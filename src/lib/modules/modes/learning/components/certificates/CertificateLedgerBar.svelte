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
    speedUnitLabel: string;
  }

  let { vm, speedUnitLabel }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="tf-cert-ledger"
  data-ledger-cols={vm.ledgerColumnCount}
  role="group"
  aria-label={t('learning.certificates.modalTitle')}
>
  <div class="tf-cert-ledger-cell">
    <span class="tf-cert-ledger-value tabular-nums whitespace-nowrap">
      {vm.speedValue}
    </span>
    <span class="tf-cert-ledger-label">
      {speedUnitLabel}
    </span>
  </div>

  <div class="tf-cert-ledger-cell">
    <span class="tf-cert-ledger-value tabular-nums whitespace-nowrap">
      {vm.accuracyRounded}%
    </span>
    <span class="tf-cert-ledger-label">
      {t('learning.arena.accuracyLabel')}
    </span>
  </div>

  <div class="tf-cert-ledger-cell">
    <span class="tf-cert-ledger-value tabular-nums whitespace-nowrap">
      {vm.consistencyRounded !== null
        ? `${vm.consistencyRounded}%`
        : t('learning.certificates.notAvailable')}
    </span>
    <span class="tf-cert-ledger-label">
      {t('learning.result.consistencyLabel')}
    </span>
  </div>

  {#if vm.snapshotStars}
    <div class="tf-cert-ledger-cell">
      <span class="tf-cert-ledger-value tabular-nums whitespace-nowrap">
        {t('learning.certificates.starsFraction', {
          earned: vm.snapshotStars.earned,
          max: vm.snapshotStars.max,
        })}
      </span>
      <span class="tf-cert-ledger-label">
        {t('learning.certificates.masteryLabel')}
      </span>
    </div>
  {/if}
</div>

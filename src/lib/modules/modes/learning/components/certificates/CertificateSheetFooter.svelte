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
  import CertificateTierSeal from '../CertificateTierSeal.svelte';

  interface Props {
    vm: CertificateDocumentViewModel;
  }

  let { vm }: Props = $props();

  const { t } = useI18n();
</script>

<footer class="w-full grid grid-cols-1 sm:grid-cols-3 items-center sm:items-end gap-4 sm:gap-3">
  <div class="flex flex-col items-center sm:items-start gap-0.5 text-center sm:text-left">
    <span class="tf-cert-footer-label">
      {t('learning.certificates.issuedLabel')}
    </span>
    <span class="tf-cert-footer-value tabular-nums">
      {vm.issuedDateText}
    </span>
    <span class="tf-cert-footer-label">
      {t('learning.certificates.authorizedBy')}
    </span>
  </div>

  <div class="flex flex-col items-center justify-end order-first sm:order-none">
    <CertificateTierSeal
      tier={vm.tier}
      size="sheet"
      class="tf-cert-seal-sizing"
      ariaLabel={t(vm.sealSubtitleKey)}
    />
  </div>

  <div class="flex flex-col items-center sm:items-end gap-0.5 text-center sm:text-right">
    <span class="tf-cert-footer-label">
      {t('learning.certificates.verificationIdLabel')}
    </span>
    <span class="tf-cert-footer-value font-mono tabular-nums tracking-wider">
      {vm.serialCode}
    </span>
  </div>
</footer>

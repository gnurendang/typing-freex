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
   * Pure $props() About Dialog Legal & License Sub-View.
   * Flat Layer 2 panel with 1px dividers and >= 0.8125rem typography.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    licenseCopyright: string;
  }

  let { licenseCopyright }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="w-full min-w-0 max-w-full overflow-hidden rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] px-4 sm:px-5 py-1"
>
  <div class="py-3.5 flex flex-col gap-1.5 min-w-0">
    <h4 class="text-sm font-bold text-tt-text break-words [overflow-wrap:anywhere]">
      {t('settings.aboutLicenseType')}
    </h4>
    <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)] break-words [overflow-wrap:anywhere]">
      {licenseCopyright}
    </p>
    <p class="text-[0.8125rem] text-tt-text leading-relaxed max-w-[65ch] mt-1 break-words [overflow-wrap:anywhere]">
      {t('settings.aboutLicenseDesc')}
    </p>
  </div>

  <div class="py-3.5 flex flex-col gap-1 min-w-0">
    <h4 class="text-[0.8125rem] sm:text-sm font-semibold text-tt-text break-words [overflow-wrap:anywhere]">
      {t('aboutDialog.warrantyTitle')}
    </h4>
    <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-relaxed max-w-[65ch] break-words [overflow-wrap:anywhere]">
      {t('aboutDialog.warrantyBody')}
    </p>
  </div>
</div>

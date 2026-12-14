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
   * Pure `$props()` Offline & Privacy Transparency Banner (`DonateTrustFooter.svelte`).
   * Bottles-inspired bottom surface strip reinforcing strict offline guarantee and AGPL-3.0 license.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBrandMark } from '#lib/shared/ui/index.js';
  import type { DonateTrustFooterModel } from '../types/donate-ui.types.js';

  interface Props {
    footer: DonateTrustFooterModel;
  }

  let { footer }: Props = $props();

  const { t } = useI18n();
</script>

<div
  class="rounded-xl bg-[var(--tt-donate-panel-bg)] border border-[var(--tt-donate-panel-border)] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
>
  <div class="flex items-center gap-3 min-w-0">
    <AppBrandMark class="w-6 h-6 shrink-0" variant="emblem" />
    <div class="min-w-0">
      <p class="text-[0.8125rem] font-semibold text-tt-text leading-snug">
        {t(footer.titleKey)}
      </p>
      <p class="text-[0.8125rem] text-[var(--tt-donate-text-muted)] leading-snug">
        {t(footer.descriptionKey)}
      </p>
    </div>
  </div>
  <span class="font-mono tabular-nums text-[0.8125rem] text-[var(--tt-donate-text-muted)] shrink-0">
    {footer.licenseLabel}
  </span>
</div>

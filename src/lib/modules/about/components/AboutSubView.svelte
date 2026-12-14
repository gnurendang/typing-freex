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
   * Pure $props() About Dialog Drilldown Sub-Views (What's New, Details, Legal, Credits).
   * Flat Layer 2 panels with 1px dividers, >= 0.8125rem typography, zero nested card cages.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import type { AboutDialogViewModel } from '../types/about-ui.types.js';

  interface Props {
    viewModel: AboutDialogViewModel;
  }

  let { viewModel }: Props = $props();

  const { t } = useI18n();
</script>

{#if viewModel.activeView === 'whats-new'}
  <div class="rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] px-4 sm:px-5 py-1">
    {#each viewModel.releaseNotes as release (release.version)}
      <article class="py-3.5 flex flex-col gap-1">
        <div class="flex items-baseline justify-between gap-3">
          <h4 class="text-sm font-bold text-tt-text tabular-nums">
            v{release.version}
          </h4>
          <span class="text-[0.8125rem] text-[var(--tt-about-text-muted)] tabular-nums">
            {release.date}
          </span>
        </div>
        <p class="text-[0.8125rem] sm:text-sm font-semibold text-tt-text leading-snug">
          {t(release.titleKey)}
        </p>
        <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-relaxed max-w-[65ch]">
          {t(release.summaryKey)}
        </p>
      </article>
    {/each}
  </div>
{:else if viewModel.activeView === 'details'}
  <div class="rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] px-4 sm:px-5 py-2">
    <dl class="divide-y divide-[var(--tt-about-panel-divider)]">
      {#each viewModel.detailRows as row (row.id)}
        <div class="py-3 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
          <dt class="text-[0.8125rem] font-medium text-[var(--tt-about-text-muted)] shrink-0">
            {t(row.labelKey)}
          </dt>
          <dd
            class={[
              'text-[0.8125rem] sm:text-sm font-semibold text-tt-text break-words sm:text-right',
              row.tabular ? 'tabular-nums' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {row.value}
          </dd>
        </div>
      {/each}
    </dl>
  </div>
{:else if viewModel.activeView === 'legal'}
  <div class="rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] px-4 sm:px-5 py-1">
    <div class="py-3.5 flex flex-col gap-1.5">
      <h4 class="text-sm font-bold text-tt-text">
        {t('settings.aboutLicenseType')}
      </h4>
      <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)]">
        {viewModel.licenseCopyright}
      </p>
      <p class="text-[0.8125rem] text-tt-text leading-relaxed max-w-[65ch] mt-1">
        {t('settings.aboutLicenseDesc')}
      </p>
    </div>

    <div class="py-3.5 flex flex-col gap-1">
      <h4 class="text-[0.8125rem] sm:text-sm font-semibold text-tt-text">
        {t('aboutDialog.warrantyTitle')}
      </h4>
      <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-relaxed max-w-[65ch]">
        {t('aboutDialog.warrantyBody')}
      </p>
    </div>
  </div>
{:else if viewModel.activeView === 'credits'}
  <div class="rounded-2xl bg-[var(--tt-about-panel-bg)] border border-[var(--tt-about-panel-border)] divide-y divide-[var(--tt-about-panel-divider)] px-4 sm:px-5 py-1">
    {#each viewModel.credits as credit (credit.id)}
      <div class="py-3 flex flex-col gap-0.5">
        <div class="flex items-baseline justify-between gap-3 flex-wrap">
          <span class="text-sm font-semibold text-tt-text">
            {credit.name}
          </span>
          <span class="text-[0.8125rem] font-medium text-[var(--tt-about-text-muted)]">
            {t(credit.roleKey)}
          </span>
        </div>
        <p class="text-[0.8125rem] text-[var(--tt-about-text-muted)] leading-snug">
          {credit.detail}
        </p>
      </div>
    {/each}
  </div>
{/if}

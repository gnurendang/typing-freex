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
   * About & License Information Section (Stage 3 of About UNIX Pipeline).
   * Pure presentation view consuming `resolveAboutPresentation()`.
   * Flat Layer 2 specification sheet: zero nested cards, zero decorative badges,
   * zero micro-text (< 13px), and 100% WCAG 2.2 AA semantic `--tt-*` tokens.
   */

  import { Info } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppBrandMark, AppCard, AppSectionHeader } from '#lib/shared/ui/index.js';
  import { resolveAboutPresentation } from '../logic/about-presenter.js';

  const { t } = useI18n();
  const about = $derived.by(() => resolveAboutPresentation(t));
</script>

<section class="flex flex-col gap-3 [contain:layout_style]" aria-label={about.sectionTitle}>
  <AppSectionHeader
    title={about.sectionTitle}
    icon={Info}
  />

  <AppCard padding="p-5 sm:p-6">
    <!-- Brand Masthead -->
    <div class="flex items-start gap-4 pb-5 border-b border-tt-separator/40">
      <AppBrandMark class="w-12 h-12 shrink-0" variant="emblem" />
      <div class="min-w-0 flex-1">
        <h3 class="text-base sm:text-lg font-bold tracking-tight text-tt-text">
          {about.brandName}
        </h3>
        <p class="text-sm text-tt-text-secondary leading-relaxed max-w-[65ch] mt-1">
          {about.description}
        </p>
      </div>
    </div>

    <!-- Flat Specification Sheet -->
    <dl class="divide-y divide-tt-separator/35">
      {#each about.rows as row (row.id)}
        <div class="py-4 last:pb-0 grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-1 sm:gap-6 items-baseline">
          <dt class="text-[0.8125rem] font-medium text-tt-text-secondary">
            {row.label}
          </dt>
          <dd class="min-w-0 flex flex-col gap-1">
            <span
              class={[
                'text-sm font-semibold text-tt-text',
                row.tabular ? 'tabular-nums' : '',
              ].filter(Boolean).join(' ')}
            >
              {row.value}
            </span>
            {#if row.detail}
              <p class="text-sm text-tt-text-secondary leading-relaxed max-w-[65ch]">
                {row.detail}
              </p>
            {/if}
          </dd>
        </div>
      {/each}
    </dl>
  </AppCard>
</section>

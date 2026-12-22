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
   * Shared Trophy Requirements Definition List (Stage 4 UNIX Pipeline)
   * Pure flat hairline-divided `<dl>` reused by `TrophyCard` and `TierLadderDialog`.
   * Renders a consistent Rules row (showing localized default when empty) so
   * sibling cards align cleanly across multi-column grids.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { Crown, Flame, ShieldCheck } from 'phosphor-svelte';
  import type { DifficultyBadgeItem } from '../logic/trophy-card-presenter';

  interface Props {
    difficultyItems: readonly DifficultyBadgeItem[];
    eligibleModesText: string;
    constraintsText: string;
    hasConstraints: boolean;
    alwaysShowRulesRow?: boolean;
    compact?: boolean;
  }

  let {
    difficultyItems,
    eligibleModesText,
    constraintsText,
    hasConstraints,
    alwaysShowRulesRow = false,
    compact = false,
  }: Props = $props();

  const { t } = useI18n();
  const rowPadClass = $derived(compact ? 'py-2' : 'py-2.5');
</script>

<dl class="border-t border-tt-separator/30 divide-y divide-tt-separator/25 pt-1 m-0">
  <!-- Difficulty Requirement Row -->
  <div class="{rowPadClass} flex items-center justify-between gap-2 flex-wrap">
    <dt class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {t('achievements.eligibleDifficulties')}
    </dt>
    <dd class="flex items-center gap-1.5 flex-wrap m-0">
      {#each difficultyItems as diff (diff.key)}
        <span
          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[0.8125rem] font-semibold leading-tight {diff.badgeClasses}"
        >
          {#if diff.key === 'normal'}
            <ShieldCheck class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {:else if diff.key === 'expert'}
            <Flame class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {:else}
            <Crown class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          {/if}
          {diff.label}
        </span>
      {/each}
    </dd>
  </div>

  <!-- Eligible Modes Row -->
  <div class="{rowPadClass} flex flex-col gap-1">
    <dt class="text-[0.8125rem] font-medium text-tt-text-secondary">
      {t('achievements.eligibleModes')}
    </dt>
    <dd class="text-[0.8125rem] font-medium text-tt-text leading-snug m-0">
      {eligibleModesText}
    </dd>
  </div>

  <!-- Rules / Constraints Row -->
  {#if hasConstraints || alwaysShowRulesRow}
    <div class="{rowPadClass} last:pb-0 flex flex-col gap-1">
      <dt class="text-[0.8125rem] font-medium text-tt-text-secondary">
        {t('achievements.requirementsLabel')}
      </dt>
      <dd
        class="text-[0.8125rem] font-medium tabular-nums leading-snug m-0 {hasConstraints
          ? 'text-tt-text'
          : 'text-tt-text-secondary'}"
      >
        {hasConstraints ? constraintsText : t('achievements.standardRules')}
      </dd>
    </div>
  {/if}
</dl>

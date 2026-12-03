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
   * Pure Reusable Speed Unit Selector Row (WPM / CPM).
   * Zero store or controller dependencies — shared by Classic and Learning Settings.
   */
  import type { SpeedUnit } from '@/core/typing-engine';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import AppSegmented from './AppSegmented.svelte';
  import AppSegmentedButton from './AppSegmentedButton.svelte';

  interface Props {
    value: SpeedUnit;
    title: string;
    description: string;
    onchange: (unit: SpeedUnit) => void;
    class?: string;
  }

  let {
    value,
    title,
    description,
    onchange,
    class: extraClass = '',
  }: Props = $props();

  const { t } = useI18n();
</script>

<div class={['flex flex-col sm:flex-row sm:items-center justify-between gap-3', extraClass].filter(Boolean).join(' ')}>
  <div class="min-w-0 flex-1">
    <div class="font-semibold text-sm text-tt-text">{title}</div>
    <div class="text-xs text-tt-text-secondary mt-0.5">{description}</div>
  </div>
  <AppSegmented rounded strong class="w-full sm:w-72 sm:shrink-0">
    <AppSegmentedButton
      active={value === 'wpm'}
      onclick={() => onchange('wpm')}
    >
      {t('unit.wpm')}
    </AppSegmentedButton>
    <AppSegmentedButton
      active={value === 'cpm'}
      onclick={() => onchange('cpm')}
    >
      {t('unit.cpm')}
    </AppSegmentedButton>
  </AppSegmented>
</div>


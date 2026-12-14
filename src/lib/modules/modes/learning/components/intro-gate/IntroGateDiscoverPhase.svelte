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
  import type { IntroGateDiscoverViewModel } from '../../types/learning-ui.types.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    vm: IntroGateDiscoverViewModel;
  }

  let { vm }: Props = $props();

  const { t } = useI18n();

  const fingerNameText = $derived(
    vm.promptLeadParams.finger ? String(vm.promptLeadParams.finger) : '',
  );
  const shiftNameText = $derived(
    vm.shiftLabelKey ? t(vm.shiftLabelKey) : '',
  );
</script>

<p class="tf-intro-lead text-tt-text-secondary max-w-xl">
  <span class="font-semibold text-tt-text">
    {t(vm.greetingKey)}
  </span>
  {t(vm.promptLeadKey, {
    ...vm.promptLeadParams,
    finger: fingerNameText,
  })}
</p>

<div class="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 py-0.5">
  {#if vm.requiresShift && shiftNameText}
    <span class="text-lg sm:text-xl font-bold text-tt-text">
      {t(vm.holdShiftPrefixKey)}
    </span>
    <span
      class="min-w-[4rem] h-11 sm:h-12 px-3 rounded-xl border-2 border-tt-separator bg-tt-surface-elevated font-mono text-base sm:text-lg font-bold text-tt-text inline-flex items-center justify-center"
    >
      ⇧ {shiftNameText}
    </span>
    <span class="text-lg sm:text-xl font-bold text-tt-text">+</span>
  {/if}

  <span class="tf-intro-title font-bold tracking-tight text-tt-text">
    {t(vm.typeKeyPrefixKey)}
  </span>

  <span
    class={[
      'tf-intro-keycap px-4 rounded-xl border-2 font-mono font-bold inline-flex items-center justify-center shadow-2xs',
      vm.isSpaceTarget
        ? 'min-w-[7.5rem] border-tt-primary bg-tt-primary text-white'
        : 'border-tt-separator bg-tt-surface-elevated text-tt-text',
    ].join(' ')}
  >
    {vm.keyLabel}
  </span>

  <span class="tf-intro-title font-bold tracking-tight text-tt-text">
    {t(vm.typeKeySuffixKey)}
  </span>
</div>

{#if vm.mistypedHintKey && vm.mistypedHintParams}
  <p class="text-[0.8125rem] sm:text-sm font-mono font-medium text-tt-incorrect">
    {t(vm.mistypedHintKey, vm.mistypedHintParams)}
  </p>
{/if}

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
  import type { IntroGateFoundConfirmViewModel } from '../../types/learning-ui.types.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { CheckCircle } from 'phosphor-svelte';
  import IntroGateConfirmAction from './IntroGateConfirmAction.svelte';

  interface Props {
    vm: IntroGateFoundConfirmViewModel;
    onconfirm: () => void;
  }

  let { vm, onconfirm }: Props = $props();

  const { t } = useI18n();
</script>

<div class="flex items-center justify-center gap-2.5">
  <CheckCircle
    class="w-6 h-6 text-tt-intro-success-fg shrink-0"
    weight="fill"
    aria-hidden="true"
  />
  <h2 class="text-lg sm:text-xl font-bold tracking-tight text-tt-text">
    <span>{t(vm.headingKey)}</span>
    <span class="mx-1.5 text-tt-text-secondary font-normal" aria-hidden="true">·</span>
    <span class="font-mono text-tt-intro-success-fg">{vm.keyLabel}</span>
  </h2>
</div>

<p class="text-sm text-tt-text-secondary max-w-lg leading-relaxed">
  {t(vm.rememberKey, vm.rememberParams)}
</p>

<IntroGateConfirmAction action={vm.confirmAction} {onconfirm} />

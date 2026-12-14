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
  import type { IntroGateBriefingViewModel } from '../../types/learning-ui.types.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { FlagCheckered } from 'phosphor-svelte';
  import IntroGateConfirmAction from './IntroGateConfirmAction.svelte';

  interface Props {
    vm: IntroGateBriefingViewModel;
    onconfirm: () => void;
  }

  let { vm, onconfirm }: Props = $props();

  const { t } = useI18n();
</script>

<div class="flex items-center justify-center gap-2">
  <FlagCheckered
    class="w-5 h-5 text-tt-primary shrink-0"
    weight="fill"
    aria-hidden="true"
  />
  <h2 class="text-lg sm:text-xl font-bold tracking-tight text-tt-text">
    {t(vm.headingKey)}
  </h2>
</div>

<p class="text-sm text-tt-text-secondary max-w-xl leading-relaxed">
  {t(vm.subtextKey, vm.subtextParams)}
</p>

<IntroGateConfirmAction action={vm.confirmAction} {onconfirm} />

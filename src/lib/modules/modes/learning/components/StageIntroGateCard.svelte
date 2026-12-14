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
  import type { IntroGateState } from '@/core/learning/intro-gate';
  import type { StageTypographySpec } from '@/core/learning/stage-typography';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { buildIntroGateCardViewModel } from '../logic/intro-gate-presenter.js';
  import IntroGateBriefingPhase from './intro-gate/IntroGateBriefingPhase.svelte';
  import IntroGateDiscoverPhase from './intro-gate/IntroGateDiscoverPhase.svelte';
  import IntroGateFoundConfirmPhase from './intro-gate/IntroGateFoundConfirmPhase.svelte';

  interface Props {
    introGate: IntroGateState;
    typography: StageTypographySpec;
    onconfirm: () => void;
  }

  let { introGate, typography, onconfirm }: Props = $props();

  const { t } = useI18n();

  const vm = $derived.by(() => {
    const fingerName = introGate.fingerLabelKey ? t(introGate.fingerLabelKey) : '';
    const baseVm = buildIntroGateCardViewModel(introGate, {
      spaceKeyLabel: t('learning.stageInstruction.spaceKeyLabel'),
      enterKeyLabel: t('learning.stageInstruction.enterKeyLabel'),
    });
    if (baseVm.phase === 'discover_key') {
      return {
        ...baseVm,
        promptLeadParams: {
          ...baseVm.promptLeadParams,
          finger: fingerName,
        },
      };
    }
    return baseVm;
  });
</script>

{#if vm.phase !== 'hidden'}
  <div
    class="w-full max-w-2xl mx-auto rounded-2xl bg-tt-surface border border-tt-separator/50 px-5 sm:px-7 py-4 sm:py-5 shadow-xs flex flex-col items-center text-center gap-3 [contain:layout_style]"
    style:--stage-intro-lead={typography.introLeadSizeCss}
    style:--stage-intro-title={typography.introTitleSizeCss}
    style:--stage-intro-key-font={typography.introKeySizeCss}
    style:--stage-intro-key-h={typography.introKeyHeightCss}
    role="region"
    aria-live="polite"
  >
    {#if vm.phase === 'discover_key'}
      <IntroGateDiscoverPhase {vm} />
    {:else if vm.phase === 'found_confirm'}
      <IntroGateFoundConfirmPhase {vm} {onconfirm} />
    {:else if vm.phase === 'stage_briefing'}
      <IntroGateBriefingPhase {vm} {onconfirm} />
    {/if}
  </div>
{/if}

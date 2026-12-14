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
  import type { IntroGateConfirmActionViewModel } from '../../types/learning-ui.types.js';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    action: IntroGateConfirmActionViewModel;
    onconfirm: () => void;
  }

  let { action, onconfirm }: Props = $props();

  const { t } = useI18n();
</script>

<div class="w-full max-w-sm border-t border-tt-separator/35 pt-2.5 flex items-center justify-center">
  <button
    type="button"
    class="min-h-[44px] px-4 py-1.5 rounded-xl text-sm font-medium text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2/60 inline-flex items-center justify-center gap-2 motion-safe:transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-tt-primary"
    onclick={(e) => {
      e.stopPropagation();
      onconfirm();
    }}
  >
    <span>{t(action.prefixKey)}</span>
    <kbd
      class="px-2.5 py-0.5 rounded-lg border border-tt-intro-enter-border bg-tt-intro-enter-bg text-tt-intro-enter-fg font-mono text-[0.8125rem] font-bold inline-flex items-center gap-1 tabular-nums shadow-2xs"
    >
      <span>{t(action.enterKeyLabelKey)}</span>
      <span aria-hidden="true">↵</span>
    </kbd>
    <span>{t(action.suffixKey)}</span>
  </button>
</div>

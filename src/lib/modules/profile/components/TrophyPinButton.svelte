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
   * Trophy Pin Button (Stage 4 UNIX Pipeline)
   * Minimal, zero-layout-shift ghost icon toggle with >= 44px touch target.
   * Zero store dependencies, zero boxy AI-slop borders or loud solid bricks.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { PushPin } from 'phosphor-svelte';

  interface Props {
    isPinned: boolean;
    pinnedSlot?: number | null;
    onclick: (e: MouseEvent) => void;
    class?: string;
  }

  let {
    isPinned,
    pinnedSlot = null,
    onclick,
    class: className = '',
  }: Props = $props();

  const { t } = useI18n();

  const actionLabel = $derived(
    isPinned ? t('achievements.unpinFromShowcase') : t('achievements.pinToShowcase'),
  );

  const tooltipText = $derived(
    isPinned && pinnedSlot !== null
      ? `${t('achievements.pinnedInSlotHint', { slot: pinnedSlot })} · ${actionLabel}`
      : actionLabel,
  );
</script>

<button
  type="button"
  {onclick}
  title={tooltipText}
  aria-label={actionLabel}
  aria-pressed={isPinned}
  class={[
    'min-h-[44px] min-w-[44px] w-11 h-11 rounded-full inline-flex items-center justify-center shrink-0 motion-safe:transition-[color,background-color] duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tt-primary',
    isPinned
      ? 'bg-tt-surface-2/80 text-tt-primary hover:bg-tt-surface-3'
      : 'bg-transparent text-tt-text-secondary hover:text-tt-text hover:bg-tt-surface-2/75',
    className,
  ].filter(Boolean).join(' ')}
>
  <PushPin
    class="w-[18px] h-[18px]"
    weight={isPinned ? 'fill' : 'regular'}
    aria-hidden="true"
  />
</button>

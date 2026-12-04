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
   * Pure $props() Window Titlebar Support / Donate Heart Button.
   * Matches Bottles headerbar aesthetics: solid rose heart with rounded pill hover surface.
   */
  import { Heart } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  interface Props {
    active?: boolean;
    onclick: () => void;
  }

  let { active = false, onclick }: Props = $props();

  const { t } = useI18n();
</script>

<button
  type="button"
  title={t('window.support')}
  aria-label={t('window.support')}
  aria-expanded={active}
  aria-haspopup="dialog"
  data-window-control="support"
  class="group/support inline-flex items-center justify-center w-9 h-full cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-tt-focus-ring"
  {onclick}
>
  <span
    class={[
      'w-7 h-7 rounded-md inline-flex items-center justify-center motion-safe:transition-colors duration-100 pointer-events-none',
      active
        ? 'bg-[var(--tt-donate-heart-bg-hover)] text-[var(--tt-donate-heart-hover)]'
        : 'text-[var(--tt-donate-heart)] group-hover/support:bg-[var(--tt-donate-heart-bg-hover)] group-hover/support:text-[var(--tt-donate-heart-hover)] group-active/support:bg-[var(--tt-donate-heart-bg-hover)]',
    ].join(' ')}
  >
    <Heart class="w-3.5 h-3.5 pointer-events-none" weight="fill" aria-hidden="true" />
  </span>
</button>

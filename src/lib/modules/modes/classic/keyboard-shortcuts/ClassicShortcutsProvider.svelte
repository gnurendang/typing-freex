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
  import type { Component } from 'svelte';
  import { useClassicShortcuts } from './classic-shortcuts.controller.svelte.js';

  const shortcuts = useClassicShortcuts();
  let HelpPopupComponent = $state<Component<{ isOpen?: boolean; onclose?: () => void }> | null>(null);

  $effect(() => {
    if (typeof window === 'undefined') return;
    const handler = (e: KeyboardEvent) => {
      shortcuts.handleKeyDown(e);
    };
    window.addEventListener('keydown', handler, true);
    return () => {
      window.removeEventListener('keydown', handler, true);
    };
  });

  $effect(() => {
    if (shortcuts.isHelpOpen && !HelpPopupComponent) {
      import('./components/ShortcutsHelpPopup.svelte')
        .then((m) => {
          HelpPopupComponent = m.default;
        })
        .catch(() => {
          HelpPopupComponent = null;
        });
    }
  });
</script>

{#if HelpPopupComponent}
  <HelpPopupComponent
    isOpen={shortcuts.isHelpOpen}
    onclose={shortcuts.closeHelp}
  />
{/if}

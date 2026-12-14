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
   * Stage 5 — Capture-phase provider mounted exclusively inside LearningView.svelte.
   * Lazy-loads LearningShortcutsHelpPopup.svelte on demand (0 KB initial overhead).
   */
  import type { Component } from 'svelte';
  import { createLearningShortcutsController } from './learning-shortcuts.controller.svelte.js';
  import type {
    LearningShortcutActions,
    LearningShortcutContext,
    LearningShortcutStateSnapshot,
  } from './logic/learning-shortcut-types.js';

  interface Props {
    snapshot: LearningShortcutStateSnapshot;
    actions: LearningShortcutActions;
  }

  let { snapshot, actions }: Props = $props();

  const shortcuts = createLearningShortcutsController({
    getSnapshot: () => snapshot,
    getActions: () => actions,
  });

  let HelpPopupComponent = $state<Component<{
    isOpen?: boolean;
    activeContext?: LearningShortcutContext;
    onclose?: () => void;
  }> | null>(null);
  let isLoadingPopup = false;

  export function toggleHelp() {
    shortcuts.toggleHelp();
  }

  export function closeHelp() {
    shortcuts.closeHelp();
  }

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
    if (shortcuts.isHelpOpen && !HelpPopupComponent && !isLoadingPopup) {
      isLoadingPopup = true;
      import('./components/LearningShortcutsHelpPopup.svelte')
        .then((m) => {
          HelpPopupComponent = m.default;
        })
        .catch(() => {
          HelpPopupComponent = null;
        })
        .finally(() => {
          isLoadingPopup = false;
        });
    }
  });
</script>

{#if HelpPopupComponent}
  <HelpPopupComponent
    isOpen={shortcuts.isHelpOpen}
    activeContext={shortcuts.activeContext}
    onclose={shortcuts.closeHelp}
  />
{/if}

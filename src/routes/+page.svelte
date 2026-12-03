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

<script module lang="ts">
  import type { Component } from 'svelte';

  // Module-level cache keeps Initial JS lazy-loaded on first visit, then mounts
  // synchronously on return navigations (zero 0px-height collapse frame).
  let cachedTypingArena: Component | null = null;
</script>

<script lang="ts">
  import { profileStore } from '#lib/modules/profile/stores/profile.store.svelte.js';

  let TypingArenaComponent = $state<Component | null>(cachedTypingArena);

  $effect(() => {
    if (profileStore.hasActiveSession && !TypingArenaComponent) {
      import('#lib/modules/modes/classic/components/TypingArena.svelte')
        .then((mod) => {
          cachedTypingArena = mod.default;
          TypingArenaComponent = mod.default;
        })
        .catch(() => {
          TypingArenaComponent = null;
        });
    }
  });
</script>

{#if profileStore.hasActiveSession && TypingArenaComponent}
  <TypingArenaComponent />
{/if}


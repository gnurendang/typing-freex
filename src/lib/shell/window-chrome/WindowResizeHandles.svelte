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
   * Cross-DE Undecorated Window Edge & Corner Resize Grips.
   * Ensures reliable window resizing on Linux X11/Wayland WMs and Windows even when
   * `decorations: false` omits server-side window borders.
   */
  import type { WindowResizeDirection } from './window-chrome.controller.svelte.js';

  interface Props {
    visible: boolean;
    onstartresize: (direction: WindowResizeDirection) => void;
  }

  let { visible, onstartresize }: Props = $props();

  function handlePointerDown(e: PointerEvent, direction: WindowResizeDirection) {
    if (e.button !== 0) return;
    e.preventDefault();
    onstartresize(direction);
  }
</script>

{#if visible}
  <!-- Edge Strips -->
  <div
    data-window-resize="North"
    aria-hidden="true"
    class="resize-grip fixed top-0 left-2.5 right-2.5 h-1 z-[75]"
    style="cursor: ns-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'North')}
  ></div>
  <div
    data-window-resize="South"
    aria-hidden="true"
    class="resize-grip fixed bottom-0 left-2.5 right-2.5 h-1 z-[75]"
    style="cursor: ns-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'South')}
  ></div>
  <div
    data-window-resize="West"
    aria-hidden="true"
    class="resize-grip fixed left-0 top-2.5 bottom-2.5 w-1 z-[75]"
    style="cursor: ew-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'West')}
  ></div>
  <div
    data-window-resize="East"
    aria-hidden="true"
    class="resize-grip fixed right-0 top-2.5 bottom-2.5 w-1 z-[75]"
    style="cursor: ew-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'East')}
  ></div>

  <!-- Corner Handles -->
  <div
    data-window-resize="NorthWest"
    aria-hidden="true"
    class="resize-grip fixed top-0 left-0 w-2.5 h-2.5 z-[76]"
    style="cursor: nwse-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'NorthWest')}
  ></div>
  <div
    data-window-resize="NorthEast"
    aria-hidden="true"
    class="resize-grip fixed top-0 right-0 w-2.5 h-2.5 z-[76]"
    style="cursor: nesw-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'NorthEast')}
  ></div>
  <div
    data-window-resize="SouthWest"
    aria-hidden="true"
    class="resize-grip fixed bottom-0 left-0 w-2.5 h-2.5 z-[76]"
    style="cursor: nesw-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'SouthWest')}
  ></div>
  <div
    data-window-resize="SouthEast"
    aria-hidden="true"
    class="resize-grip fixed bottom-0 right-0 w-2.5 h-2.5 z-[76]"
    style="cursor: nwse-resize !important;"
    onpointerdown={(e) => handlePointerDown(e, 'SouthEast')}
  ></div>
{/if}

<style>
  .resize-grip {
    touch-action: none;
    user-select: none;
  }
</style>

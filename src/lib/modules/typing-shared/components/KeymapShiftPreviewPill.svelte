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
   * Pure presentation Hold-to-Shift Preview trigger & live status indicator pill.
   * Zero store or mode dependencies (UNIX Rule of Separation).
   */

  interface Props {
    active: boolean;
    hasPhysicalShiftKeys: boolean;
    holdHintLabel: string;
    activeLabel: string;
    ariaLabel: string;
    onpointerholdchange: (held: boolean) => void;
  }

  let {
    active,
    hasPhysicalShiftKeys,
    holdHintLabel,
    activeLabel,
    ariaLabel,
    onpointerholdchange,
  }: Props = $props();

  const statusText = $derived(active ? activeLabel : holdHintLabel);

  let isPointerHeld = false;
  let isKeyHeld = false;
  let capturedPointerId: number | null = null;
  let buttonEl = $state<HTMLButtonElement | undefined>();

  function releasePointerHold() {
    if (buttonEl && capturedPointerId !== null) {
      try {
        if (buttonEl.hasPointerCapture?.(capturedPointerId)) {
          buttonEl.releasePointerCapture?.(capturedPointerId);
        }
      } catch {
        // Synthetic pointer events in tests may not support capture
      }
      capturedPointerId = null;
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerup', releasePointerHold, true);
      window.removeEventListener('pointercancel', releasePointerHold, true);
      window.removeEventListener('mouseup', releasePointerHold, true);
      window.removeEventListener('blur', releaseAllHolds);
    }

    if (!isPointerHeld) return;
    isPointerHeld = false;
    if (!isKeyHeld) {
      onpointerholdchange(false);
    }
  }

  function releaseAllHolds() {
    const wasActive = isPointerHeld || isKeyHeld;
    isKeyHeld = false;
    releasePointerHold();
    if (wasActive) {
      onpointerholdchange(false);
    }
  }

  function handlePointerDown(e: PointerEvent) {
    if (e.button > 0) return;
    e.preventDefault();
    if (isPointerHeld) return;

    isPointerHeld = true;
    onpointerholdchange(true);

    capturedPointerId = typeof e.pointerId === 'number' ? e.pointerId : null;
    if (buttonEl && capturedPointerId !== null) {
      try {
        buttonEl.setPointerCapture?.(capturedPointerId);
      } catch {
        // Ignore synthetic events without active pointer
      }
    }

    if (typeof window !== 'undefined') {
      window.addEventListener('pointerup', releasePointerHold, true);
      window.addEventListener('pointercancel', releasePointerHold, true);
      window.addEventListener('mouseup', releasePointerHold, true);
      window.addEventListener('blur', releaseAllHolds);
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    if (isKeyHeld) return;
    isKeyHeld = true;
    onpointerholdchange(true);
  }

  function handleKeyUp(e: KeyboardEvent) {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    e.preventDefault();
    if (!isKeyHeld) return;
    isKeyHeld = false;
    if (!isPointerHeld) {
      onpointerholdchange(false);
    }
  }

  $effect(() => {
    return () => {
      releaseAllHolds();
    };
  });
</script>

<button
  bind:this={buttonEl}
  type="button"
  aria-pressed={active}
  aria-label={ariaLabel}
  title={ariaLabel}
  data-shift-preview-pill="true"
  data-shift-active={active ? 'true' : 'false'}
  data-has-shift-keys={hasPhysicalShiftKeys ? 'true' : 'false'}
  class={[
    'inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer select-none touch-none border focus-visible:outline-2 focus-visible:outline-tt-primary',
    active
      ? 'bg-tt-primary border-tt-primary text-white shadow-2xs'
      : 'bg-tt-surface border-tt-separator/60 text-tt-text-secondary hover:text-tt-text hover:border-tt-primary/60',
  ].join(' ')}
  onpointerdown={handlePointerDown}
  onpointerup={releasePointerHold}
  onpointercancel={releasePointerHold}
  onlostpointercapture={releasePointerHold}
  onkeydown={handleKeyDown}
  onkeyup={handleKeyUp}
  onblur={releaseAllHolds}
>
  <span aria-hidden="true" class="text-xs leading-none">⇧</span>
  <span role="status" class="whitespace-nowrap">{statusText}</span>
</button>


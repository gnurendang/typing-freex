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
   * Visual Keyboard Layout (Keymap) Component (§5.12.4)
   * Orchestrates 7 Physical Style Geometries via modular layout renderers,
   * preserving CSS isolation and zero-latency imperative pulse(code, isCorrect).
   */

  import type { KeyboardLayoutDef } from '@/core/hand-guide';
  import {
    type KeymapMode,
    type KeymapStyle,
    type KeymapLegendStyle,
    type KeymapShowKeys,
    getGeometryInfo,
    buildKeymapRows,
    calculateRowOffset,
  } from '@/core/keymap';
  import KeymapStenoLayout from './KeymapStenoLayout.svelte';
  import KeymapAliceLayout from './KeymapAliceLayout.svelte';
  import KeymapSplitLayout from './KeymapSplitLayout.svelte';
  import KeymapStandardLayout from './KeymapStandardLayout.svelte';

  interface Props {
    layout: KeyboardLayoutDef;
    mode?: KeymapMode;
    style?: KeymapStyle;
    legendStyle?: KeymapLegendStyle;
    showKeys?: KeymapShowKeys;
    size?: number;
    unitCss?: string;
    gapCss?: string;
    activeKeyCode?: string | null;
    activeKeyCorrect?: boolean;
    nextKeyCode?: string | null;
    isShiftActive?: boolean;
    interactiveShiftPreview?: boolean;
    onshiftpointerchange?: (active: boolean) => void;
  }

  let {
    layout,
    mode = 'static',
    style = 'staggered',
    legendStyle = 'lowercase',
    showKeys = 'full',
    size = 1.0,
    unitCss,
    gapCss,
    activeKeyCode = null,
    activeKeyCorrect = true,
    nextKeyCode = null,
    isShiftActive = false,
    interactiveShiftPreview = false,
    onshiftpointerchange,
  }: Props = $props();

  const geom = $derived(getGeometryInfo(style));
  const normalRows = $derived(buildKeymapRows(layout, style, showKeys));
  const spaceOffsetU = $derived(calculateRowOffset(4, style, showKeys));
  const spaceLegend = $derived(
    legendStyle === 'blank'
      ? ''
      : (layout.id === 'qwerty-us' ? 'space' : (layout.name?.toLowerCase() || 'space'))
  );
  const backquoteKey = $derived(layout.keys.find((k) => k.code === 'Backquote'));
  const backslashKey = $derived(layout.keys.find((k) => k.code === 'Backslash'));
  const bracketLeftKey = $derived(layout.keys.find((k) => k.code === 'BracketLeft'));
  const quoteKey = $derived(layout.keys.find((k) => k.code === 'Quote'));

  function keyStateClass(code: string): string {
    if (mode === 'off') return '';

    const isShiftKey = code === 'ShiftLeft' || code === 'ShiftRight';
    const shiftCls = isShiftActive && isShiftKey ? 'is-shift-active' : '';

    if (mode === 'react' && activeKeyCode === code) {
      const reactCls = activeKeyCorrect ? 'is-react-correct' : 'is-react-error';
      return shiftCls ? `${reactCls} ${shiftCls}` : reactCls;
    }

    if (mode === 'next' && nextKeyCode === code) {
      return shiftCls ? `is-next ${shiftCls}` : 'is-next';
    }

    return shiftCls;
  }

  function stenoKeyStateClass(codes: readonly string[]): string {
    for (const code of codes) {
      const cls = keyStateClass(code);
      if (cls) return cls;
    }
    return '';
  }

  let rootEl = $state<HTMLDivElement | undefined>();
  let keyElementsCache: Record<string, HTMLElement[]> | null = null;
  let activeElements: HTMLElement[] = [];
  let releaseTimer: ReturnType<typeof setTimeout> | null = null;

  function clearActivePulse() {
    if (releaseTimer) {
      clearTimeout(releaseTimer);
      releaseTimer = null;
    }
    for (let i = 0; i < activeElements.length; i++) {
      activeElements[i]!.removeAttribute('data-react');
    }
    activeElements = [];
  }

  // Invalidate DOM cache when geometry props change
  $effect(() => {
    void layout;
    void style;
    void showKeys;
    void mode;
    keyElementsCache = null;
  });

  let pointerShiftHeld = false;
  let capturedShiftEl: HTMLElement | null = null;
  let capturedPointerId: number | null = null;

  function releasePointerShift() {
    if (capturedShiftEl) {
      capturedShiftEl.removeEventListener('lostpointercapture', releasePointerShift);
      if (capturedPointerId !== null) {
        try {
          if (capturedShiftEl.hasPointerCapture?.(capturedPointerId)) {
            capturedShiftEl.releasePointerCapture?.(capturedPointerId);
          }
        } catch {
          // Synthetic pointer events in tests may not support capture
        }
      }
      capturedShiftEl = null;
      capturedPointerId = null;
    }

    if (typeof window !== 'undefined') {
      window.removeEventListener('pointerup', releasePointerShift, true);
      window.removeEventListener('pointercancel', releasePointerShift, true);
      window.removeEventListener('mouseup', releasePointerShift, true);
      window.removeEventListener('blur', releasePointerShift);
    }

    if (!pointerShiftHeld) return;
    pointerShiftHeld = false;
    onshiftpointerchange?.(false);
  }

  function handlePreviewPointerDown(e: PointerEvent) {
    if (!interactiveShiftPreview || e.button > 0) return;
    const rawTarget = e.target as Node | null;
    const targetEl = rawTarget instanceof Element ? rawTarget : rawTarget?.parentElement ?? null;
    const shiftEl = targetEl?.closest<HTMLElement>('[data-code="ShiftLeft"], [data-code="ShiftRight"]') ?? null;
    if (!shiftEl) return;

    e.preventDefault();
    if (!pointerShiftHeld) {
      pointerShiftHeld = true;
      onshiftpointerchange?.(true);

      capturedShiftEl = shiftEl;
      capturedPointerId = typeof e.pointerId === 'number' ? e.pointerId : null;
      shiftEl.addEventListener('lostpointercapture', releasePointerShift);
      if (capturedPointerId !== null) {
        try {
          shiftEl.setPointerCapture?.(capturedPointerId);
        } catch {
          // Ignore synthetic events without active pointer
        }
      }

      if (typeof window !== 'undefined') {
        window.addEventListener('pointerup', releasePointerShift, true);
        window.addEventListener('pointercancel', releasePointerShift, true);
        window.addEventListener('mouseup', releasePointerShift, true);
        window.addEventListener('blur', releasePointerShift);
      }
    }
  }

  $effect(() => {
    return () => {
      releasePointerShift();
      clearActivePulse();
      keyElementsCache = null;
    };
  });

  function getTargetElements(code: string): HTMLElement[] | undefined {
    if (!keyElementsCache && rootEl) {
      const cache: Record<string, HTMLElement[]> = {};
      const addCode = (c: string, el: HTMLElement) => {
        if (!c) return;
        const list = cache[c];
        if (list) {
          if (!list.includes(el)) list.push(el);
        } else {
          cache[c] = [el];
        }
      };
      const keys = rootEl.querySelectorAll<HTMLElement>('[data-code], [data-codes]');
      for (let i = 0; i < keys.length; i++) {
        const el = keys[i]!;
        const c = el.getAttribute('data-code');
        if (c) addCode(c, el);
        const codesAttr = el.getAttribute('data-codes');
        if (codesAttr) {
          const parts = codesAttr.split(/\s+/);
          for (let j = 0; j < parts.length; j++) {
            addCode(parts[j]!, el);
          }
        }
      }
      keyElementsCache = cache;
    }
    return keyElementsCache ? keyElementsCache[code] : undefined;
  }

  /**
   * Imperative zero-latency pulse for react mode.
   * Directly sets data-react="ok" or "err" on pre-indexed DOM elements,
   * bypassing Svelte 5 reactive schedule and avoiding multi-key re-renders.
   */
  export function pulse(code: string, isCorrect: boolean) {
    clearActivePulse();
    const targets = getTargetElements(code);
    if (!targets || targets.length === 0) return;

    const attrValue = isCorrect ? 'ok' : 'err';
    for (let i = 0; i < targets.length; i++) {
      targets[i]!.setAttribute('data-react', attrValue);
    }
    activeElements = targets;

    releaseTimer = setTimeout(() => {
      for (let i = 0; i < activeElements.length; i++) {
        activeElements[i]!.removeAttribute('data-react');
      }
      activeElements = [];
      releaseTimer = null;
    }, 75);
  }
</script>

{#if mode !== 'off'}
  <div
    bind:this={rootEl}
    class={[
      'keymap-root flex flex-col items-center justify-center select-none font-mono',
      interactiveShiftPreview ? 'pointer-events-auto' : 'pointer-events-none',
    ].join(' ')}
    data-interactive-shift={interactiveShiftPreview ? 'true' : undefined}
    data-shift-active={isShiftActive ? 'true' : undefined}
    data-legend-style={legendStyle}
    onpointerdown={handlePreviewPointerDown}
    onpointerup={releasePointerShift}
    onpointercancel={releasePointerShift}
    style:--km-scale={size}
    style:--km-unit={unitCss ?? 'calc(26px * var(--km-scale))'}
    style:--km-gap={gapCss ?? 'calc(3px * var(--km-scale))'}
    style:--km-radius={unitCss ? 'calc(var(--km-unit) * 0.16)' : 'calc(4px * var(--km-scale))'}
    style:--km-font={unitCss ? 'calc(var(--km-unit) * 0.39)' : 'calc(10.5px * var(--km-scale))'}
    style:--km-mod-font={unitCss ? 'calc(var(--km-unit) * 0.28)' : 'calc(9px * var(--km-scale))'}
    aria-hidden="true"
  >
    {#if style === 'steno' || style === 'steno_matrix'}
      <KeymapStenoLayout
        {style}
        {geom}
        {legendStyle}
        {isShiftActive}
        {keyStateClass}
        {stenoKeyStateClass}
      />
    {:else if geom.isAlice}
      <KeymapAliceLayout
        {geom}
        {normalRows}
        {showKeys}
        {legendStyle}
        {isShiftActive}
        {spaceLegend}
        {backquoteKey}
        {backslashKey}
        {keyStateClass}
      />
    {:else if style === 'split' || style === 'split_matrix'}
      <KeymapSplitLayout
        {style}
        {geom}
        {normalRows}
        {showKeys}
        {legendStyle}
        {isShiftActive}
        {spaceLegend}
        {backquoteKey}
        {backslashKey}
        {bracketLeftKey}
        {quoteKey}
        {keyStateClass}
      />
    {:else}
      <KeymapStandardLayout
        style={style === 'matrix' ? 'matrix' : 'staggered'}
        {normalRows}
        {showKeys}
        {legendStyle}
        {isShiftActive}
        {spaceOffsetU}
        {spaceLegend}
        {backquoteKey}
        {bracketLeftKey}
        {quoteKey}
        {keyStateClass}
      />
    {/if}
  </div>
{/if}

<style>
  .keymap-root {
    contain: layout style;
  }

  .keymap-root :global(.keymap-key) {
    position: relative;
    width: var(--km-unit);
    height: var(--km-unit);
    border-radius: var(--km-radius);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background-color: var(--tt-surface-2);
    border: 1px solid var(--tt-separator, rgba(120, 120, 120, 0.25));
    color: var(--tt-text-secondary);
    font-size: var(--km-font);
    line-height: 1;
    box-sizing: border-box;
    transition: background-color 40ms ease-out, color 40ms ease-out, border-color 40ms ease-out;
  }

  .keymap-root :global(.keymap-homing-bar) {
    position: absolute;
    bottom: calc(4px * var(--km-scale));
    left: 50%;
    transform: translateX(-50%);
    width: 28%;
    height: calc(1.5px * var(--km-scale));
    min-height: 1.5px;
    border-radius: 1px;
    background-color: currentColor;
    opacity: 0.6;
    pointer-events: none;
  }

  .keymap-root :global(.keymap-space-label) {
    font-size: var(--km-mod-font);
    opacity: 0.6;
    line-height: 1;
    letter-spacing: 0.02em;
    pointer-events: none;
  }

  .keymap-root :global(.keymap-key-mod) {
    font-size: var(--km-mod-font);
    opacity: 0.85;
  }

  .keymap-root :global(.keymap-space-reset) {
    position: absolute;
    bottom: calc(3px * var(--km-scale));
    left: calc(6px * var(--km-scale));
    font-size: calc(8px * var(--km-scale));
    opacity: 0.55;
    line-height: 1;
    pointer-events: none;
    user-select: none;
  }

  /* Alice outer modifiers counter-rotated to maintain exact 0deg horizontal orientation */
  .keymap-root :global(.keymap-key-unrotated-left) {
    transform: rotate(calc(-1 * var(--km-alice-left-rot, 12deg)));
  }

  .keymap-root :global(.keymap-key-unrotated-left.is-react-correct),
  .keymap-root :global(.keymap-key-unrotated-left[data-react="ok"]),
  .keymap-root :global(.keymap-key-unrotated-left.is-react-error),
  .keymap-root :global(.keymap-key-unrotated-left[data-react="err"]) {
    transform: rotate(calc(-1 * var(--km-alice-left-rot, 12deg))) scale(0.96) !important;
  }

  .keymap-root :global(.keymap-key-unrotated-right) {
    transform: rotate(calc(-1 * var(--km-alice-right-rot, -12deg)));
  }

  .keymap-root :global(.keymap-key-unrotated-right.is-react-correct),
  .keymap-root :global(.keymap-key-unrotated-right[data-react="ok"]),
  .keymap-root :global(.keymap-key-unrotated-right.is-react-error),
  .keymap-root :global(.keymap-key-unrotated-right[data-react="err"]) {
    transform: rotate(calc(-1 * var(--km-alice-right-rot, -12deg))) scale(0.96) !important;
  }

  /* Scoped state classes with guaranteed precedence (GPU-accelerated, zero-lag, no will-change) */
  .keymap-root :global(.keymap-key.is-react-correct),
  .keymap-root :global(.keymap-key[data-react="ok"]) {
    background-color: var(--color-status-green, #34c759) !important;
    border-color: var(--color-status-green, #34c759) !important;
    color: #ffffff !important;
    font-weight: 700 !important;
    transform: scale(0.96);
    outline: 2px solid color-mix(in srgb, var(--color-status-green, #34c759) 45%, transparent);
  }

  .keymap-root :global(.keymap-key.is-react-error),
  .keymap-root :global(.keymap-key[data-react="err"]) {
    background-color: var(--color-status-red, #ff3b30) !important;
    border-color: var(--color-status-red, #ff3b30) !important;
    color: #ffffff !important;
    font-weight: 700 !important;
    transform: scale(0.96);
    outline: 2px solid color-mix(in srgb, var(--color-status-red, #ff3b30) 45%, transparent);
  }

  .keymap-root :global(.keymap-key.is-next) {
    background-color: var(--tt-primary, var(--color-tt-primary)) !important;
    border-color: var(--tt-primary, var(--color-tt-primary)) !important;
    color: var(--tt-bg, #111111) !important;
    font-weight: 700 !important;
    outline: 2px solid var(--tt-primary, var(--color-tt-primary));
  }

  .keymap-root[data-interactive-shift="true"] :global([data-code="ShiftLeft"]),
  .keymap-root[data-interactive-shift="true"] :global([data-code="ShiftRight"]) {
    pointer-events: auto;
    cursor: pointer;
    touch-action: none;
    user-select: none;
    transition: none !important;
  }

  .keymap-root[data-legend-style="dynamic"] :global(.keymap-key) {
    transition: none;
  }

  .keymap-root[data-interactive-shift="true"] :global([data-code="ShiftLeft"]:hover),
  .keymap-root[data-interactive-shift="true"] :global([data-code="ShiftRight"]:hover) {
    border-color: var(--tt-primary, var(--color-tt-primary));
  }

  .keymap-root[data-legend-style="dynamic"][data-shift-active="true"] :global(.keymap-key:not(.is-next):not(.is-react-correct):not(.is-react-error):not(.is-shift-active)) {
    color: var(--tt-text);
  }

  .keymap-root :global(.keymap-key.is-shift-active) {
    background-color: var(--tt-primary, var(--color-tt-primary)) !important;
    border-color: var(--tt-primary, var(--color-tt-primary)) !important;
    color: var(--tt-bg, #ffffff) !important;
    font-weight: 700 !important;
    transform: scale(0.96);
    box-shadow: 0 0 0 2px var(--tt-focus-glow, rgba(10, 132, 255, 0.25));
    transition: none !important;
  }
</style>

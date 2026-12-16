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
  import { onDestroy, onMount } from "svelte";
  import {
    SMOOTH_CARET_EASING_CSS,
    normalizeSmoothCaretSpeed,
    resolveCaretBlinkMode,
    resolveCaretBoxGeometry,
    resolveSmoothCaretDurationMs,
    type CaretVisualStyle,
    type SmoothCaretSpeed,
  } from "@/core/caret";
  import { DEFAULT_CARET_IDLE_SLEEP_MS } from "@/core/window";
  import { useViewportActivity } from "#lib/shared/actions/index.js";

  interface Props {
    styleType?: CaretVisualStyle;
    visible?: boolean;
    isTyping?: boolean;
    smooth?: SmoothCaretSpeed | boolean;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
  }

  let {
    styleType = "line",
    visible = true,
    isTyping = false,
    smooth = "off",
    x,
    y,
    width,
    height,
  }: Props = $props();

  let el: HTMLDivElement | undefined;
  let prefersReducedMotion = $state(false);
  let hasPlacedOnce = false;
  let isSnapPending = false;
  let snapGeneration = 0;
  let snapRaf1 = 0;
  let snapRaf2 = 0;

  const SHAPES: Record<CaretVisualStyle, string> = {
    line: "bg-tt-primary rounded-full",
    block: "bg-tt-primary/35 rounded-sm",
    underline: "border-b-2 border-tt-primary",
    outline: "border-2 border-tt-primary rounded-sm",
  } as const;

  const smoothSpeed = $derived(normalizeSmoothCaretSpeed(smooth, "off"));
  const viewportActivity = useViewportActivity({
    idleSleepMs: DEFAULT_CARET_IDLE_SLEEP_MS,
  });
  const effectiveDurationMs = $derived(
    resolveSmoothCaretDurationMs(smoothSpeed, { reducedMotion: prefersReducedMotion }),
  );
  const blinkMode = $derived(
    resolveCaretBlinkMode({
      styleType,
      isTyping,
      smoothCaret: smoothSpeed,
      reducedMotion: prefersReducedMotion,
      isWindowFocused: viewportActivity.isWindowFocused,
      isPageVisible: viewportActivity.isPageVisible,
      isIdleSleeping: viewportActivity.isIdleSleeping,
    }),
  );

  function cancelPendingSnapRaf() {
    if (typeof cancelAnimationFrame === "undefined") return;
    if (snapRaf1) {
      cancelAnimationFrame(snapRaf1);
      snapRaf1 = 0;
    }
    if (snapRaf2) {
      cancelAnimationFrame(snapRaf2);
      snapRaf2 = 0;
    }
  }

  onMount(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    prefersReducedMotion = mq.matches;
    const onChange = (event: MediaQueryListEvent) => {
      prefersReducedMotion = event.matches;
    };
    mq.addEventListener("change", onChange);
    return () => {
      mq.removeEventListener("change", onChange);
    };
  });

  onDestroy(() => {
    cancelPendingSnapRaf();
  });

  /**
   * Zero-latency GPU compositor placement: writes directly to `transform: translate3d(...)`.
   * Animates only `transform` at Monkeytype speeds (150ms / 100ms / 85ms) with `inOut(1.25)` easing,
   * and snaps cleanly in `0ms` on initial paint, reset, resize, or style change.
   */
  export function place(
    newX: number,
    newY: number,
    newW: number,
    newH: number,
    immediate = false,
  ) {
    if (!el) return;
    if (!immediate) {
      viewportActivity.touchActivity();
    }
    const geom = resolveCaretBoxGeometry({
      styleType,
      x: newX,
      y: newY,
      width: newW,
      height: newH,
    });

    const s = el.style;
    const durationMs = effectiveDurationMs;
    const shouldSnap = !hasPlacedOnce || immediate || durationMs === 0;

    if (shouldSnap) {
      cancelPendingSnapRaf();
      snapGeneration += 1;
      const gen = snapGeneration;

      s.transitionDuration = "0ms";
      s.transform = `translate3d(${geom.x}px, ${geom.y}px, 0)`;
      s.width = `${geom.widthPx}px`;
      s.height = `${geom.heightPx}px`;
      hasPlacedOnce = true;

      if (durationMs > 0 && typeof requestAnimationFrame === "function") {
        isSnapPending = true;
        snapRaf1 = requestAnimationFrame(() => {
          snapRaf1 = 0;
          snapRaf2 = requestAnimationFrame(() => {
            snapRaf2 = 0;
            if (snapGeneration !== gen || !el) return;
            isSnapPending = false;
            el.style.transitionDuration = `${effectiveDurationMs}ms`;
          });
        });
      } else {
        isSnapPending = false;
      }
      return;
    }

    if (!isSnapPending) {
      s.transitionDuration = `${durationMs}ms`;
    }
    s.transform = `translate3d(${geom.x}px, ${geom.y}px, 0)`;
    s.width = `${geom.widthPx}px`;
    s.height = `${geom.heightPx}px`;
    hasPlacedOnce = true;
  }

  const initialGeometry = $derived(
    x !== undefined && y !== undefined
      ? resolveCaretBoxGeometry({
          styleType,
          x,
          y,
          width: width ?? 12,
          height: height ?? 28,
        })
      : null,
  );

  const shouldPromoteTransform = $derived(
    isTyping || (viewportActivity.canAnimate && effectiveDurationMs > 0),
  );

  const inlineStyle = $derived(
    [
      shouldPromoteTransform ? "will-change: transform;" : "",
      "transition-property: transform;",
      `transition-timing-function: ${SMOOTH_CARET_EASING_CSS};`,
      `transition-duration: ${effectiveDurationMs}ms;`,
      initialGeometry
        ? `transform: translate3d(${initialGeometry.x}px, ${initialGeometry.y}px, 0); width: ${initialGeometry.widthPx}px; height: ${initialGeometry.heightPx}px;`
        : "",
    ]
      .filter(Boolean)
      .join(" "),
  );
</script>

<div
  bind:this={el}
  data-caret-style={styleType}
  data-caret-smooth={smoothSpeed}
  data-caret-blink={blinkMode}
  class={[
    "absolute top-0 left-0 pointer-events-none z-10",
    SHAPES[styleType] ?? SHAPES.line,
  ].join(" ")}
  class:caret-blink-smooth={blinkMode === "caretFlashSmooth"}
  class:caret-blink-hard={blinkMode === "caretFlashHard"}
  class:hidden={!visible}
  style={inlineStyle}
></div>

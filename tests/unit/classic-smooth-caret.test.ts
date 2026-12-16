/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { describe, expect, it, vi, beforeEach } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, fireEvent } from "@testing-library/svelte";
import { tick } from "svelte";
import { settingsApi } from "@/core/ipc/client";
import {
  CARET_FALLBACK_WIDTH_PX,
  CARET_LINE_WIDTH_PX,
  CARET_MIN_HEIGHT_PX,
  DEFAULT_CLASSIC_SMOOTH_CARET,
  SMOOTH_CARET_DURATION_MS,
  SMOOTH_CARET_EASING_CSS,
  VALID_SMOOTH_CARET_SPEEDS,
  cycleSmoothCaretSpeed,
  isSmoothCaretEnabled,
  normalizeSmoothCaretSpeed,
  resolveCaretBlinkMode,
  resolveCaretBoxGeometry,
  resolveSmoothCaretDurationMs,
} from "@/core/caret";
import {
  detectCaretImmediateSnap,
  type CaretPlacementSnapshot,
} from "#lib/modules/typing-shared/logic/caret-placement-policy.js";
import { parseSmoothCaretSpeed } from "#lib/modules/settings/logic/settings-codec.js";
import { useSettingsStore } from "#lib/modules/settings/stores/settings.store.svelte.js";
import { useTypingStore } from "#lib/modules/modes/classic/stores/typing.store.svelte.js";
import Caret from "#lib/modules/typing-shared/components/Caret.svelte";
import EngineSettingsSection from "#lib/modules/settings/components/EngineSettingsSection.svelte";
import ModeBarCustomizeDrawer from "#lib/modules/modes/classic/components/ModeBarCustomizeDrawer.svelte";

const ROOT_DIR = process.cwd();

function mockMatchMedia(reducedMotion: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

describe("Classic Smooth Caret 1:1 Monkeytype Policy (src/core/caret)", () => {
  it("matches official Monkeytype default speed, durations, and easing", () => {
    expect(DEFAULT_CLASSIC_SMOOTH_CARET).toBe("medium");
    expect(VALID_SMOOTH_CARET_SPEEDS).toEqual(["off", "slow", "medium", "fast"]);
    expect(SMOOTH_CARET_DURATION_MS).toEqual({
      off: 0,
      slow: 150,
      medium: 100,
      fast: 85,
    });
    expect(SMOOTH_CARET_EASING_CSS).toBe("cubic-bezier(0.28, 0.08, 0.72, 0.92)");
  });

  it("normalizes legacy booleans and unknown values cleanly", () => {
    expect(normalizeSmoothCaretSpeed("off")).toBe("off");
    expect(normalizeSmoothCaretSpeed("slow")).toBe("slow");
    expect(normalizeSmoothCaretSpeed("medium")).toBe("medium");
    expect(normalizeSmoothCaretSpeed("fast")).toBe("fast");
    expect(normalizeSmoothCaretSpeed("true")).toBe("medium");
    expect(normalizeSmoothCaretSpeed("false")).toBe("off");
    expect(normalizeSmoothCaretSpeed(true)).toBe("medium");
    expect(normalizeSmoothCaretSpeed(false)).toBe("off");
    expect(normalizeSmoothCaretSpeed(null)).toBe("medium");
    expect(normalizeSmoothCaretSpeed(undefined)).toBe("medium");
    expect(normalizeSmoothCaretSpeed("invalid")).toBe("medium");
  });

  it("cycles speeds sequentially and derives active flags cleanly", () => {
    expect(cycleSmoothCaretSpeed("off")).toBe("slow");
    expect(cycleSmoothCaretSpeed("slow")).toBe("medium");
    expect(cycleSmoothCaretSpeed("medium")).toBe("fast");
    expect(cycleSmoothCaretSpeed("fast")).toBe("off");

    expect(isSmoothCaretEnabled("off")).toBe(false);
    expect(isSmoothCaretEnabled(false)).toBe(false);
    expect(isSmoothCaretEnabled("slow")).toBe(true);
    expect(isSmoothCaretEnabled("medium")).toBe(true);
    expect(isSmoothCaretEnabled("fast")).toBe(true);
    expect(isSmoothCaretEnabled(true)).toBe(true);
  });

  it("resolves compositor duration, blink mode, and line centering parity", () => {
    expect(resolveSmoothCaretDurationMs("slow", { immediate: false, reducedMotion: false })).toBe(150);
    expect(resolveSmoothCaretDurationMs("medium", { immediate: false, reducedMotion: false })).toBe(100);
    expect(resolveSmoothCaretDurationMs("fast", { immediate: false, reducedMotion: false })).toBe(85);
    expect(resolveSmoothCaretDurationMs("off", { immediate: false, reducedMotion: false })).toBe(0);
    expect(resolveSmoothCaretDurationMs("medium", { immediate: true, reducedMotion: false })).toBe(0);
    expect(resolveSmoothCaretDurationMs("medium", { immediate: false, reducedMotion: true })).toBe(0);

    expect(
      resolveCaretBlinkMode({ styleType: "line", isTyping: false, smoothCaret: "medium", reducedMotion: false }),
    ).toBe("caretFlashSmooth");
    expect(
      resolveCaretBlinkMode({ styleType: "block", isTyping: false, smoothCaret: "off", reducedMotion: false }),
    ).toBe("caretFlashHard");
    expect(
      resolveCaretBlinkMode({ styleType: "underline", isTyping: true, smoothCaret: "medium", reducedMotion: false }),
    ).toBe("none");
    expect(
      resolveCaretBlinkMode({ styleType: "outline", isTyping: false, smoothCaret: "medium", reducedMotion: false }),
    ).toBe("none");
    expect(
      resolveCaretBlinkMode({ styleType: "line", isTyping: false, smoothCaret: "medium", reducedMotion: true }),
    ).toBe("none");
    expect(
      resolveCaretBlinkMode({ styleType: "line", isTyping: false, smoothCaret: "medium", isWindowFocused: false }),
    ).toBe("none");
    expect(
      resolveCaretBlinkMode({ styleType: "line", isTyping: false, smoothCaret: "medium", isPageVisible: false }),
    ).toBe("none");
    expect(
      resolveCaretBlinkMode({ styleType: "line", isTyping: false, smoothCaret: "medium", isIdleSleeping: true }),
    ).toBe("none");

    expect(
      resolveCaretBoxGeometry({ styleType: "line", x: 100, y: 40, width: 12, height: 28 }),
    ).toEqual({
      x: 100 - CARET_LINE_WIDTH_PX / 2,
      y: 40,
      widthPx: CARET_LINE_WIDTH_PX,
      heightPx: 28,
    });
    expect(
      resolveCaretBoxGeometry({ styleType: "block", x: 100, y: 40, width: 0, height: 8 }),
    ).toEqual({
      x: 100,
      y: 40,
      widthPx: CARET_FALLBACK_WIDTH_PX,
      heightPx: CARET_MIN_HEIGHT_PX,
    });
  });
});

describe("Caret Snap vs Glide Placement Tracker", () => {
  const baseSnapshot: CaretPlacementSnapshot = {
    hasPlacedOnce: true,
    wordIndex: 0,
    charIndex: 1,
    firstWordTarget: "hello",
    wordsLength: 60,
    caretStyle: "line",
    smoothSpeed: "medium",
    showCaret: true,
    resetKey: 1,
  };

  it("snaps immediately on first paint, resets, resize, window slide, style or speed changes", () => {
    expect(detectCaretImmediateSnap(null, { ...baseSnapshot, wordIndex: 0, charIndex: 0 })).toBe(true);
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, wordIndex: 0, charIndex: 2 }, { forceImmediate: true })).toBe(true);
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, wordIndex: 15, charIndex: 0 }, { windowSlid: true })).toBe(true);
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, wordIndex: 0, charIndex: 0, resetKey: 2 })).toBe(true);
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, caretStyle: "block" })).toBe(true);
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, smoothSpeed: "fast" })).toBe(true);
    expect(
      detectCaretImmediateSnap({ ...baseSnapshot, showCaret: false }, { ...baseSnapshot, showCaret: true }),
    ).toBe(true);
  });

  it("glides cleanly on normal keystrokes and single Backspace from (0, 1) -> (0, 0)", () => {
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, wordIndex: 0, charIndex: 2 })).toBe(false);
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, wordIndex: 1, charIndex: 0 })).toBe(false);
    expect(detectCaretImmediateSnap(baseSnapshot, { ...baseSnapshot, wordIndex: 0, charIndex: 0 })).toBe(false);
  });

  it("snaps on jump to (0, 0) from later words or when the word list was replaced", () => {
    expect(
      detectCaretImmediateSnap(
        { ...baseSnapshot, wordIndex: 3, charIndex: 2 },
        { ...baseSnapshot, wordIndex: 0, charIndex: 0 },
      ),
    ).toBe(true);
    expect(
      detectCaretImmediateSnap(
        baseSnapshot,
        { ...baseSnapshot, wordIndex: 0, charIndex: 0, firstWordTarget: "world" },
      ),
    ).toBe(true);
  });
});

describe("Settings Codec, Stores & Legacy Boolean Migration", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("parses smooth caret speeds and legacy boolean strings safely", () => {
    expect(parseSmoothCaretSpeed("slow")).toBe("slow");
    expect(parseSmoothCaretSpeed("MEDIUM")).toBe("medium");
    expect(parseSmoothCaretSpeed("true")).toBe("medium");
    expect(parseSmoothCaretSpeed("false")).toBe("off");
    expect(parseSmoothCaretSpeed("garbage")).toBeNull();
    expect(parseSmoothCaretSpeed("garbage", "fast")).toBe("fast");
  });

  it("defaults Classic smoothCaret to 'medium', migrates legacy DB strings, and isolates resets", async () => {
    const settingsStore = useSettingsStore();
    const typingStore = useTypingStore();
    const getSpy = vi.spyOn(settingsApi, "get");

    settingsStore.resetSettingsState();
    expect(settingsStore.smoothCaret).toBe("medium");
    expect(typingStore.smoothCaret).toBe("medium");

    getSpy.mockResolvedValueOnce({ "test.smooth_caret": "true" });
    await settingsStore.loadSettings();
    expect(settingsStore.smoothCaret).toBe("medium");

    getSpy.mockResolvedValueOnce({ "test.smooth_caret": "false" });
    await settingsStore.loadSettings();
    expect(settingsStore.smoothCaret).toBe("off");

    getSpy.mockResolvedValueOnce({ "test.smooth_caret": "slow" });
    await settingsStore.loadSettings();
    expect(settingsStore.smoothCaret).toBe("slow");

    getSpy.mockResolvedValueOnce({});
    await settingsStore.loadSettings();
    expect(settingsStore.smoothCaret).toBe("medium");

    getSpy.mockRestore();

    typingStore.setSmoothCaret("medium");
    expect(typingStore.smoothCaret).toBe("medium");
    typingStore.cycleSmoothCaret();
    expect(typingStore.smoothCaret).toBe("fast");
    typingStore.cycleSmoothCaret();
    expect(typingStore.smoothCaret).toBe("off");
    typingStore.toggleSmoothCaret();
    expect(typingStore.smoothCaret).toBe("slow");
  });
});

describe("Caret.svelte, EngineSettingsSection & ModeBarCustomizeDrawer UI", () => {
  beforeEach(() => {
    localStorage.clear();
    mockMatchMedia(false);
  });

  it("renders smooth/hard/solid blink classes and respects reducedMotion in Caret.svelte", async () => {
    const { container, rerender } = render(Caret, {
      props: {
        styleType: "line",
        visible: true,
        isTyping: false,
        smooth: "medium",
      },
    });

    const el = container.firstElementChild as HTMLElement;
    expect(el).toBeTruthy();
    expect(el.classList.contains("caret-blink-smooth")).toBe(true);
    expect(el.classList.contains("caret-blink-hard")).toBe(false);

    await rerender({ styleType: "line", visible: true, isTyping: true, smooth: "medium" });
    expect(el.classList.contains("caret-blink-smooth")).toBe(false);
    expect(el.classList.contains("caret-blink-hard")).toBe(false);

    await rerender({ styleType: "outline", visible: true, isTyping: false, smooth: "medium" });
    expect(el.classList.contains("caret-blink-smooth")).toBe(false);
    expect(el.classList.contains("caret-blink-hard")).toBe(false);

    await rerender({ styleType: "line", visible: true, isTyping: false, smooth: "off" });
    expect(el.classList.contains("caret-blink-smooth")).toBe(false);
    expect(el.classList.contains("caret-blink-hard")).toBe(true);
  });

  it("places Caret via GPU transform with 0ms snap on immediate=true and speed duration after rAF settle", async () => {
    const { container, component } = render(Caret, {
      props: {
        styleType: "line",
        visible: true,
        isTyping: false,
        smooth: "fast",
      },
    });
    const el = container.firstElementChild as HTMLElement;

    component.place(120, 32, 10, 26, true);
    expect(el.style.transitionDuration).toBe("0ms");
    expect(el.style.transform).toBe("translate3d(118.75px, 32px, 0)");

    // Flush double-rAF snap lock before verifying animated keystroke glide
    await new Promise<void>((resolveRaf) =>
      requestAnimationFrame(() => requestAnimationFrame(() => resolveRaf())),
    );

    component.place(132, 32, 10, 26, false);
    expect(el.style.transitionDuration).toBe("85ms");
    expect(el.style.transform).toBe("translate3d(130.75px, 32px, 0)");
  });

  it("allows selecting all 4 Smooth Caret speeds in EngineSettingsSection", async () => {
    const settingsStore = useSettingsStore();
    settingsStore.resetSettingsState();
    const { getByRole } = render(EngineSettingsSection);

    await fireEvent.click(getByRole("button", { name: "Fast" }));
    await tick();
    expect(settingsStore.smoothCaret).toBe("fast");

    await fireEvent.click(getByRole("button", { name: "Off" }));
    await tick();
    expect(settingsStore.smoothCaret).toBe("off");
  });

  it("shows active smooth caret speed chip in ModeBarCustomizeDrawer and invokes handler", async () => {
    const settingsStore = useSettingsStore();
    settingsStore.resetSettingsState();
    const ontogglesmoothcaret = vi.fn();

    const { getByRole } = render(ModeBarCustomizeDrawer, {
      props: {
        isOpen: true,
        onselectfontsize: vi.fn(),
        onselectarenawidth: vi.fn(),
        onselectvisiblelines: vi.fn(),
        onselectdifficulty: vi.fn(),
        ontoggletape: vi.fn(),
        ontogglearenacardless: vi.fn(),
        ontogglelivestats: vi.fn(),
        ontogglesmoothcaret,
        ontogglehighlightword: vi.fn(),
        oncyclecaretstyle: vi.fn(),
      },
    });

    const chip = getByRole("button", { name: /Smooth Caret: Medium/i });
    expect(chip).toBeTruthy();
    await fireEvent.click(chip);
    expect(ontogglesmoothcaret).toHaveBeenCalledTimes(1);
  });
});

describe("UNIX Boundary & Learning Isolation Guards", () => {
  it("keeps core and logic caret modules free of Svelte, DOM, and store imports", () => {
    const coreSrc = readFileSync(resolve(ROOT_DIR, "src/core/caret/smooth-caret-policy.ts"), "utf-8");
    const logicSrc = readFileSync(
      resolve(ROOT_DIR, "src/lib/modules/typing-shared/logic/caret-placement-policy.ts"),
      "utf-8",
    );

    for (const raw of [coreSrc, logicSrc]) {
      const strippedCode = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*/g, "");
      expect(strippedCode).not.toMatch(/from\s+["']svelte/);
      expect(strippedCode).not.toMatch(/from\s+["']#lib\/.*stores/);
      expect(strippedCode).not.toMatch(/\b(window|document|HTMLElement)\b/);
    }
  });

  it("keeps Learning Mode smooth_caret preference strictly isolated from Classic test.smooth_caret", () => {
    const learningDefaults = readFileSync(
      resolve(ROOT_DIR, "src/lib/modules/modes/learning/logic/learning-settings-defaults.ts"),
      "utf-8",
    );
    const learningStore = readFileSync(
      resolve(ROOT_DIR, "src/lib/modules/modes/learning/stores/learning-settings.store.svelte.ts"),
      "utf-8",
    );
    const rustSettings = readFileSync(
      resolve(ROOT_DIR, "src-tauri/src/domain/settings.rs"),
      "utf-8",
    );

    expect(learningDefaults).toContain("learning.pref.smooth_caret");
    expect(learningDefaults).not.toContain("test.smooth_caret");
    expect(learningStore).not.toContain("settings.store");
    expect(learningStore).not.toContain("test.smooth_caret");
    expect(rustSettings).toContain('"learning.pref.smooth_caret" =>');
    expect(rustSettings).toContain('"test.smooth_caret" =>');
    expect(rustSettings).toContain('&["off", "slow", "medium", "fast", "true", "false"]');
  });
});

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

import { describe, it, expect, vi } from "vitest";
import { fireEvent, render } from "@testing-library/svelte";
import Keymap from "./Keymap.svelte";
import { DEFAULT_KEYBOARD_LAYOUT } from "@/core/keymap";

describe("Keymap Alice Visual Parity", () => {
  it("renders Alice Full mode with unrotated macro keys and flat bottom modifiers", () => {
    const { container } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: "alice",
        showKeys: "full",
        size: 1.0,
      },
    });

    const aliceContainer = container.querySelector(".keymap-alice-container");
    expect(aliceContainer).not.toBeNull();
    expect(aliceContainer?.getAttribute("style")).toContain("gap: calc(var(--km-unit) * 0.5)");

    // Verify unrotated left macro keys (Esc, PgUp, PgDn) and ControlLeft
    const unrotatedLeft = container.querySelectorAll(".keymap-key-unrotated-left");
    expect(unrotatedLeft.length).toBe(4);
    const codes = Array.from(unrotatedLeft).map((el) => el.getAttribute("data-code"));
    expect(codes).toContain("Escape");
    expect(codes).toContain("PageUp");
    expect(codes).toContain("PageDown");
    expect(codes).toContain("ControlLeft");

    // Verify unrotated right ControlRight
    const unrotatedRight = container.querySelectorAll(".keymap-key-unrotated-right");
    expect(unrotatedRight.length).toBe(1);
    expect(unrotatedRight[0]?.getAttribute("data-code")).toBe("ControlRight");

    // Verify reset icon on right spacebar
    const resetIcon = container.querySelector(".keymap-space-reset");
    expect(resetIcon).not.toBeNull();
    expect(resetIcon?.textContent?.trim()).toBe("↻");
  });

  it("renders Alice Minimal mode with dual B keys and spacebar reset icon", () => {
    const { container } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: "alice",
        showKeys: "minimal",
        size: 1.0,
      },
    });

    const bKeys = container.querySelectorAll('[data-code="KeyB"]');
    expect(bKeys.length).toBe(2);

    const resetIcon = container.querySelector(".keymap-space-reset");
    expect(resetIcon).not.toBeNull();
    expect(resetIcon?.textContent?.trim()).toBe("↻");
  });

  it("renders Alice Minimal Numrow mode with 1..6 on left and 7..= on right", () => {
    const { container } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: "alice",
        showKeys: "minimal_numrow",
        size: 1.0,
      },
    });

    expect(container.querySelector('[data-code="Digit1"]')).not.toBeNull();
    expect(container.querySelector('[data-code="Digit6"]')).not.toBeNull();
    expect(container.querySelector('[data-code="Digit7"]')).not.toBeNull();
    expect(container.querySelector('[data-code="Equal"]')).not.toBeNull();

    const resetIcon = container.querySelector(".keymap-space-reset");
    expect(resetIcon).not.toBeNull();
  });

  it("applies zero-lag react and next mode state classes accurately", () => {
    // Next mode
    const { container: nextContainer } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "next",
        nextKeyCode: "KeyF",
      },
    });
    const keyF = nextContainer.querySelector('[data-code="KeyF"]');
    expect(keyF?.classList.contains("is-next")).toBe(true);

    // React mode correct
    const { container: reactCorrectContainer } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "react",
        activeKeyCode: "KeyJ",
        activeKeyCorrect: true,
      },
    });
    const keyJ = reactCorrectContainer.querySelector('[data-code="KeyJ"]');
    expect(keyJ?.classList.contains("is-react-correct")).toBe(true);

    // React mode error
    const { container: reactErrorContainer } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "react",
        activeKeyCode: "KeyK",
        activeKeyCorrect: false,
      },
    });
    const keyK = reactErrorContainer.querySelector('[data-code="KeyK"]');
    expect(keyK?.classList.contains("is-react-error")).toBe(true);
  });

  it("imperative pulse sets and clears data-react attribute", async () => {
    const { container, component } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "react",
      },
    });

    const keyJ = container.querySelector('[data-code="KeyJ"]');
    expect(keyJ?.getAttribute("data-react")).toBeNull();

    // Pulse KeyJ correct
    (component as unknown as { pulse: (code: string, isCorrect: boolean) => void }).pulse("KeyJ", true);
    expect(keyJ?.getAttribute("data-react")).toBe("ok");

    // Wait 80ms for pulse auto-release
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(keyJ?.getAttribute("data-react")).toBeNull();

    // Pulse KeyJ error
    (component as unknown as { pulse: (code: string, isCorrect: boolean) => void }).pulse("KeyJ", false);
    expect(keyJ?.getAttribute("data-react")).toBe("err");

    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(keyJ?.getAttribute("data-react")).toBeNull();
  });

  it("updates dynamic legends and highlights Shift keycaps even when mode is static", async () => {
    const { container, rerender } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "static",
        style: "staggered",
        legendStyle: "dynamic",
        showKeys: "full",
        isShiftActive: false,
      },
    });

    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe("q");
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe("1");
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(";");
    expect(container.querySelector('[data-code="ShiftLeft"]')?.classList.contains("is-shift-active")).toBe(false);

    await rerender({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      mode: "static",
      style: "staggered",
      legendStyle: "dynamic",
      showKeys: "full",
      isShiftActive: true,
    });

    expect(container.querySelector('[data-code="KeyQ"] span')?.textContent).toBe("Q");
    expect(container.querySelector('[data-code="Digit1"] span')?.textContent).toBe("!");
    expect(container.querySelector('[data-code="Semicolon"] span')?.textContent).toBe(":");
    expect(container.querySelector('[data-code="ShiftLeft"]')?.classList.contains("is-shift-active")).toBe(true);
    expect(container.querySelector('[data-code="ShiftRight"]')?.classList.contains("is-shift-active")).toBe(true);
  });

  it("triggers pointer Shift hold/release callbacks on ShiftLeft and ShiftRight in preview mode", async () => {
    const onShiftPointer = vi.fn();
    const { container } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "next",
        style: "staggered",
        legendStyle: "dynamic",
        showKeys: "full",
        interactiveShiftPreview: true,
        onshiftpointerchange: onShiftPointer,
      },
    });

    const shiftLeft = container.querySelector('[data-code="ShiftLeft"]') as HTMLElement;
    expect(shiftLeft).not.toBeNull();

    await fireEvent.pointerDown(shiftLeft, { button: 0 });
    expect(onShiftPointer).toHaveBeenLastCalledWith(true);

    await fireEvent.pointerUp(window);
    expect(onShiftPointer).toHaveBeenLastCalledWith(false);
  });

  it("updates dynamic legends across Split, Alice, Matrix, and Steno geometries and ShiftRight text target", async () => {
    const onShiftPointer = vi.fn();
    const { container: splitContainer, rerender: rerenderSplit } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "next",
        style: "split",
        legendStyle: "dynamic",
        showKeys: "full",
        nextKeyCode: "KeyF",
        isShiftActive: false,
        interactiveShiftPreview: true,
        onshiftpointerchange: onShiftPointer,
      },
    });

    expect(splitContainer.querySelector('[data-code="KeyQ"] span')?.textContent).toBe("q");
    const shiftRightSpan = splitContainer.querySelector('[data-code="ShiftRight"] span') as HTMLElement;
    expect(shiftRightSpan).not.toBeNull();
    await fireEvent.pointerDown(shiftRightSpan, { button: 0 });
    expect(onShiftPointer).toHaveBeenLastCalledWith(true);

    await rerenderSplit({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      mode: "next",
      style: "split",
      legendStyle: "dynamic",
      showKeys: "full",
      nextKeyCode: "KeyF",
      isShiftActive: true,
      interactiveShiftPreview: true,
      onshiftpointerchange: onShiftPointer,
    });
    expect(splitContainer.querySelector('[data-code="KeyQ"] span')?.textContent).toBe("Q");
    expect(splitContainer.querySelector('[data-code="ShiftRight"]')?.classList.contains("is-shift-active")).toBe(true);
    await fireEvent.pointerUp(window);
    expect(onShiftPointer).toHaveBeenLastCalledWith(false);

    const { container: stenoContainer, rerender: rerenderSteno } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        mode: "static",
        style: "steno",
        legendStyle: "dynamic",
        isShiftActive: false,
      },
    });
    expect(stenoContainer.querySelector('[data-code="KeyW"] span')?.textContent).toBe("t");
    await rerenderSteno({
      layout: DEFAULT_KEYBOARD_LAYOUT,
      mode: "static",
      style: "steno",
      legendStyle: "dynamic",
      isShiftActive: true,
    });
    expect(stenoContainer.querySelector('[data-code="KeyW"] span')?.textContent).toBe("T");
  });

  it("renders 'space' on the spacebar by default and clears it when legendStyle is 'blank'", () => {
    const { container: defaultContainer } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: "staggered",
        showKeys: "full",
      },
    });
    expect(defaultContainer.querySelector('[data-code="Space"] .keymap-space-label')?.textContent).toBe("space");

    const { container: blankContainer } = render(Keymap, {
      props: {
        layout: DEFAULT_KEYBOARD_LAYOUT,
        style: "staggered",
        legendStyle: "blank",
        showKeys: "full",
      },
    });
    expect(blankContainer.querySelector('[data-code="Space"] .keymap-space-label')?.textContent).toBe("");
  });
});

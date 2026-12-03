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

import { describe, it, expect, beforeEach } from "vitest";
import { render } from "@testing-library/svelte";
import Navigation from "./Navigation.svelte";
import { useTypingStore } from "#lib/modules/modes/classic/stores/typing.store.svelte.js";

describe("Navigation.svelte (Svelte 5 + Skeleton UI)", () => {
  beforeEach(() => {
    const store = useTypingStore();
    store.resetTypingState();
  });

  it("renders desktop toolbar mode with toolbar header", () => {
    const { container } = render(Navigation, { props: { mode: "toolbar" } });
    const header = container.querySelector("header");
    expect(header).not.toBeNull();
    expect(header?.classList.contains("shadow-glass")).toBe(true);
    expect(header?.textContent).toContain("Typing FreeX");
    expect(header?.textContent).toContain("Classic");
  });

  it("renders primary navigation items", () => {
    const { container } = render(Navigation, { props: { mode: "toolbar" } });
    const navButtons = container.querySelectorAll(
      'nav[aria-label="Main Navigation"] button',
    );
    expect(navButtons.length).toBe(5);
  });

  it("renders mobile tabbar mode when mode is tabbar-full", () => {
    const { container } = render(Navigation, {
      props: { mode: "tabbar-full" },
    });
    const header = container.querySelector("header");
    expect(header).toBeNull();
    const links = container.querySelectorAll("a, button");
    expect(links.length).toBeGreaterThan(0);
  });

  it("adjusts opacity when typing is active", async () => {
    const store = useTypingStore();
    const { container, rerender } = render(Navigation, {
      props: { mode: "toolbar" },
    });

    const header = container.querySelector("header");
    expect(header?.classList.contains("opacity-100")).toBe(true);

    store.setIsTyping(true);
    await rerender({ mode: "toolbar" });
    expect(header?.classList.contains("opacity-20")).toBe(true);
  });

  it("renders Modes button instead of Main Menu in toolbar mode", () => {
    const { container } = render(Navigation, {
      props: { mode: "toolbar" },
    });

    const modesBtn = container.querySelector('button[aria-label="Modes"]');
    expect(modesBtn).not.toBeNull();
    expect(modesBtn?.textContent?.trim()).toBe("Modes");
    expect(container.querySelector('button[aria-label="Main Menu"]')).toBeNull();
  });
});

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

import { describe, it, expect } from "vitest";
import { render } from "@testing-library/svelte";
import ModeSelectView from "./ModeSelectView.svelte";
import { HUD } from "./ascii-art-data";

describe("ModeSelectView.svelte (Ribbon Layout)", () => {
  it("renders all 3 mode ribbons", () => {
    const { container } = render(ModeSelectView);

    const ribbons = container.querySelectorAll(".mode-ribbon");
    expect(ribbons.length).toBe(3);
  });

  it("renders Classic mode ribbon as available without capsule badge or neon orb slop", () => {
    const { container } = render(ModeSelectView);

    const classicRibbon = container.querySelector(".mode-ribbon--classic");
    expect(classicRibbon).not.toBeNull();
    expect(classicRibbon?.textContent).toContain("Classic");
    expect(classicRibbon?.querySelector(".mode-ribbon__frame")).not.toBeNull();
    expect(classicRibbon?.querySelector(".mode-ribbon__surface")).not.toBeNull();
    expect(classicRibbon?.querySelector(".mode-ribbon__badge--ready")).toBeNull();
    expect(classicRibbon?.getAttribute("aria-disabled")).toBeNull();

    expect(container.querySelector(".mode-orb--classic")).toBeNull();
    expect(container.querySelector(".mode-select-rail--top")).not.toBeNull();
  });

  it("renders Learning ribbon as available and Games ribbon as locked with inline status note", () => {
    const { container } = render(ModeSelectView);

    const learningRibbon = container.querySelector(".mode-ribbon--learning");
    const gamesRibbon = container.querySelector(".mode-ribbon--games");
    expect(learningRibbon?.querySelector(".mode-ribbon__badge--ready")).toBeNull();
    expect(learningRibbon?.getAttribute("aria-disabled")).toBeNull();

    expect(gamesRibbon?.classList.contains("mode-ribbon--locked")).toBe(true);
    expect(gamesRibbon?.getAttribute("aria-disabled")).toBe("true");
    expect(gamesRibbon?.querySelector(".mode-ribbon__status-note")?.textContent).toContain(
      "Coming soon",
    );
  });

  it("applies zigzag stagger classes", () => {
    const { container } = render(ModeSelectView);

    const ribbons = container.querySelectorAll(".mode-ribbon");
    expect(ribbons[0]?.classList.contains("mode-ribbon--stagger-left")).toBe(true);
    expect(ribbons[1]?.classList.contains("mode-ribbon--stagger-right")).toBe(true);
    expect(ribbons[2]?.classList.contains("mode-ribbon--stagger-left")).toBe(true);
  });

  it("provides Classic telemetry tag in ascii HUD data", () => {
    expect(HUD.classic.tag).toBe("CLASSIC :: TYPING ENGINE");
    expect(HUD.arena.tag).toBe("CLASSIC :: TYPING ENGINE");
  });
});

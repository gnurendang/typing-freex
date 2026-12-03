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
import { render, fireEvent } from "@testing-library/svelte";
import ActivityHeatmap from "./ActivityHeatmap.svelte";
import type { ActivityGridData } from "../controllers/analytics.controller.svelte";
import { computeActivityLevelThresholds } from "@/core/analytics/activity-heatmap";

describe("ActivityHeatmap (6-Stage UNIX Pipeline)", () => {
  const createMockGridData = (totalTests = 7, maxDaily = 5): ActivityGridData => {
    const columns = Array.from({ length: 53 }, (_, c) =>
      Array.from({ length: 7 }, (_, r) => {
        const isFirst = c === 0 && r === 0;
        const isSecond = c === 1 && r === 2;
        const count = isFirst ? 5 : isSecond ? 2 : 0;
        return {
          date: `2026-01-${String((c * 7 + r) % 28 + 1).padStart(2, "0")}`,
          count,
          level: (isFirst ? 4 : isSecond ? 2 : 0) as 0 | 1 | 2 | 3 | 4,
          isFuture: false,
          isToday: c === 52 && r === 0,
          timeSpentSeconds: count > 0 ? 60 : 0,
          wordsTyped: count > 0 ? 50 : 0,
          bestWpm: isFirst ? 95 : isSecond ? 80 : 0,
          avgWpm: isFirst ? 82 : isSecond ? 74 : 0,
          avgAccuracy: count > 0 ? 98.5 : 0,
        };
      }),
    );

    return {
      columns,
      months: [
        { label: "Jan", colIndex: 0 },
        { label: "Feb", colIndex: 4 },
        { label: "Mar", colIndex: 8 },
      ],
      levelThresholds: computeActivityLevelThresholds(maxDaily),
      stats: {
        totalTests,
        activeDays: 2,
        maxDaily,
        busiestDate: "2026-01-01",
        peakWpm: 95,
        peakWpmDate: "2026-01-01",
        longestStreakDays: 1,
        currentStreakDays: 0,
        totalTimeSeconds: 120,
        totalWords: 100,
      },
      totalTests,
      maxDaily,
    };
  };

  it("renders header with tests count, mode scope, and less/more legend without 12M AI-slop badge or horizontal scrollbar", () => {
    const gridData = createMockGridData(7774);
    const { container } = render(ActivityHeatmap, {
      props: { gridData, selectedMode: "time" },
    });

    expect(container.textContent).toContain("7774 tests last 12 months");
    expect(container.textContent).toContain("Time");

    const allText = container.textContent ?? "";
    expect(allText).not.toContain("12M");
    expect(allText.toLowerCase()).toContain("less");
    expect(allText.toLowerCase()).toContain("more");
    expect(container.querySelector(".overflow-x-auto")).toBeNull();
  });

  it("renders 53 columns and 7 rows using semantic tokens without border or hardcoded hex slop", () => {
    const gridData = createMockGridData();
    const { container } = render(ActivityHeatmap, { props: { gridData } });

    const grid = container.querySelector('[role="grid"]');
    expect(grid).not.toBeNull();

    const rows = container.querySelectorAll('[role="row"]');
    expect(rows.length).toBe(53);

    const cells = container.querySelectorAll('[role="gridcell"]');
    expect(cells.length).toBe(53 * 7);

    const firstCell = cells[0];
    expect(firstCell).toBeDefined();
    expect(firstCell?.className).toContain("bg-tt-heatmap-4");
    expect(firstCell?.className).not.toContain("#");
    expect(firstCell?.className).not.toContain("border");
    expect(firstCell?.className).not.toContain("shadow");
  });

  it("renders consistent 3-letter weekday indicators (Mon, Wed, Fri) and lowercase month labels", () => {
    const gridData = createMockGridData();
    const { container } = render(ActivityHeatmap, { props: { gridData } });

    expect(container.textContent).toContain("Mon");
    expect(container.textContent).toContain("Wed");
    expect(container.textContent).toContain("Fri");

    expect(container.textContent).toContain("jan");
    expect(container.textContent).toContain("feb");
    expect(container.textContent).toContain("mar");
  });

  it("renders 5 level legend squares with explicit test-count range tooltips", () => {
    const gridData = createMockGridData(7, 12);
    const { container } = render(ActivityHeatmap, { props: { gridData } });

    expect(container.querySelector('[title="Level 0: 0 tests"]')).not.toBeNull();
    expect(container.querySelector('[title="Level 1: 1–3 tests"]')).not.toBeNull();
    expect(container.querySelector('[title="Level 2: 4–6 tests"]')).not.toBeNull();
    expect(container.querySelector('[title="Level 3: 7–9 tests"]')).not.toBeNull();
    expect(container.querySelector('[title="Level 4: 10–12 tests"]')).not.toBeNull();
  });

  it("renders unambiguous 12-month summary strip with accurate CPM speed conversion", () => {
    const gridData = createMockGridData(7, 5);
    const { container } = render(ActivityHeatmap, {
      props: {
        gridData,
        speedUnit: "cpm",
        formatSpeed: (wpm: number) => String(Math.round(wpm * 5)),
      },
    });

    const text = container.textContent ?? "";
    expect(text).toContain("Active Days");
    expect(text).toContain("Busiest Day");
    expect(text).toContain("5 tests");
    expect(text).toContain("Peak Speed (12m)");
    expect(text).toContain("475 CPM");
    expect(text).toContain("Best Streak (12m)");
  });

  it("mounts floating tooltip on-demand with CPM conversion and Day Best / Day Avg breakdown", async () => {
    const gridData = createMockGridData(7, 5);
    const { container } = render(ActivityHeatmap, {
      props: {
        gridData,
        speedUnit: "cpm",
        formatSpeed: (wpm: number) => String(Math.round(wpm * 5)),
      },
    });

    // No tooltip mounted at rest (zero DOM bloat)
    expect(container.querySelector('[role="tooltip"]')).toBeNull();

    const firstCell = container.querySelector('[data-col="0"][data-row="0"]') as HTMLElement;
    expect(firstCell).not.toBeNull();

    await fireEvent.focusIn(firstCell);

    const tooltip = container.querySelector('[role="tooltip"]');
    expect(tooltip).not.toBeNull();
    expect(tooltip?.textContent).toContain("Day Best");
    expect(tooltip?.textContent).toContain("475 CPM");
    expect(tooltip?.textContent).toContain("Day Avg");
    expect(tooltip?.textContent).toContain("410 CPM");
  });

  it("filters partial first month when 13 months exist to yield clean 12-month calendar (nov-oct)", () => {
    const baseGridData = createMockGridData();
    const gridData: ActivityGridData = {
      ...baseGridData,
      months: [
        { label: "Oct", colIndex: 0 },
        { label: "Nov", colIndex: 4 },
        { label: "Dec", colIndex: 8 },
        { label: "Jan", colIndex: 12 },
        { label: "Feb", colIndex: 16 },
        { label: "Mar", colIndex: 20 },
        { label: "Apr", colIndex: 25 },
        { label: "May", colIndex: 29 },
        { label: "Jun", colIndex: 33 },
        { label: "Jul", colIndex: 38 },
        { label: "Aug", colIndex: 42 },
        { label: "Sep", colIndex: 47 },
        { label: "Oct", colIndex: 51 },
      ],
    };

    const { container } = render(ActivityHeatmap, { props: { gridData } });

    expect(container.textContent).toContain("nov");
    expect(container.textContent).toContain("oct");
  });

  it("locks all month labels strictly onto grid row 1 even for tight 3-column gaps", () => {
    const baseGridData = createMockGridData();
    const gridData: ActivityGridData = {
      ...baseGridData,
      months: [
        { label: "Dec", colIndex: 3 },
        { label: "Jan", colIndex: 6 },
        { label: "Feb", colIndex: 9 },
        { label: "Mar", colIndex: 13 },
      ],
    };

    const { container } = render(ActivityHeatmap, { props: { gridData } });
    const monthSpans = container.querySelectorAll("[data-heatmap-months] > span");
    expect(monthSpans.length).toBe(4);
    for (const span of monthSpans) {
      const style = span.getAttribute("style") ?? "";
      expect(style).toContain("grid-row-start: 1");
      expect(style).not.toContain("span 4");
    }
  });

  it("uses singular grammar for 1 test and 1 day streak and neutral inset ring for today", () => {
    const gridData = createMockGridData(1, 1);
    const { container } = render(ActivityHeatmap, { props: { gridData } });

    expect(container.textContent).toContain("1 test last 12 months");
    expect(container.textContent).toContain("1 day");
    expect(container.textContent).not.toContain("1 days");

    const todayCell = container.querySelector('[data-col="52"][data-row="0"]');
    expect(todayCell?.className).toContain("ring-tt-text/45");
    expect(todayCell?.className).not.toContain("ring-tt-primary/80");
  });
});

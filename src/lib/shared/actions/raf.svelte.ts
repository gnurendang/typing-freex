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

export function useRaf(callback: (timestamp: number) => void) {
  let rafId: number | null = null;
  let isRunning = false;

  const loop = (timestamp: number) => {
    if (!isRunning) return;
    callback(timestamp);
    if (isRunning) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const start = () => {
    if (isRunning) return;
    isRunning = true;
    rafId = requestAnimationFrame(loop);
  };

  const stop = () => {
    isRunning = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  return { start, stop };
}

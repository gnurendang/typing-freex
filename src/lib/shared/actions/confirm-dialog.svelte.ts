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

/**
 * Svelte 5 Runes state helper for confirm dialogs
 */
export function createConfirmDialog<T = unknown>() {
  let isOpen = $state(false);
  let item = $state<T | null>(null);

  function open(targetItem?: T) {
    item = targetItem !== undefined ? targetItem : null;
    isOpen = true;
  }

  function close() {
    isOpen = false;
    item = null;
  }

  return {
    get isOpen() {
      return isOpen;
    },
    set isOpen(v: boolean) {
      isOpen = v;
    },
    get item() {
      return item;
    },
    set item(v: T | null) {
      item = v;
    },
    open,
    close,
  };
}

export const useConfirmDialog = createConfirmDialog;


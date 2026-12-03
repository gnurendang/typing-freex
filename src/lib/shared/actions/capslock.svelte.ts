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

class CapsLockState {
  capsLock = $state<boolean>(false);

  checkModifier = (e: KeyboardEvent | MouseEvent) => {
    if (typeof e.getModifierState === 'function') {
      this.capsLock = e.getModifierState('CapsLock');
    }
  };

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.checkModifier);
      window.addEventListener('keyup', this.checkModifier);
    }
  }
}

const capsLockState = new CapsLockState();

export function useCapsLock() {
  return {
    get isCapsLock() {
      return capsLockState.capsLock;
    },
    checkModifier: capsLockState.checkModifier,
  };
}

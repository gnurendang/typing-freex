/**
 * Typing FreeX — Offline Typing Test Engine
 * Copyright (C) 2026 Typing FreeX Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, version 3 of the License.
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
  private attached = false;

  checkModifier = (e: KeyboardEvent | MouseEvent) => {
    if (typeof e.getModifierState === 'function') {
      this.capsLock = e.getModifierState('CapsLock');
    }
  };

  private handleFocus = () => {
    // FocusEvent lacks getModifierState(); probe next pointer interaction once so stale
    // CapsLock indicators clear immediately after returning from another window.
    if (typeof window !== 'undefined') {
      window.addEventListener('pointermove', this.checkModifier, { once: true });
    }
  };

  constructor() {
    this.attach();
  }

  attach() {
    if (typeof window !== 'undefined' && !this.attached) {
      this.attached = true;
      window.addEventListener('keydown', this.checkModifier);
      window.addEventListener('keyup', this.checkModifier);
      window.addEventListener('focus', this.handleFocus);
    }
  }

  dispose() {
    if (typeof window !== 'undefined' && this.attached) {
      this.attached = false;
      window.removeEventListener('keydown', this.checkModifier);
      window.removeEventListener('keyup', this.checkModifier);
      window.removeEventListener('focus', this.handleFocus);
      window.removeEventListener('pointermove', this.checkModifier);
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
    dispose: () => capsLockState.dispose(),
  };
}

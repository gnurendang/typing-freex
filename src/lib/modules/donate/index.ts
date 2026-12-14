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
 * Public non-UI barrel for the Donate module.
 * Keep `.svelte` components lazily imported from `WindowChromeFrame.svelte`
 * so Initial JS bundle impact remains 0 KB.
 */

export * from './types/donate-ui.types.js';
export {
  DONATE_GUIDE_STEPS,
  DONATE_HERO_MODEL,
  DONATE_TRUST_FOOTER_MODEL,
  buildDonateDialogViewModel,
} from './logic/donate-presenter.js';

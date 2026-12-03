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
 * Shared TypeScript type definitions for event handler props
 * 
 * These types enforce Svelte 5 compliant lowercase event handler naming.
 * Use these types in component prop interfaces to ensure compile-time safety.
 * 
 * @see https://svelte.dev/docs/svelte/event-handling
 */

/**
 * Standard event handler prop type for mouse events
 * 
 * @example
 * ```typescript
 * interface ButtonProps {
 *   onclick?: MouseEventHandler;
 * }
 * ```
 */
export type MouseEventHandler = (event: MouseEvent) => void;

/**
 * Standard event handler prop type for keyboard events
 * 
 * @example
 * ```typescript
 * interface InputProps {
 *   onkeydown?: KeyboardEventHandler;
 * }
 * ```
 */
export type KeyboardEventHandler = (event: KeyboardEvent) => void;

/**
 * Combined event handler for components that handle both click and keyboard events
 * 
 * Useful for button-like components that respond to both mouse clicks
 * and keyboard navigation (Enter/Space keys).
 * 
 * @example
 * ```typescript
 * interface InteractiveProps {
 *   onclick?: ClickKeyEventHandler;
 * }
 * ```
 */
export type ClickKeyEventHandler = (event: MouseEvent | KeyboardEvent) => void;

/**
 * Standard event handler prop type for focus events
 */
export type FocusEventHandler = (event: FocusEvent) => void;

/**
 * Standard event handler prop type for input events
 */
export type InputEventHandler = (event: Event) => void;

/**
 * Standard event handler prop type for change events
 */
export type ChangeEventHandler = (event: Event) => void;

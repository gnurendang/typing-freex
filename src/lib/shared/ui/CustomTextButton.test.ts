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

import { describe, it, expect } from 'vitest';
import type { ClickKeyEventHandler } from '../types/event-handlers.js';

/**
 * Basic type checking tests for CustomTextButton component props
 * These tests verify that the TypeScript interfaces compile correctly
 */

describe('CustomTextButton Types', () => {
	it('should accept valid ClickKeyEventHandler type', () => {
		const validHandler: ClickKeyEventHandler = (event: MouseEvent | KeyboardEvent) => {
			expect(event).toBeDefined();
		};

		expect(typeof validHandler).toBe('function');
	});

	it('should allow undefined onclick prop', () => {
		const undefinedHandler: ClickKeyEventHandler | undefined = undefined;
		expect(undefinedHandler).toBeUndefined();
	});

	it('should correctly type MouseEvent in handler', () => {
		const handler: ClickKeyEventHandler = (event) => {
			if (event instanceof MouseEvent) {
				expect(event.type).toBeDefined();
				expect(event.clientX).toBeDefined();
			}
		};

		const mockMouseEvent = new MouseEvent('click');
		handler(mockMouseEvent);
	});

	it('should correctly type KeyboardEvent in handler', () => {
		const handler: ClickKeyEventHandler = (event) => {
			if (event instanceof KeyboardEvent) {
				expect(event.type).toBeDefined();
				expect(event.key).toBeDefined();
			}
		};

		const mockKeyboardEvent = new KeyboardEvent('keydown', { key: 'Enter' });
		handler(mockKeyboardEvent);
	});
});

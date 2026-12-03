#!/usr/bin/env node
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
 * Enforces the use of PNPM as the package manager for Typing FreeX.
 * Per PRD Constraint C-02: PNPM only.
 */

const userAgent = process.env.npm_config_user_agent || '';

if (!userAgent.startsWith('pnpm/')) {
  console.error('\x1b[31m%s\x1b[0m', '══════════════════════════════════════════════════════════════════════');
  console.error('\x1b[31m%s\x1b[0m', '  ERROR: This project strictly requires PNPM (Constraint C-02).');
  console.error('\x1b[31m%s\x1b[0m', '  Please run "pnpm install" instead of "npm install" or "yarn".');
  console.error('\x1b[31m%s\x1b[0m', '══════════════════════════════════════════════════════════════════════');
  process.exit(1);
}

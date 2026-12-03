-- Typing FreeX — Offline Typing Test Engine
-- Copyright (C) 2026 Typing FreeX Contributors
--
-- This program is free software: you can redistribute it and/or modify
-- it under the terms of the GNU Affero General Public License as published by
-- the Free Software Foundation, either version 3 of the License, or
-- (at your option) any later version.
--
-- This program is distributed in the hope that it will be useful,
-- but WITHOUT ANY WARRANTY; without even the implied warranty of
-- MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
-- GNU Affero General Public License for more details.
--
-- You should have received a copy of the GNU Affero General Public License
-- along with this program.  If not, see <https://www.gnu.org/licenses/>.

-- Typing FreeX Profile Database — Migration 0004: Purge Legacy Raw Speed Missions
-- Removes deprecated Raw WPM gamification rows and showcase pins so achievements
-- and advancements strictly reflect pure Net WPM/CPM performance.

DELETE FROM achievements WHERE achievement_id = 'raw_speed_tier';
DELETE FROM advancements WHERE advancement_id = 'raw_power';
DELETE FROM trophy_showcase WHERE item_id IN ('raw_speed_tier', 'raw_power');

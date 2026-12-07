<!--
  Typing FreeX — Offline Typing Test Engine
  Copyright (C) 2026 Typing FreeX Contributors

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU Affero General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.

  This program is distributed in the hope that it will be useful,
  but WITHOUT ANY WARRANTY; without even the implied warranty of
  MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
  GNU Affero General Public License for more details.

  You should have received a copy of the GNU Affero General Public License
  along with this program.  If not, see <https://www.gnu.org/licenses/>.
-->

<script lang="ts">
  /**
   * Stage 4b — Quiet Console Control Legend Footer (`ModeSelectFooter.svelte`).
   * Pure $props() presentation component with >= 0.8125rem (13px) typography
   * and right-side safe clearance for the floating ThemeFab.
   */

  interface Props {
    navHint: string;
  }

  let { navHint }: Props = $props();
</script>

<footer class="mode-footer" aria-hidden="true">
  <p class="mode-footer__hint">{navHint}</p>
</footer>

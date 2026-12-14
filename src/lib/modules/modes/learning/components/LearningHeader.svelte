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
   * Thin Classic-Parity Learning Header Facade (`h-11` / 44px locked single-row chrome).
   * Delegates Browse vs Active Arena toolbars to isolated pure-$props() components while
   * preserving distraction-free auto-dim/blur (`shouldDimLearningHeader`) during Arena focus.
   */
  import type { SelectOption } from "#lib/shared/ui/index.js";
  import {
    resolveDisplayedActiveTab,
    type LearningHeaderMode,
    type LearningNavLayoutMode,
    type LearningSubTab,
  } from "../logic/learning-nav-presenter.js";
  import LearningBrowseToolbar from "./navigation/LearningBrowseToolbar.svelte";
  import LearningArenaToolbar from "./navigation/LearningArenaToolbar.svelte";

  interface Props {
    activeTab: LearningSubTab;
    isInArena: boolean;
    headerMode?: LearningHeaderMode;
    layoutMode?: LearningNavLayoutMode;
    isDimmed?: boolean;
    freeExploreEnabled: boolean;
    earnedStars: number;
    maxStars: number;
    completionPct: number;
    certificateCount: number;
    arenaTitle?: string | null;
    arenaStageLabel?: string | null;
    arenaSupportsLanguage?: boolean;
    arenaShowUniversalBadge?: boolean;
    arenaLanguageMenuHeader?: string;
    arenaLanguage?: string;
    languageOptions?: SelectOption[];
    soundEnabled?: boolean;
    onback: () => void;
    ontabchange: (tab: LearningSubTab) => void;
    onarenalanguagechange?: (lang: string) => void;
    onrestart?: () => void;
    ontogglesound?: () => void;
    onopensettings?: () => void;
    onopenshortcuts?: () => void;
  }

  let {
    activeTab,
    isInArena,
    headerMode,
    layoutMode = "toolbar",
    isDimmed = false,
    freeExploreEnabled,
    earnedStars,
    maxStars,
    completionPct,
    certificateCount,
    arenaTitle = null,
    arenaStageLabel = null,
    arenaSupportsLanguage = false,
    arenaShowUniversalBadge = false,
    arenaLanguageMenuHeader,
    arenaLanguage = "en",
    languageOptions = [],
    soundEnabled = true,
    onback,
    ontabchange,
    onarenalanguagechange,
    onrestart,
    ontogglesound,
    onopensettings,
    onopenshortcuts,
  }: Props = $props();

  let isArenaLangMenuOpen = $state(false);

  const resolvedMode = $derived<LearningHeaderMode>(
    headerMode ?? (isInArena ? "arena_active" : "browse"),
  );
  const displayedTab = $derived(
    resolveDisplayedActiveTab(activeTab, isInArena),
  );
  const effectiveDimmed = $derived(
    resolvedMode === "arena_active" && isDimmed && !isArenaLangMenuOpen,
  );
</script>

<header
  data-header-dimmed={effectiveDimmed ? "true" : "false"}
  data-header-mode={resolvedMode}
  class={[
    "relative z-30 w-full h-11 border-b border-[var(--tt-glass-border)] bg-[var(--tt-glass-bg)] shadow-glass flex items-center px-3.5 select-none shrink-0 pointer-events-auto touch-auto [contain:layout_style] motion-safe:transition-[opacity,filter] duration-200",
    effectiveDimmed
      ? "opacity-20 blur-[1.5px] hover:opacity-100 hover:blur-none focus-within:opacity-100 focus-within:blur-none"
      : "opacity-100 blur-none",
  ].join(" ")}
  style="isolation: isolate; transform: translateZ(0);"
>
  {#if resolvedMode === "arena_active"}
    <LearningArenaToolbar
      {arenaTitle}
      {arenaStageLabel}
      {arenaSupportsLanguage}
      {arenaShowUniversalBadge}
      {arenaLanguageMenuHeader}
      {arenaLanguage}
      {languageOptions}
      {soundEnabled}
      {onback}
      {onarenalanguagechange}
      onlangmenuopenchange={(open) => {
        isArenaLangMenuOpen = open;
      }}
      {onrestart}
      {ontogglesound}
      {onopensettings}
      {onopenshortcuts}
    />
  {:else}
    <LearningBrowseToolbar
      {displayedTab}
      {layoutMode}
      {freeExploreEnabled}
      {earnedStars}
      {maxStars}
      {completionPct}
      {certificateCount}
      {ontabchange}
      {onback}
      {onopenshortcuts}
    />
  {/if}
</header>

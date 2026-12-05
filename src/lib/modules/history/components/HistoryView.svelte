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
  import { onMount } from "svelte";
  import { goto } from "$app/navigation";
  import { useI18n } from "#lib/shared/stores/i18n.svelte.js";
  import { resultApi, type ResultSummaryDto } from "@/core/ipc";
  import {
    ClockCounterClockwise,
    Trash,
    ArrowRight,
    Keyboard,
    Calendar,
    SlidersHorizontal,
  } from "phosphor-svelte";
  import {
    AppPage,
    AppCard,
    AppSelect,
    AppConfirmDialog,
    AppButton,
    AppSegmented,
    AppSegmentedButton,
    AppPagination,
  } from "#lib/shared/ui/index.js";
  import { createConfirmDialog } from "#lib/shared/actions/confirm-dialog.svelte.js";
  import { useSettingsStore } from "#lib/modules/settings/stores/settings.store.svelte.js";
  import { toUnit } from "@/core/typing-engine";
  import { formatModeBadge } from "#lib/shared/utils/index.js";
  import { formatHistoryTimestamp } from "#lib/shared/utils/date-format.js";
  import { getLanguageDisplayName } from "@/core/text-tools";
  import { emitAnalyticsInvalidated } from "#lib/modules/analytics/logic/analytics-events.js";
  import { buildSaveFilterViewModel } from "../logic/save-filter.logic.js";
  import HistorySaveFilterNotice from "./HistorySaveFilterNotice.svelte";
  import HistorySaveFilterDialog from "./HistorySaveFilterDialog.svelte";

  const { t } = useI18n();
  const settingsStore = useSettingsStore();

  let results = $state.raw<ResultSummaryDto[]>([]);
  let isLoading = $state(true);
  let loadError = $state<string | null>(null);
  let loadSeq = 0;
  let selectedMode = $state<string>("all");
  let sortBy = $state<string>("newest");

  const deleteConfirm = createConfirmDialog<string>();

  const speedUnit = $derived(settingsStore.speedUnit);
  const filterEnabled = $derived(settingsStore.historyFilterEnabled);
  const minSpeed = $derived(settingsStore.historyFilterMinSpeed);
  const minAccuracy = $derived(settingsStore.historyFilterMinAccuracy);

  let isFilterModalOpen = $state(false);

  const filterViewModel = $derived.by(() =>
    buildSaveFilterViewModel(
      {
        enabled: filterEnabled,
        minSpeedWpm: minSpeed,
        minAccuracy,
        speedUnit,
      },
      t,
    ),
  );

  function handleToggleFilter(enabled: boolean) {
    settingsStore.historyFilterEnabled = enabled;
  }

  function handleSpeedChange(wpm: number) {
    settingsStore.historyFilterMinSpeed = wpm;
  }

  function handleAccuracyChange(accuracy: number) {
    settingsStore.historyFilterMinAccuracy = accuracy;
  }

  function getDisplaySpeed(wpm: number): number {
    return Math.round(toUnit(wpm, speedUnit));
  }

  const modeOptions = $derived([
    { value: "all", label: t("history.allModes") },
    { value: "time", label: t("arena.modeTime") },
    { value: "words", label: t("arena.modeWords") },
    { value: "quote", label: t("arena.modeQuote") },
    { value: "tech", label: t("arena.modeTech") },
    { value: "custom", label: t("arena.modeCustom") },
  ]);

  const sortOptions = $derived([
    { value: "newest", label: t("history.sortNewest") },
    { value: "oldest", label: t("history.sortOldest") },
    { value: "speed", label: t("history.sortSpeed") },
    { value: "accuracy", label: t("history.sortAccuracy") },
  ]);

  const sortedResults = $derived.by(() => {
    const list = [...results];
    if (sortBy === "newest") {
      return list.sort((a, b) =>
        b.completed_at < a.completed_at ? -1 : b.completed_at > a.completed_at ? 1 : 0
      );
    } else if (sortBy === "oldest") {
      return list.sort((a, b) =>
        a.completed_at < b.completed_at ? -1 : a.completed_at > b.completed_at ? 1 : 0
      );
    } else if (sortBy === "speed") {
      return list.sort((a, b) => b.wpm - a.wpm);
    } else if (sortBy === "accuracy") {
      return list.sort((a, b) => b.accuracy - a.accuracy);
    }
    return list;
  });

  let currentPage = $state(1);
  let pageSize = $state(10);

  const maxPage = $derived(Math.max(1, Math.ceil(sortedResults.length / pageSize)));

  const paginatedResults = $derived.by(() => {
    const page = Math.min(currentPage, maxPage);
    const start = (page - 1) * pageSize;
    return sortedResults.slice(start, start + pageSize);
  });

  async function loadHistory() {
    const seq = ++loadSeq;
    isLoading = true;
    loadError = null;
    try {
      const filter = selectedMode === "all" ? undefined : selectedMode;
      const fetched = await resultApi.list(100, 0, filter);
      if (seq !== loadSeq) return;
      results = fetched;
    } catch (err) {
      if (seq !== loadSeq) return;
      console.warn("Failed to load results history:", err);
      loadError = err instanceof Error ? err.message : String(err);
      results = [];
    } finally {
      if (seq === loadSeq) {
        isLoading = false;
      }
    }
  }

  function requestDelete(uuid: string, event: Event) {
    event.stopPropagation();
    deleteConfirm.open(uuid);
  }

  async function handleConfirmDelete() {
    if (!deleteConfirm.item) return;
    const uuid = deleteConfirm.item;
    try {
      await resultApi.delete([uuid]);
      results = results.filter((r) => r.uuid !== uuid);
      emitAnalyticsInvalidated("result-deleted");
      if (currentPage > maxPage) {
        currentPage = maxPage;
      }
    } catch (err) {
      console.error("Failed to delete result:", err);
    } finally {
      deleteConfirm.close();
    }
  }

  function formatDate(isoString: string): string {
    return formatHistoryTimestamp(isoString);
  }

  async function goToArena() {
    try {
      await goto("/");
    } catch {
      window.location.href = "/";
    }
  }

  onMount(() => {
    void settingsStore.loadSettings();
    loadHistory();
  });
</script>

<AppPage maxWidth="max-w-5xl" class="select-none animate-fade-in">
  <!-- Header (2-Tier Masthead + Control Bar) -->
  <header class="flex flex-col gap-4 border-b border-tt-separator/50 pb-4">
    <!-- Tier 1: Masthead & Save Filter Trigger -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="min-w-0">
        <h1 class="text-2xl font-bold tracking-tight flex items-center gap-2.5 text-tt-text">
          <ClockCounterClockwise class="w-6 h-6 text-tt-primary shrink-0" aria-hidden="true" />
          <span>{t("nav.history")}</span>
        </h1>
        <p class="text-sm text-tt-text-secondary mt-1 font-normal max-w-[65ch]">
          {t("history.subtitle")}
        </p>
      </div>

      <AppButton
        variant={filterEnabled ? "tonal" : "outline"}
        class={[
          "min-h-[44px] px-4 text-sm font-medium shrink-0 self-start sm:self-auto",
          filterEnabled ? "border-tt-primary/60 text-tt-text" : "text-tt-text-secondary hover:text-tt-text",
        ].join(" ")}
        aria-pressed={filterEnabled}
        onclick={() => (isFilterModalOpen = true)}
        title={t("history.filterButtonTitle")}
      >
        <SlidersHorizontal
          class={["w-4 h-4 shrink-0", filterEnabled ? "text-tt-primary" : ""].filter(Boolean).join(" ")}
          aria-hidden="true"
        />
        <span>{filterViewModel.triggerLabel}</span>
      </AppButton>
    </div>

    <!-- Tier 2: Mode Segmented & Sort Control Bar -->
    <div class="flex flex-wrap items-center justify-between gap-3">
      <!-- Desktop Mode Segmented Buttons -->
      <AppSegmented
        rounded
        strong
        class="hidden sm:inline-flex shrink-0"
      >
        {#each modeOptions as opt (opt.value)}
          <AppSegmentedButton
            active={selectedMode === opt.value}
            class="whitespace-nowrap px-3.5"
            onclick={() => {
              selectedMode = opt.value;
              currentPage = 1;
              loadHistory();
            }}
          >
            {opt.label}
          </AppSegmentedButton>
        {/each}
      </AppSegmented>

      <!-- Mobile Mode Dropdown -->
      <div class="sm:hidden flex-1 min-w-[140px]">
        <AppSelect
          bind:modelValue={selectedMode}
          options={modeOptions}
          size="md"
          class="w-full"
          onchange={() => {
            currentPage = 1;
            loadHistory();
          }}
        />
      </div>

      <!-- Sort Control -->
      <div class="flex items-center gap-2.5 shrink-0">
        <span class="text-sm text-tt-text-secondary font-medium shrink-0">
          {t("history.sort")}
        </span>
        <AppSelect
          bind:modelValue={sortBy}
          options={sortOptions}
          size="md"
          align="right"
          class="w-44 shrink-0"
          onchange={() => {
            currentPage = 1;
          }}
        />
      </div>
    </div>
  </header>

  <!-- Active Save Filter Status Strip -->
  {#if filterEnabled}
    <HistorySaveFilterNotice
      summaryText={filterViewModel.activeSummaryText}
      configureLabel={t("history.configureFilter")}
      onconfigure={() => (isFilterModalOpen = true)}
    />
  {/if}

  {#if loadError}
    <div
      class="p-3.5 rounded-xl bg-status-red/10 border border-status-red/30 text-status-red text-xs font-semibold flex items-center justify-between animate-fade-in"
    >
      <span>{t("common.error", { message: loadError })}</span>
    </div>
  {/if}

  <!-- Loading State -->
  {#if isLoading}
    <div class="text-center py-16 text-tt-text-secondary/90 font-medium text-sm">
      <div
        class="inline-block w-6 h-6 border-2 border-tt-primary border-t-transparent rounded-full animate-spin mb-2"
      ></div>
      <div>{t("history.loadingRecords")}</div>
    </div>
  {:else if sortedResults.length === 0}
    <!-- Empty State -->
    <AppCard class="text-center py-16 px-4 space-y-4" padding="p-8">
      <div
        class="w-12 h-12 mx-auto rounded-2xl bg-tt-primary/10 flex items-center justify-center text-tt-primary"
      >
        <Keyboard class="w-6 h-6" />
      </div>
      <div>
        <h3 class="text-base font-bold text-tt-text">{t("history.noHistoryTitle")}</h3>
        <p class="text-xs text-tt-text-secondary/90 mt-1 max-w-sm mx-auto">
          {t("history.noHistoryDesc")}
        </p>
      </div>
      <div>
        <AppButton
          rounded
          class="bg-tt-primary text-white text-xs font-semibold px-4 py-2 inline-flex items-center gap-2 cursor-pointer shadow-xs hover:opacity-95"
          onclick={goToArena}
        >
          {t("history.startTyping")} <ArrowRight class="w-4 h-4" />
        </AppButton>
      </div>
    </AppCard>
  {:else}
    <!-- Results List -->
    <div class="flex flex-col gap-3">
      {#each paginatedResults as item (item.uuid)}
        <AppCard
          padding="p-4 sm:p-5"
          class="transition-[transform,box-shadow,border-color] duration-150 hover:shadow-md hover:border-black/15 dark:hover:border-white/20 hover:-translate-y-0.5"
          style="contain: layout style; content-visibility: auto; contain-intrinsic-size: auto 96px;"
        >
          <div
            class="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <!-- Left: Speed & Mode Info -->
            <div class="flex items-center gap-4 sm:gap-6">
              <div
                class="flex flex-col items-center justify-center min-w-[72px] px-3 py-2 rounded-xl bg-tt-primary/10 text-tt-primary"
              >
                <span
                  class="text-2xl sm:text-3xl font-extrabold tracking-tight tabular-nums"
                >
                  {getDisplaySpeed(item.wpm)}
                </span>
                <span class="text-[10px] font-bold uppercase tracking-wider"
                  >{speedUnit.toUpperCase()}</span
                >
              </div>

              <div class="space-y-1">
                <div class="flex items-center gap-2">
                  <span
                    class="px-2 py-0.5 rounded-md text-[11px] font-bold uppercase bg-tt-surface-2 text-tt-text border border-tt-separator/40"
                  >
                    {formatModeBadge(item.mode, item.mode_variant, t)}
                  </span>
                  {#if item.difficulty === "expert"}
                    <span
                      class="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold font-mono uppercase tracking-wider bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25"
                    >
                      {t("history.expert")}
                    </span>
                  {:else if item.difficulty === "master"}
                    <span
                      class="px-1.5 py-0.5 rounded-md text-[10px] font-extrabold font-mono uppercase tracking-wider bg-red-400/12 text-red-500 dark:text-red-400 border border-red-400/25"
                    >
                      {t("history.master")}
                    </span>
                  {/if}
                  {#if item.mode !== 'custom' && item.language}
                    <span
                      class="px-2 py-0.5 rounded-md text-[11px] font-medium bg-tt-surface-2 text-tt-text-secondary border border-tt-separator/40"
                    >
                      {getLanguageDisplayName(item.language)}
                    </span>
                  {/if}
                  <span
                    class="text-xs text-tt-text-secondary flex items-center gap-1 font-mono"
                  >
                    <Calendar class="w-3.5 h-3.5" />
                    {formatDate(item.completed_at)}
                  </span>
                </div>
                <div
                  class="text-xs text-tt-text-secondary/85 flex items-center gap-4 tabular-nums"
                >
                  <span
                    >{t("history.raw")}: <strong class="text-tt-text font-semibold"
                      >{getDisplaySpeed(item.raw_wpm)}</strong
                    ></span
                  >
                  <span
                    >{t("history.acc")}: <strong class="text-tt-text font-semibold"
                      >{item.accuracy.toFixed(1)}%</strong
                    ></span
                  >
                  {#if item.consistency !== null && item.consistency !== undefined}
                    <span
                      >{t("history.cons")}: <strong class="text-tt-text font-semibold"
                        >{item.consistency.toFixed(1)}%</strong
                      ></span
                    >
                  {/if}
                  <span
                    >{t("history.duration")}: <strong class="text-tt-text font-semibold"
                      >{item.duration_seconds.toFixed(0)}s</strong
                    ></span
                  >
                </div>
              </div>
            </div>

            <!-- Right: Actions -->
            <div
              class="flex items-center justify-end gap-2 border-t sm:border-t-0 border-tt-separator/40 pt-2 sm:pt-0"
            >
              <button
                class="p-2 rounded-xl text-tt-text-secondary hover:text-ios-red hover:bg-ios-red/10 transition-colors cursor-pointer"
                title={t("history.deleteRecordTitle")}
                aria-label={t("history.deleteRecordTitle")}
                onclick={(e) => requestDelete(item.uuid, e)}
              >
                <Trash class="w-4 h-4" />
              </button>
            </div>
          </div>
        </AppCard>
      {/each}

      <!-- AppPagination Control -->
      {#if sortedResults.length > 0}
        <AppPagination
          bind:currentPage
          totalItems={sortedResults.length}
          {pageSize}
        />
      {/if}
    </div>
  {/if}

  <!-- Delete Confirmation Dialog -->
  <AppConfirmDialog
    opened={deleteConfirm.isOpen}
    title={t("common.delete")}
    message={t("analytics.deleteConfirm")}
    onconfirm={handleConfirmDelete}
    oncancel={deleteConfirm.close}
  />

  <!-- History Save Filter Modal Dialog -->
  <HistorySaveFilterDialog
    opened={isFilterModalOpen}
    enabled={filterEnabled}
    minSpeedWpm={minSpeed}
    minAccuracy={minAccuracy}
    viewModel={filterViewModel}
    onclose={() => (isFilterModalOpen = false)}
    ontoggle={handleToggleFilter}
    onspeedchange={handleSpeedChange}
    onaccuracychange={handleAccuracyChange}
  />
</AppPage>

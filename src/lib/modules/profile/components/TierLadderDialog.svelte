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
   * Achievement Tier Progression Ladder Dialog (Stage 5 UNIX Pipeline)
   * Consumes `buildTierLadderRows()` and shared `<TrophyRequirementsList>`.
   * Flat `divide-y` list with single semantic status indicator per row (zero badge soup).
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { AppBadge, AppDialog } from '#lib/shared/ui/index.js';
  import type { AchievementItem } from '../types/profile-ui.types';
  import { buildTrophyCardViewModel } from '../logic/trophy-card-presenter';
  import { buildTierLadderRows } from '../logic/tier-ladder-presenter';
  import TrophyIcon from './TrophyIcon.svelte';
  import TrophyRequirementsList from './TrophyRequirementsList.svelte';
  import { Check, Lock, Star, Target } from 'phosphor-svelte';

  interface Props {
    opened: boolean;
    item: AchievementItem | null;
    onclose: () => void;
  }

  let { opened, item, onclose }: Props = $props();

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const speedUnit = $derived(settingsStore.speedUnit);

  const vm = $derived(item ? buildTrophyCardViewModel(item, speedUnit, t) : null);
  const rows = $derived(item ? buildTierLadderRows(item, speedUnit, t) : []);
</script>

<AppDialog
  {opened}
  size="lg"
  title={t('achievements.tierLadderTitle')}
  showCloseButton={true}
  onbackdropClick={onclose}
>
  {#if item && vm}
    <div class="flex flex-col gap-4 py-1 max-h-[70vh] overflow-y-auto pr-1 [contain:layout_style]">
      <!-- Flat Summary Masthead + Shared Hairline Spec Rows -->
      <div class="flex flex-col gap-3 pb-3 border-b border-tt-separator/40">
        <div class="flex items-start gap-3.5">
          <TrophyIcon
            uniqueId={`ladder-${item.definition.id}`}
            icon={item.definition.icon}
            tier={item.currentTier}
            shape={item.definition.trophyShape}
            category={item.definition.category}
            unlocked={item.isUnlocked}
            size="md"
          />
          <div class="min-w-0 flex-1 flex flex-col gap-0.5">
            <span class="text-[0.8125rem] font-medium text-tt-text-secondary">
              {t(`achievements.group.${item.definition.group}`)}
            </span>
            <span class="text-base font-bold text-tt-text leading-snug">
              {vm.title}
            </span>
            <span class="text-[0.8125rem] font-medium tabular-nums text-tt-text-secondary">
              {t('achievements.progress', {
                current: `${vm.progress.currentFormatted}${vm.progress.unitSuffix}`,
                target: `${vm.progress.targetFormatted}${vm.progress.unitSuffix}`,
              })}
            </span>
          </div>
        </div>

        <TrophyRequirementsList
          difficultyItems={vm.difficultyItems}
          eligibleModesText={vm.eligibleModesText}
          constraintsText={vm.constraintsText}
          hasConstraints={vm.constraintBadges.length > 0}
          compact={true}
        />
      </div>

      <!-- Flat Hairline-Divided Tiers Ladder List -->
      <ul class="divide-y divide-tt-separator/35 border-t border-b border-tt-separator/35 m-0 p-0 list-none">
        {#each rows as row (row.tier)}
          <li
            class="py-3.5 px-3 {row.isNextTarget
              ? 'bg-tt-surface-2/60 border-l-[3px] border-l-tt-primary'
              : row.isUnlocked
                ? 'bg-transparent border-l-[3px] border-l-transparent'
                : 'bg-transparent border-l-[3px] border-l-transparent'}"
          >
            <div class="flex items-start justify-between gap-3 flex-wrap">
              <div class="flex items-center gap-2.5 min-w-0">
                <AppBadge
                  variant="custom"
                  size="md"
                  accentColor={row.tierMeta.accentColor}
                  fillColor={row.tierMeta.fillColor}
                >
                  {#snippet icon()}
                    {#if row.tierMeta.isStarRank}
                      <Star class="w-3 h-3 fill-current" aria-hidden="true" />
                    {/if}
                  {/snippet}
                  {row.badgeText}
                </AppBadge>

                <div class="min-w-0">
                  <span class="block text-[0.8125rem] font-bold text-tt-text leading-snug">
                    {row.label}
                  </span>
                  <span class="block text-[0.8125rem] text-tt-text-secondary tabular-nums">
                    {t('achievements.tierTarget', { target: row.targetFormatted })}
                  </span>
                </div>
              </div>

              <span
                class="shrink-0 inline-flex items-center gap-1.5 text-[0.8125rem] font-semibold {row.statusKind === 'completed'
                  ? 'text-tt-success'
                  : row.statusKind === 'current'
                    ? 'text-tt-text-accent'
                    : 'text-tt-text-secondary'}"
              >
                {#if row.statusKind === 'completed'}
                  <Check class="w-3.5 h-3.5 shrink-0" weight="bold" aria-hidden="true" />
                {:else if row.statusKind === 'current'}
                  <Target class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {:else}
                  <Lock class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                {/if}
                <span>{row.statusLabel}</span>
              </span>
            </div>

            <p class="text-[0.8125rem] text-tt-text-secondary mt-2 leading-relaxed">
              {row.description}
            </p>

            {#if row.isNextTarget}
              <div class="mt-2.5 flex flex-col gap-1.5">
                <div class="flex items-center justify-between text-[0.8125rem] tabular-nums text-tt-text-secondary">
                  <span>{row.currentFormatted} / {row.targetFormatted}</span>
                  <span class="font-semibold">{row.percent}%</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-tt-surface-2 overflow-hidden">
                  <div
                    class="w-full h-full rounded-full bg-tt-primary origin-left motion-safe:transition-transform duration-200"
                    style="transform: scaleX({row.ratio});"
                  ></div>
                </div>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  {#snippet buttonsSlot()}
    <div class="flex items-center justify-end w-full">
      <button
        type="button"
        class="min-h-[44px] px-4 py-2 rounded-xl text-[0.8125rem] font-semibold hover:bg-tt-surface-2 text-tt-text cursor-pointer motion-safe:transition-colors duration-150"
        onclick={onclose}
      >
        {t('common.close')}
      </button>
    </div>
  {/snippet}
</AppDialog>

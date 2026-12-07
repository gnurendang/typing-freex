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
   * Achievement Tier Progression Ladder Dialog (Stage 4 UNIX Pipeline)
   * Flat summary header (`divide-y`), >= 13px typography, zero translucent hex borders,
   * GPU scaleX progress bar, and >= 44px controls.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { AppBadge, AppDialog } from '#lib/shared/ui/index.js';
  import type { AchievementItem } from '../types/profile-ui.types';
  import { buildTrophyCardViewModel } from '../logic/trophy-card-presenter';
  import TrophyIcon from './TrophyIcon.svelte';
  import {
    formatMissionDescription,
    formatTierDisplay,
    getTierMeta,
  } from '@/core/achievements/tier-system';
  import { Check, Crown, Flame, Lock, ShieldCheck, Star } from 'phosphor-svelte';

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
  const currentTier = $derived(item?.currentTier ?? 0);
  const tiers = $derived(item?.definition.tiers ?? []);
  const currentValue = $derived(item?.progress.current_value ?? 0);
  const isSpeed = $derived(Boolean(item?.definition.isSpeedMetric));

  const nextTierDef = $derived.by(() => {
    return tiers.find((td) => td.tier > currentTier) ?? null;
  });

  const displayCurrentValue = $derived(
    isSpeed && speedUnit === 'cpm' ? Math.round(currentValue * 5) : currentValue,
  );
</script>

<AppDialog
  {opened}
  title={t('achievements.tierLadderTitle')}
  showCloseButton={true}
  onbackdropClick={onclose}
>
  {#if item && vm}
    <div class="flex flex-col gap-4 py-1 max-h-[70vh] overflow-y-auto pr-1 [contain:layout_style]">
      <!-- Flat Summary Masthead + Hairline Spec Rows -->
      <div class="flex flex-col gap-3 pb-4 border-b border-tt-separator/40">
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
            <span class="text-base font-bold text-tt-text truncate">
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

        <dl class="divide-y divide-tt-separator/25 border-t border-tt-separator/25 pt-1 m-0">
          <div class="py-2 flex items-center justify-between gap-2 flex-wrap">
            <dt class="text-[0.8125rem] font-medium text-tt-text-secondary">
              {t('achievements.eligibleDifficulties')}
            </dt>
            <dd class="flex items-center gap-1.5 flex-wrap justify-end m-0">
              {#each vm.difficultyItems as diff (diff.key)}
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold leading-tight {diff.badgeClasses}"
                >
                  {#if diff.key === 'normal'}
                    <ShieldCheck class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {:else if diff.key === 'expert'}
                    <Flame class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {:else}
                    <Crown class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  {/if}
                  {diff.label}
                </span>
              {/each}
            </dd>
          </div>

          <div class="py-2 flex items-baseline justify-between gap-3">
            <dt class="text-[0.8125rem] font-medium text-tt-text-secondary shrink-0">
              {t('achievements.eligibleModes')}
            </dt>
            <dd class="text-[0.8125rem] font-medium text-tt-text text-right m-0">
              {vm.eligibleModesText}
            </dd>
          </div>

          {#if vm.constraintBadges.length > 0}
            <div class="py-2 last:pb-0 flex items-baseline justify-between gap-3">
              <dt class="text-[0.8125rem] font-medium text-tt-text-secondary shrink-0">
                {t('achievements.requirementsLabel')}
              </dt>
              <dd class="text-[0.8125rem] font-medium tabular-nums text-tt-text text-right m-0">
                {vm.constraintsText}
              </dd>
            </div>
          {/if}
        </dl>
      </div>

      <!-- Tiers Ladder List -->
      <div class="flex flex-col gap-2.5">
        {#each tiers as tierDef (tierDef.tier)}
          {@const isUnlocked = tierDef.tier <= currentTier}
          {@const isNextTarget = !isUnlocked && nextTierDef !== null && tierDef.tier === nextTierDef.tier}
          {@const tierMeta = getTierMeta(tierDef.tier)}
          {@const tierDisplay = formatTierDisplay(tierDef.tier, t)}
          {@const tierTarget = isSpeed && speedUnit === 'cpm' ? tierDef.target * 5 : tierDef.target}
          {@const tierRatio = tierDef.target > 0 ? Math.min(1, Math.max(0, currentValue / tierDef.target)) : 0}
          {@const tierPercent = Math.round(tierRatio * 100)}
          {@const tierDesc = formatMissionDescription(t(tierDef.descKey), speedUnit)}

          <div
            class="p-3.5 rounded-xl border motion-safe:transition-colors duration-150 {isUnlocked
              ? 'bg-tt-surface border-tt-separator/55'
              : isNextTarget
                ? 'bg-tt-surface-2/65 border-tt-primary'
                : 'bg-tt-surface/50 border-tt-separator/30 opacity-75'}"
          >
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <AppBadge
                  variant="custom"
                  size="md"
                  accentColor={tierMeta.accentColor}
                  fillColor={tierMeta.fillColor}
                >
                  {#snippet icon()}
                    {#if tierMeta.isStarRank}
                      <Star class="w-3 h-3 fill-current" aria-hidden="true" />
                    {/if}
                  {/snippet}
                  {tierDisplay.badge}
                </AppBadge>

                <div class="min-w-0">
                  <span class="block text-[0.8125rem] font-bold text-tt-text truncate">
                    {t(tierDef.labelKey)}
                  </span>
                  <span class="block text-[0.8125rem] text-tt-text-secondary tabular-nums">
                    {t('achievements.tierTarget', {
                      target: isSpeed
                        ? `${tierTarget.toLocaleString()} ${speedUnit.toUpperCase()}`
                        : tierTarget.toLocaleString(),
                    })}
                  </span>
                </div>
              </div>

              <div class="shrink-0 flex items-center gap-1">
                {#if isUnlocked}
                  <AppBadge variant="success" size="md">
                    {#snippet icon()}
                      <Check class="w-3 h-3" aria-hidden="true" />
                    {/snippet}
                    {t('achievements.tierStatusCompleted')}
                  </AppBadge>
                {:else if isNextTarget}
                  <AppBadge variant="primary" size="md">
                    {t('achievements.tierStatusCurrent')}
                  </AppBadge>
                {:else}
                  <AppBadge variant="muted" size="md">
                    {#snippet icon()}
                      <Lock class="w-3 h-3" aria-hidden="true" />
                    {/snippet}
                    {t('achievements.tierStatusLocked')}
                  </AppBadge>
                {/if}
              </div>
            </div>

            <p class="text-[0.8125rem] text-tt-text-secondary mt-2 leading-relaxed">
              {tierDesc}
            </p>

            {#if isNextTarget}
              <div class="mt-2.5 flex flex-col gap-1.5">
                <div class="flex items-center justify-between text-[0.8125rem] tabular-nums text-tt-text-secondary">
                  <span>{displayCurrentValue.toLocaleString()} / {tierTarget.toLocaleString()}</span>
                  <span class="font-semibold">{tierPercent}%</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-tt-surface-2 overflow-hidden">
                  <div
                    class="w-full h-full rounded-full bg-tt-primary origin-left motion-safe:transition-transform duration-200"
                    style="transform: scaleX({tierRatio});"
                  ></div>
                </div>
              </div>
            {/if}
          </div>
        {/each}
      </div>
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

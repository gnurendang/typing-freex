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
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { AppDialog, AppBadge } from '#lib/shared/ui/index.js';
  import type { AchievementItem } from '../stores/achievement.store.svelte';
  import { buildTrophyCardViewModel } from '../logic/trophy-card-presenter';
  import TrophyIcon from './TrophyIcon.svelte';
  import {
    getTierMeta,
    formatTierDisplay,
    formatMissionDescription,
  } from '@/core/achievements/tier-system';
  import { Check, Lock, Star, Flame, Crown, ShieldCheck } from 'phosphor-svelte';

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

<AppDialog {opened} title={t('achievements.tierLadderTitle')} onbackdropClick={onclose}>
  {#if item && vm}
    <div class="space-y-4 py-2 max-h-[70vh] overflow-y-auto pr-1 [contain:layout_style]">
      <!-- Header Summary -->
      <div class="flex items-start gap-3.5 p-3.5 rounded-2xl bg-tt-surface-2/70 border border-tt-separator/40">
        <TrophyIcon
          uniqueId={`ladder-${item.definition.id}`}
          icon={item.definition.icon}
          tier={item.currentTier}
          shape={item.definition.trophyShape}
          category={item.definition.category}
          unlocked={item.isUnlocked}
          size="md"
        />
        <div class="min-w-0 flex-1 space-y-1.5">
          <span class="block text-3xs font-bold uppercase tracking-wider text-tt-text-secondary">
            {t(`achievements.group.${item.definition.group}`)}
          </span>
          <span class="block text-sm font-bold text-tt-text truncate">
            {vm.title}
          </span>
          <span class="block text-2xs font-mono text-tt-text-secondary">
            {t('achievements.progress', {
              current: `${vm.progress.currentFormatted}${vm.progress.unitSuffix}`,
              target: `${vm.progress.targetFormatted}${vm.progress.unitSuffix}`,
            })}
          </span>

          <!-- Difficulty & Modes Summary -->
          <div class="rounded-xl bg-tt-surface/75 dark:bg-tt-surface/65 border border-tt-separator/35 p-2 space-y-1.5 mt-1">
            <div class="space-y-1">
              <div class="flex items-center justify-between gap-2">
                <span class="text-3xs font-bold text-tt-text-secondary uppercase tracking-wider leading-none">
                  {t('achievements.eligibleDifficulties')}
                </span>
                <span
                  class="text-3xs font-semibold leading-none {vm.difficultyScopeKind === 'master_only'
                    ? 'text-tt-diff-master-fg'
                    : vm.difficultyScopeKind === 'expert_only' || vm.difficultyScopeKind === 'hardcore'
                      ? 'text-tt-diff-expert-fg'
                      : 'text-tt-text-secondary'}"
                >
                  {vm.difficultyScopeLabel}
                </span>
              </div>
              <div class="flex items-center gap-1 flex-wrap">
                {#each vm.difficultyItems as diff (diff.key)}
                  <span
                    class="inline-flex items-center gap-1 h-[22px] text-3xs font-bold px-2 rounded-md border leading-none {diff.badgeClasses}"
                  >
                    {#if diff.key === 'normal'}
                      <ShieldCheck class="w-3 h-3 shrink-0" />
                    {:else if diff.key === 'expert'}
                      <Flame class="w-3 h-3 shrink-0" />
                    {:else}
                      <Crown class="w-3 h-3 shrink-0" />
                    {/if}
                    {diff.label}
                  </span>
                {/each}
              </div>
            </div>

            <div class="space-y-1 pt-1.5 border-t border-tt-separator/25">
              <span class="block text-3xs font-bold text-tt-text-secondary uppercase tracking-wider leading-none">
                {t('achievements.eligibleModes')}
              </span>
              <div class="flex items-center gap-1 flex-wrap">
                {#each vm.modeItems as mode (mode.key)}
                  <span class="inline-flex items-center h-[21px] text-3xs font-medium px-2 rounded-md bg-tt-surface-elevated/90 dark:bg-tt-surface-2/80 text-tt-text/90 border border-tt-separator/40 leading-none">
                    {mode.label}
                  </span>
                {/each}
              </div>
            </div>

            {#if vm.constraintBadges.length > 0}
              <div class="space-y-1 pt-1.5 border-t border-tt-separator/25">
                <span class="block text-3xs font-bold text-tt-text-secondary uppercase tracking-wider leading-none">
                  {t('achievements.requirementsLabel')}
                </span>
                <div class="flex items-center gap-1 flex-wrap">
                  {#each vm.constraintBadges as badge (badge.key)}
                    <span class="inline-flex items-center h-[21px] text-3xs font-mono font-semibold px-2 rounded-md bg-tt-surface-elevated/90 dark:bg-tt-surface-2/80 text-tt-text border border-tt-separator/45 leading-none">
                      {badge.label}
                    </span>
                  {/each}
                </div>
              </div>
            {/if}
          </div>
        </div>
      </div>

      <!-- Tiers Ladder List -->
      <div class="space-y-2">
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
            class="p-3 rounded-xl border transition-colors {isUnlocked
              ? 'bg-tt-surface-elevated/90 border-tt-separator/60'
              : isNextTarget
                ? 'bg-tt-primary/5 border-tt-primary/50 shadow-xs'
                : 'bg-tt-surface-2/30 border-tt-separator/20 opacity-65'}"
            style={isUnlocked
              ? `border-color: ${tierMeta.accentColor}33;`
              : isNextTarget
                ? `border-color: ${tierMeta.accentColor}80;`
                : undefined}
          >
            <div class="flex items-start justify-between gap-3">
              <div class="flex items-center gap-2.5 min-w-0">
                <AppBadge
                  variant="custom"
                  size="sm"
                  accentColor={tierMeta.accentColor}
                  fillColor={tierMeta.fillColor}
                >
                  {#snippet icon()}
                    {#if tierMeta.isStarRank}
                      <Star class="w-3 h-3 fill-current" />
                    {/if}
                  {/snippet}
                  {tierDisplay.badge}
                </AppBadge>

                <div class="min-w-0">
                  <span class="block text-xs font-bold text-tt-text truncate">
                    {t(tierDef.labelKey)}
                  </span>
                  <span class="block text-3xs text-tt-text-secondary font-mono">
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
                  <AppBadge variant="success" size="sm">
                    {#snippet icon()}
                      <Check class="w-3 h-3" />
                    {/snippet}
                    {t('achievements.tierStatusCompleted')}
                  </AppBadge>
                {:else if isNextTarget}
                  <AppBadge variant="primary" size="sm">
                    {t('achievements.tierStatusCurrent')}
                  </AppBadge>
                {:else}
                  <AppBadge variant="muted" size="sm">
                    {#snippet icon()}
                      <Lock class="w-3 h-3" />
                    {/snippet}
                    {t('achievements.tierStatusLocked')}
                  </AppBadge>
                {/if}
              </div>
            </div>

            <p class="text-3xs text-tt-text-secondary mt-1.5 leading-relaxed">
              {tierDesc}
            </p>

            {#if isNextTarget}
              <div class="mt-2 space-y-1">
                <div class="flex items-center justify-between text-3xs font-mono text-tt-text-secondary">
                  <span>{displayCurrentValue.toLocaleString()} / {tierTarget.toLocaleString()}</span>
                  <span>{tierPercent}%</span>
                </div>
                <div class="w-full h-1.5 rounded-full bg-tt-surface-2 overflow-hidden">
                  <div
                    class="w-full h-full rounded-full bg-tt-primary origin-left transition-transform duration-300"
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
    <div class="flex items-center justify-end p-2 w-full">
      <button
        type="button"
        class="px-4 py-2 rounded-xl text-xs font-semibold hover:bg-tt-surface-2 text-tt-text cursor-pointer transition-colors"
        onclick={onclose}
      >
        {t('common.cancel')}
      </button>
    </div>
  {/snippet}
</AppDialog>

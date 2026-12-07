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
   * Showcase Picker Dialog (Stage 4 UNIX Pipeline)
   * Lets user assign or unpin an unlocked trophy for a given showcase slot (1-7).
   * Zero em-dash titles, >= 13px typography, >= 44px touch targets.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { useSettingsStore } from '#lib/modules/settings/stores/settings.store.svelte.js';
  import { AppButton, AppDialog } from '#lib/shared/ui/index.js';
  import { useAchievementStore } from '../stores/achievement.store.svelte';
  import type { AchievementItem } from '../types/profile-ui.types';
  import { formatMissionDescription } from '@/core/achievements/tier-system';
  import TrophyIcon from './TrophyIcon.svelte';
  import { Trash } from 'phosphor-svelte';

  interface Props {
    opened: boolean;
    slot: number;
    onclose: () => void;
  }

  let { opened, slot, onclose }: Props = $props();

  const { t } = useI18n();
  const settingsStore = useSettingsStore();
  const speedUnit = $derived(settingsStore.speedUnit);
  const achievementStore = useAchievementStore();

  const unlockedItems = $derived(
    achievementStore.items.filter((item) => item.isUnlocked),
  );

  let isSubmitting = $state(false);

  async function selectAchievement(item: AchievementItem) {
    if (isSubmitting) return;
    isSubmitting = true;
    try {
      await achievementStore.setShowcase(slot, item.definition.id, item.itemType);
      onclose();
    } catch (err) {
      console.error('Failed to pin showcase item:', err);
    } finally {
      isSubmitting = false;
    }
  }

  async function unpinSlot() {
    if (isSubmitting) return;
    isSubmitting = true;
    try {
      await achievementStore.setShowcase(slot, null);
      onclose();
    } catch (err) {
      console.error('Failed to unpin showcase slot:', err);
    } finally {
      isSubmitting = false;
    }
  }
</script>

<AppDialog
  {opened}
  size="lg"
  title="{t('achievements.showcase')} · {t('achievements.slotLabel', { slot })}"
  showCloseButton={true}
  onbackdropClick={onclose}
>
  <div class="flex flex-col gap-3.5 py-1 max-h-[55vh] overflow-y-auto pr-1">
    {#if unlockedItems.length === 0}
      <div class="p-6 text-center text-tt-text-secondary text-sm">
        <p>{t('achievements.noUnlocks')}</p>
      </div>
    {:else}
      <p class="text-[0.8125rem] text-tt-text-secondary">
        {t('achievements.showcaseHint')}
      </p>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {#each unlockedItems as item (item.definition.id)}
          {@const activeTierDef = item.definition.tiers.find((td) => td.tier === item.currentTier) ?? item.definition.tiers[0]}
          {@const isAlreadyPinned = achievementStore.showcaseSlots.some(
            (s) => s.slot === slot && s.item_id === item.definition.id,
          )}
          {@const isAdv = item.definition.category === 'advancement'}
          <button
            type="button"
            disabled={isSubmitting}
            onclick={() => selectAchievement(item)}
            class="min-h-[56px] flex items-center gap-3 p-3 rounded-xl border text-left motion-safe:transition-colors duration-150 cursor-pointer {isAlreadyPinned
              ? 'bg-tt-surface-2 border-tt-primary text-tt-text'
              : 'bg-tt-surface border-tt-separator/45 hover:bg-tt-surface-2 hover:border-tt-separator text-tt-text'}"
          >
            <TrophyIcon
              uniqueId={item.definition.id}
              icon={item.definition.icon}
              tier={isAdv ? (item.definition.tiers[0]?.tier ?? 1) : item.currentTier}
              shape={item.definition.trophyShape}
              advancementShape={item.definition.advancementShape}
              category={item.definition.category}
              unlocked={true}
              size="sm"
            />
            <div class="min-w-0 flex-1 flex flex-col gap-0.5">
              <span class="block text-[0.8125rem] font-bold leading-snug line-clamp-2">
                {activeTierDef
                  ? (t(activeTierDef.labelKey) ||
                    t(`advancements.${item.definition.id}`) ||
                    t(`achievements.${item.definition.id}`) ||
                    item.definition.id)
                  : item.definition.id}
              </span>
              <span class="block text-[0.8125rem] text-tt-text-secondary leading-snug line-clamp-2">
                {activeTierDef ? formatMissionDescription(t(activeTierDef.descKey), speedUnit) : ''}
              </span>
            </div>
          </button>
        {/each}
      </div>
    {/if}
  </div>

  {#snippet buttonsSlot()}
    <div class="flex items-center justify-between flex-wrap gap-2.5 w-full">
      <AppButton
        tonal
        inline
        class="min-h-[44px] px-4 rounded-xl text-[0.8125rem] font-semibold text-status-red"
        disabled={isSubmitting}
        onclick={unpinSlot}
      >
        <Trash class="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{t('achievements.unpinFromShowcase')}</span>
      </AppButton>

      <button
        type="button"
        class="min-h-[44px] px-4 py-2 rounded-xl text-[0.8125rem] font-semibold hover:bg-tt-surface-2 text-tt-text cursor-pointer motion-safe:transition-colors duration-150"
        onclick={onclose}
      >
        {t('common.cancel')}
      </button>
    </div>
  {/snippet}
</AppDialog>

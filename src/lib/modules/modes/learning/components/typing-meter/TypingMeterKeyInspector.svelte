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
   * Flat 1px-Divided Key Telemetry Inspector + Curriculum Bridge.
   * Extracted from `TypingMeterKeyboard.svelte` for single responsibility.
   */
  import type { LearningLevelDef } from '@/core/learning';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton } from '#lib/shared/ui/index.js';
  import { ArrowRight, Play, X } from 'phosphor-svelte';
  import type { TypingMeterKeyInspectorViewModel } from '../../types/learning-ui.types.js';

  interface Props {
    inspector: TypingMeterKeyInspectorViewModel;
    onopenlesson: (level: LearningLevelDef) => void;
    oninspectchapter: (chapterId: string) => void;
    onclose: () => void;
  }

  let { inspector, onopenlesson, oninspectchapter, onclose }: Props = $props();

  const { t } = useI18n();
  const keyName = $derived(
    inspector.isSpace ? t('learning.typingMeter.spaceKey') : inspector.activeChar,
  );
</script>

<div class="pt-4 border-t border-tt-separator/35 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
  <div class="flex items-center gap-3.5 min-w-0">
    <div class="w-12 h-12 shrink-0 rounded-xl bg-tt-surface-2 border border-tt-separator flex items-center justify-center text-lg sm:text-xl font-bold font-mono text-tt-text-accent select-none">
      {inspector.isSpace ? t('learning.typingMeter.spaceShort') : inspector.activeChar}
    </div>

    <div class="flex flex-col gap-0.5 min-w-0">
      <div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
        <span class="font-bold text-sm text-tt-text">
          {t('learning.typingMeter.keyPerformance', { key: keyName })}
        </span>
        <span class="text-[0.8125rem] font-semibold text-tt-text-accent">
          {t(`learning.mastery.tiers.${inspector.tier}`)}
        </span>
      </div>
      <div class="text-[0.8125rem] text-tt-text-secondary flex flex-wrap items-center gap-x-2 gap-y-0.5">
        {#if inspector.fingerGroup}
          <span>{t(`learning.typingMeter.fingerFull.${inspector.fingerGroup}`)}</span>
        {/if}
        {#if inspector.rowZone && inspector.rowZone !== 'space'}
          <span aria-hidden="true">·</span>
          <span>{t(`learning.typingMeter.rowZones.${inspector.rowZone}`)}</span>
        {/if}
      </div>
    </div>
  </div>

  <div class="flex flex-wrap items-center gap-5 sm:gap-6">
    <div class="text-left sm:text-right">
      <div class="text-[0.8125rem] text-tt-text-secondary font-medium">
        {t('learning.typingMeter.inspector.masteryScore')}
      </div>
      <div class="text-base font-bold font-mono tabular-nums text-tt-text">
        {inspector.scoreText}
      </div>
    </div>

    <div class="text-left sm:text-right">
      <div class="text-[0.8125rem] text-tt-text-secondary font-medium">
        {t('learning.typingMeter.accuracyLabel')}
      </div>
      <div class="text-base font-bold font-mono tabular-nums text-tt-text">
        {inspector.accuracyText}
        {#if inspector.attemptsText}
          <span class="text-[0.8125rem] font-normal text-tt-text-secondary ml-0.5">
            {inspector.attemptsText}
          </span>
        {/if}
      </div>
    </div>

    <div class="text-left sm:text-right">
      <div class="text-[0.8125rem] text-tt-text-secondary font-medium">
        {t('learning.typingMeter.inspector.latency')}
      </div>
      <div class="text-base font-bold font-mono tabular-nums text-tt-text">
        {inspector.latencyText}
        {#if inspector.speedText}
          <span class="text-[0.8125rem] font-normal text-tt-text-secondary ml-0.5">
            ({inspector.speedText})
          </span>
        {/if}
      </div>
    </div>

    {#if inspector.bridge}
      {@const bridge = inspector.bridge}
      <AppButton
        variant={bridge.isUnlocked ? 'primary' : 'tonal'}
        size="medium"
        inline={true}
        class="min-h-[44px] whitespace-normal sm:whitespace-nowrap text-left"
        onclick={() => {
          if (bridge.isUnlocked) {
            onopenlesson(bridge.level);
          } else {
            oninspectchapter(bridge.chapterId);
          }
        }}
      >
        {#if bridge.isUnlocked}
          <Play class="w-3.5 h-3.5 shrink-0" weight="fill" aria-hidden="true" />
          <span>
            {t('learning.typingMeter.practiceLesson', {
              lesson: t(bridge.level.titleKey),
            })}
          </span>
        {:else}
          <span>
            {t('learning.typingMeter.viewInChapter', {
              chapter: bridge.chapterOrder,
            })}
          </span>
          <ArrowRight class="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        {/if}
      </AppButton>
    {/if}

    <button
      type="button"
      class="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl hover:bg-tt-surface-2 text-tt-text-secondary hover:text-tt-text cursor-pointer"
      onclick={onclose}
      aria-label={t('common.close')}
    >
      <X class="w-4 h-4" aria-hidden="true" />
    </button>
  </div>
</div>

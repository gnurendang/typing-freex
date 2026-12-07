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
   * Stage 4e — Thin Mode Select Orchestrator (`ModeSelectView.svelte`).
   * Wires controller + pure presenter + pure keyboard/overlay guard +
   * edge-to-edge PS2 chevron ribbon stage.
   */
  import { onDestroy } from 'svelte';
  import './ModeSelectView.css';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { createModeSelectController } from '../controllers/mode-select.controller.svelte.js';
  import {
    buildModeRibbonViewModels,
    buildModeSelectHeaderViewModel,
  } from '../logic/mode-select-presenter.js';
  import { classifyModeSelectKeyEvent } from '../logic/mode-select-navigation.js';
  import ModeSelectHeader from './ModeSelectHeader.svelte';
  import ModeSelectFooter from './ModeSelectFooter.svelte';
  import ModeRibbon from './ModeRibbon.svelte';

  const { t } = useI18n();
  const controller = createModeSelectController();

  let stageEl = $state<HTMLElement | null>(null);

  const headerViewModel = $derived(buildModeSelectHeaderViewModel(t));
  const ribbonViewModels = $derived(
    buildModeRibbonViewModels(
      controller.modes,
      controller.focusedIndex,
      controller.flashingModeKey,
      t,
    ),
  );

  function focusRibbonDom(index: number) {
    const ribbons = stageEl?.querySelectorAll<HTMLElement>('.mode-ribbon[role="button"]');
    ribbons?.[index]?.focus({ preventScroll: true });
  }

  function handleGlobalKeydown(e: KeyboardEvent) {
    const activeEl =
      typeof document !== 'undefined' && document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const hasBlockingOverlay =
      typeof document !== 'undefined' &&
      Boolean(document.querySelector('[role="dialog"], #fab-capsule-menu'));

    const isBackButtonFocused = Boolean(
      activeEl?.hasAttribute('data-mode-select-back'),
    );

    const isFormControlFocused = Boolean(
      activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.isContentEditable),
    );

    const command = classifyModeSelectKeyEvent(
      {
        key: e.key,
        defaultPrevented: e.defaultPrevented,
        isComposing: e.isComposing,
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        altKey: e.altKey,
        hasBlockingOverlay,
        isBackButtonFocused,
        isFormControlFocused,
      },
      controller.modes.length,
    );

    if (command.type === 'none') return;

    if (command.type === 'move') {
      e.preventDefault();
      const nextIndex = controller.moveFocus(command.delta);
      focusRibbonDom(nextIndex);
      return;
    }

    if (command.type === 'jump') {
      e.preventDefault();
      const nextIndex = controller.jumpFocus(command.index);
      focusRibbonDom(nextIndex);
      return;
    }

    if (command.type === 'activate_focused') {
      e.preventDefault();
      void controller.activateFocused();
      return;
    }

    if (command.type === 'back') {
      e.preventDefault();
      void controller.goBack();
    }
  }

  onDestroy(() => {
    controller.dispose();
  });
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

<div class="mode-select-page">
  <!-- Subtle Layer-1 Console Horizon Hairlines (Zero neon blur orbs) -->
  <div class="mode-select-backdrop" aria-hidden="true">
    <div class="mode-select-rail mode-select-rail--top"></div>
    <div class="mode-select-rail mode-select-rail--mid"></div>
    <div class="mode-select-rail mode-select-rail--low"></div>
  </div>

  <!-- Flat Architectural Top Header -->
  <ModeSelectHeader
    viewModel={headerViewModel}
    onback={() => void controller.goBack()}
  />

  <!-- Full-Bleed Edge-Docked Chevron Ribbon Stack -->
  <div
    bind:this={stageEl}
    class="mode-ribbon-stage"
    role="group"
    aria-label={headerViewModel.title}
  >
    {#each ribbonViewModels as vm, idx (vm.key)}
      <ModeRibbon
        viewModel={vm}
        onselect={() => void controller.activateMode(vm.key)}
        onfocus={() => {
          controller.setFocusedIndex(idx);
        }}
      />
    {/each}
  </div>

  <!-- Quiet Console Legend Bar -->
  <ModeSelectFooter navHint={t('modeSelect.navHint')} />
</div>

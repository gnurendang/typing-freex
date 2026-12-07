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
   * Profile Rename Dialog (Stage 4 UNIX Pipeline)
   * Pure presentation modal receiving bindable value & submit/close callbacks.
   */
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';
  import { AppButton, AppDialog } from '#lib/shared/ui/index.js';
  import { PROFILE_NAME_MAX_LENGTH } from '../logic/profile-hub-presenter';

  interface Props {
    opened: boolean;
    value: string;
    trimmedLength: number;
    isValid: boolean;
    isSubmitting: boolean;
    error: string | null;
    onclose: () => void;
    onsubmit: (e?: Event) => void;
  }

  let {
    opened,
    value = $bindable(''),
    trimmedLength,
    isValid,
    isSubmitting,
    error,
    onclose,
    onsubmit,
  }: Props = $props();

  const { t } = useI18n();
</script>

<AppDialog
  {opened}
  title={t('profiles.rename')}
  showCloseButton={true}
  onbackdropClick={onclose}
>
  <form onsubmit={onsubmit} class="flex flex-col gap-3 py-1 text-left">
    <div class="flex items-center justify-between gap-2">
      <label
        for="rename-profile-name"
        class="text-[0.8125rem] font-medium text-tt-text-secondary"
      >
        {t('profiles.nameLabel')}
      </label>
      <span
        id="rename-char-counter"
        class="text-[0.8125rem] font-medium tabular-nums text-tt-text-secondary"
        aria-live="polite"
      >
        {trimmedLength}/{PROFILE_NAME_MAX_LENGTH}
      </span>
    </div>

    <input
      id="rename-profile-name"
      bind:value
      type="text"
      maxlength={PROFILE_NAME_MAX_LENGTH}
      required
      autocomplete="off"
      spellcheck="false"
      aria-describedby="rename-char-counter"
      class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-tt-separator bg-tt-surface-2 text-tt-text text-sm font-medium focus:outline-none focus:border-tt-primary focus:ring-2 focus:ring-tt-primary/30 motion-safe:transition-colors duration-150"
      onkeydown={(e) => {
        if (e.key === 'Escape') {
          onclose();
        }
      }}
    />

    {#if error}
      <p class="text-[0.8125rem] text-status-red font-medium" role="alert">{error}</p>
    {/if}
  </form>

  {#snippet buttonsSlot()}
    <div class="flex items-center justify-end gap-2.5 w-full">
      <button
        type="button"
        class="min-h-[44px] px-4 py-2 rounded-xl text-[0.8125rem] font-semibold hover:bg-tt-surface-2 text-tt-text cursor-pointer motion-safe:transition-colors duration-150"
        onclick={onclose}
      >
        {t('common.cancel')}
      </button>
      <AppButton
        inline
        class="min-h-[44px] px-5 rounded-xl text-[0.8125rem] font-semibold"
        disabled={!isValid || isSubmitting}
        onclick={() => onsubmit()}
      >
        {t('common.save')}
      </AppButton>
    </div>
  {/snippet}
</AppDialog>

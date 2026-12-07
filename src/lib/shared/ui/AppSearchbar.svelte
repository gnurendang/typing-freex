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
  import { MagnifyingGlass, XCircle } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  const { t } = useI18n();

  interface Props {
    modelValue?: string;
    value?: string;
    placeholder?: string;
    ariaLabel?: string;
    surface?: 'surface' | 'surface-2';
    clearButton?: boolean;
    disableButton?: boolean;
    class?: string;
    onclear?: () => void;
    oninput?: (event: Event) => void;
    onChange?: (event: Event) => void;
    onchange?: (event: Event) => void;
    onfocus?: (event: FocusEvent) => void;
    onblur?: (event: FocusEvent) => void;
    ondisable?: () => void;
  }

  let {
    modelValue = $bindable(undefined),
    value = $bindable(undefined),
    placeholder,
    ariaLabel,
    surface = 'surface',
    clearButton = true,
    disableButton = true,
    class: className = '',
    onclear,
    oninput,
    onChange,
    onchange,
    onfocus,
    onblur,
    ondisable,
  }: Props = $props();

  const currentValue = $derived(value !== undefined ? value : (modelValue ?? ''));
  const resolvedPlaceholder = $derived(placeholder || t('common.searchPlaceholder'));
  const resolvedAriaLabel = $derived(ariaLabel || resolvedPlaceholder);
  const surfaceClasses = $derived(
    surface === 'surface-2'
      ? 'bg-tt-surface-2 border-tt-separator/45'
      : 'bg-tt-surface border-tt-separator',
  );

  function handleInput(event: Event) {
    const target = event.target as HTMLInputElement;
    modelValue = target.value;
    value = target.value;
    oninput?.(event);
    onchange?.(event);
    onChange?.(event);
  }

  function handleClear() {
    modelValue = '';
    value = '';
    onclear?.();
    if (disableButton) {
      ondisable?.();
    }
  }
</script>

<div class={['w-full relative flex items-center', className].filter(Boolean).join(' ')}>
  <div class="absolute left-3.5 text-tt-text-secondary pointer-events-none flex items-center justify-center">
    <MagnifyingGlass class="w-4 h-4" aria-hidden="true" />
  </div>

  <input
    type="search"
    value={currentValue ?? ''}
    placeholder={resolvedPlaceholder}
    aria-label={resolvedAriaLabel}
    class={[
      'search-input w-full min-h-[44px] pl-10 pr-11 py-2 rounded-xl border text-tt-text text-sm motion-safe:transition-colors duration-150 focus:outline-none focus:border-tt-primary placeholder:text-tt-untyped',
      surfaceClasses,
    ].join(' ')}
    oninput={handleInput}
    {onfocus}
    {onblur}
  />

  {#if currentValue && clearButton}
    <button
      type="button"
      aria-label={t('common.clearSearch')}
      class="absolute right-0.5 text-tt-text-secondary hover:text-tt-text min-h-[44px] min-w-[44px] rounded-xl cursor-pointer flex items-center justify-center motion-safe:transition-colors duration-150"
      onclick={handleClear}
    >
      <XCircle class="w-4 h-4" weight="fill" aria-hidden="true" />
    </button>
  {/if}
</div>

<style>
  .search-input::-webkit-search-decoration,
  .search-input::-webkit-search-cancel-button,
  .search-input::-webkit-search-results-button,
  .search-input::-webkit-search-results-decoration {
    -webkit-appearance: none;
    appearance: none;
    display: none;
  }

  .search-input::-ms-clear,
  .search-input::-ms-reveal {
    display: none;
    width: 0;
    height: 0;
  }
</style>

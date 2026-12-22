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
  import { CaretDown, Check } from 'phosphor-svelte';
  import { useI18n } from '#lib/shared/stores/i18n.svelte.js';

  const { t } = useI18n();

  export interface SelectOption {
    value: string | number;
    label: string;
    description?: string;
    badgeText?: string;
    badgeTone?: 'muted' | 'primary' | 'success' | 'warning';
    progressPct?: number;
  }

  interface Props {
    modelValue?: string | number;
    value?: string | number;
    options: (SelectOption | string)[];
    placeholder?: string;
    disabled?: boolean;
    size?: 'xs' | 'sm' | 'md' | 'lg';
    block?: boolean;
    align?: 'left' | 'right';
    menuHeader?: string;
    id?: string;
    ariaLabel?: string;
    ariaLabelledBy?: string;
    class?: string;
    onchange?: (value: string | number) => void;
    onopenchange?: (open: boolean) => void;
  }

  let {
    modelValue = $bindable(undefined),
    value = $bindable(undefined),
    options = [],
    placeholder,
    disabled = false,
    size = 'md',
    block = false,
    align = 'left',
    menuHeader,
    id,
    ariaLabel,
    ariaLabelledBy,
    class: className = '',
    onchange,
    onopenchange,
  }: Props = $props();

  const currentValue = $derived(value !== undefined ? value : (modelValue ?? ''));
  const resolvedPlaceholder = $derived(placeholder ?? t('common.selectPlaceholder'));
  const resolvedAriaLabel = $derived(ariaLabel ?? t('common.dropdownAriaLabel'));

  let isOpen = $state(false);
  let selectRef = $state<HTMLDivElement | null>(null);
  let triggerRef = $state<HTMLButtonElement | null>(null);
  let highlightedIndex = $state(-1);

  function setOpen(next: boolean) {
    if (isOpen === next) return;
    isOpen = next;
    if (next) {
      const idx = normalizedOptions.findIndex((opt) => opt.value === currentValue);
      highlightedIndex = idx >= 0 ? idx : 0;
    } else {
      highlightedIndex = -1;
    }
    onopenchange?.(next);
  }

  function handleTriggerKeydown(e: KeyboardEvent) {
    if (disabled || normalizedOptions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setOpen(true);
      } else {
        highlightedIndex = (highlightedIndex + 1) % normalizedOptions.length;
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setOpen(true);
      } else {
        highlightedIndex =
          (highlightedIndex - 1 + normalizedOptions.length) % normalizedOptions.length;
      }
    } else if (e.key === 'Home' && isOpen) {
      e.preventDefault();
      highlightedIndex = 0;
    } else if (e.key === 'End' && isOpen) {
      e.preventDefault();
      highlightedIndex = normalizedOptions.length - 1;
    } else if (e.key === 'Enter' && isOpen && highlightedIndex >= 0) {
      e.preventDefault();
      const targetOpt = normalizedOptions[highlightedIndex];
      if (targetOpt) {
        selectOption(targetOpt);
      }
    }
  }

  const normalizedOptions = $derived<SelectOption[]>(
    options.map((opt) => (typeof opt === 'string' ? { value: opt, label: opt } : opt))
  );

  const selectedOption = $derived(
    normalizedOptions.find((opt) => opt.value === currentValue) || null
  );

  const displayLabel = $derived(selectedOption?.label ?? resolvedPlaceholder);

  function toggleDropdown() {
    if (disabled) return;
    setOpen(!isOpen);
  }

  function selectOption(option: SelectOption) {
    if (disabled) return;
    modelValue = option.value;
    value = option.value;
    onchange?.(option.value);
    setOpen(false);
  }

  $effect(() => {
    if (disabled && isOpen) {
      setOpen(false);
    }
  });

  $effect(() => {
    if (!isOpen || typeof window === 'undefined') return;

    function handleClickOutside(e: MouseEvent) {
      if (selectRef && !selectRef.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleKeydown(e: KeyboardEvent) {
      if (disabled) return;
      if (e.key === 'Escape') {
        setOpen(false);
      }
    }

    window.addEventListener('click', handleClickOutside);
    window.addEventListener('keydown', handleKeydown);
    return () => {
      window.removeEventListener('click', handleClickOutside);
      window.removeEventListener('keydown', handleKeydown);
    };
  });

  function resolveBadgeToneClass(tone: SelectOption['badgeTone']): string {
    switch (tone) {
      case 'success':
        return 'bg-status-green/15 text-status-green';
      case 'primary':
        return 'bg-tt-primary/15 text-tt-primary';
      case 'warning':
        return 'bg-status-yellow/20 text-tt-text';
      case 'muted':
      default:
        return 'bg-tt-surface-2 text-tt-text-secondary';
    }
  }

  function resolveProgressFillClass(tone: SelectOption['badgeTone']): string {
    switch (tone) {
      case 'success':
        return 'bg-status-green';
      case 'warning':
        return 'bg-status-yellow';
      case 'primary':
      default:
        return 'bg-tt-primary';
    }
  }

  const sizeClasses = $derived(
    size === 'xs'
      ? 'h-7 px-2.5 text-xs rounded-lg gap-1.5'
      : size === 'sm'
        ? 'h-8 px-3 text-xs rounded-xl gap-1.5'
        : size === 'lg'
          ? 'h-12 px-4 text-base rounded-2xl gap-3'
          : 'h-10 px-3.5 text-xs sm:text-sm rounded-xl gap-2'
  );
</script>

<div
  bind:this={selectRef}
  class={[
    'relative inline-block select-none font-sans',
    isOpen ? 'z-40' : '',
    block ? 'w-full' : '',
    disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
    className,
  ].filter(Boolean).join(' ')}
>
  <!-- Trigger Button -->
  <button
    bind:this={triggerRef}
    type="button"
    {id}
    disabled={Boolean(disabled)}
    aria-label={ariaLabelledBy ? undefined : resolvedAriaLabel}
    aria-labelledby={ariaLabelledBy}
    aria-haspopup="listbox"
    aria-expanded={isOpen}
    class={[
      'btn relative overflow-hidden w-full flex items-center justify-between text-left font-medium transition-[background-color,border-color,box-shadow,opacity] duration-150',
      'border border-tt-separator bg-tt-surface hover:bg-tt-surface-2 text-tt-text cursor-pointer active:opacity-75',
      isOpen ? 'border-status-blue ring-2 ring-status-blue/20' : '',
      sizeClasses,
    ].filter(Boolean).join(' ')}
    onclick={toggleDropdown}
    onkeydown={handleTriggerKeydown}
  >
    <span class="truncate pr-1 text-tt-text min-w-0 flex-1">
      {displayLabel}
    </span>

    <span class="inline-flex items-center gap-1.5 shrink-0">
      {#if selectedOption?.badgeText}
        <span
          class={[
            'px-1.5 py-0.5 rounded-md font-mono text-xs font-semibold leading-none tabular-nums',
            resolveBadgeToneClass(selectedOption.badgeTone),
          ].join(' ')}
        >
          {selectedOption.badgeText}
        </span>
      {/if}

      <span
        class={[
          'w-4 h-4 shrink-0 transition-transform duration-200 inline-flex items-center justify-center',
          isOpen ? 'rotate-180 text-status-blue' : 'text-tt-text-secondary',
        ].join(' ')}
      >
        <CaretDown class="w-4 h-4" />
      </span>
    </span>

    {#if selectedOption?.progressPct !== undefined && selectedOption.progressPct > 0}
      <span
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-tt-surface-2"
      >
        <span
          class={[
            'block h-full w-full origin-left',
            resolveProgressFillClass(selectedOption.badgeTone),
          ].join(' ')}
          style:transform={`scaleX(${Math.max(0, Math.min(1, selectedOption.progressPct / 100))})`}
        ></span>
      </span>
    {/if}
  </button>

  <!-- Dropdown Menu Popover -->
  {#if isOpen}
    <div
      data-app-select-menu="true"
      class={[
        'card absolute z-50 mt-1.5 min-w-full sm:min-w-[264px] max-w-[90vw] max-h-72 overflow-y-auto',
        align === 'right' ? 'right-0' : 'left-0',
        'rounded-2xl p-1.5 shadow-2xl border border-tt-separator bg-tt-surface-elevated text-tt-text',
      ].join(' ')}
      role="listbox"
    >
      {#if menuHeader}
        <div class="px-3 py-1.5 mb-1 border-b border-tt-separator/40 text-xs font-medium text-tt-text-secondary leading-snug">
          {menuHeader}
        </div>
      {/if}
      {#each normalizedOptions as opt, idx (opt.value)}
        <button
          type="button"
          role="option"
          aria-selected={opt.value === currentValue}
          class={[
            'w-full flex flex-col gap-1 px-3 py-2 rounded-xl text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer',
            opt.value === currentValue
              ? 'bg-status-blue/15 text-status-blue font-semibold'
              : highlightedIndex === idx
                ? 'bg-tt-surface-2 text-tt-text'
                : 'hover:bg-tt-surface-2 text-tt-text',
          ].join(' ')}
          onpointerenter={() => {
            highlightedIndex = idx;
          }}
          onclick={() => {
            selectOption(opt);
            triggerRef?.focus();
          }}
        >
          <div class="w-full flex items-center justify-between gap-2">
            <div class="flex flex-col truncate pr-1 min-w-0 flex-1">
              <span class="truncate">{opt.label}</span>
              {#if opt.description}
                <span class="text-xs text-tt-text-secondary font-normal truncate">
                  {opt.description}
                </span>
              {/if}
            </div>

            <div class="inline-flex items-center gap-1.5 shrink-0">
              {#if opt.badgeText}
                <span
                  class={[
                    'px-1.5 py-0.5 rounded-md font-mono text-xs font-semibold leading-none tabular-nums whitespace-nowrap',
                    resolveBadgeToneClass(opt.badgeTone),
                  ].join(' ')}
                >
                  {opt.badgeText}
                </span>
              {/if}

              {#if opt.value === currentValue}
                <span class="w-4 h-4 text-status-blue shrink-0 inline-flex items-center justify-center">
                  <Check class="w-4 h-4" />
                </span>
              {/if}
            </div>
          </div>

          {#if opt.progressPct !== undefined && opt.progressPct > 0}
            <div class="w-full h-1 rounded-full bg-tt-surface-2 overflow-hidden" aria-hidden="true">
              <div
                class={[
                  'h-full w-full origin-left rounded-full',
                  resolveProgressFillClass(opt.badgeTone),
                ].join(' ')}
                style:transform={`scaleX(${Math.max(0, Math.min(1, opt.progressPct / 100))})`}
              ></div>
            </div>
          {/if}
        </button>
      {/each}
    </div>
  {/if}
</div>

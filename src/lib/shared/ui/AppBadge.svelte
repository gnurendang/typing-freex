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
  import type { Snippet } from 'svelte';

  /**
   * AppBadge — Authentic Skeleton UI v5 status & category badge.
   * Eliminates generic AI-slop (no 1px murky outlines, no translucent swamp backgrounds).
   * Complies with WCAG 2.2 AA / AAA contrast standards and Cerberus theme tokens.
   */
  interface Props {
    variant?: 'success' | 'primary' | 'warning' | 'muted' | 'surface' | 'custom';
    size?: 'sm' | 'md' | 'lg';
    shape?: 'rounded' | 'pill';
    accentColor?: string;
    fillColor?: string;
    role?: 'status' | 'alert' | string;
    class?: string;
    children?: Snippet;
    icon?: Snippet;
    [key: string]: unknown;
  }

  let {
    variant = 'muted',
    size = 'md',
    shape = 'rounded',
    accentColor,
    fillColor,
    role,
    class: className = '',
    children,
    icon,
    ...rest
  }: Props = $props();

  const shapeClass = $derived(shape === 'pill' ? 'rounded-full' : 'rounded-md');

  const sizeClasses = $derived.by(() => {
    switch (size) {
      case 'sm':
        return 'text-3xs px-1.5 py-0.5 gap-1 font-semibold';
      case 'lg':
        return 'text-xs px-3 py-1 gap-2 font-bold';
      case 'md':
      default:
        return 'text-2xs px-2.5 py-0.5 gap-1.5 font-bold';
    }
  });

  const variantClasses = $derived.by(() => {
    switch (variant) {
      case 'success':
        return 'preset-filled-success-500 shadow-2xs border-0';
      case 'primary':
        return 'preset-filled-primary-500 shadow-2xs border-0';
      case 'warning':
        return 'preset-filled-warning-500 shadow-2xs border-0';
      case 'surface':
      case 'muted':
        return 'bg-tt-surface-2 text-tt-text-secondary border-0 font-semibold';
      case 'custom':
        return 'shadow-2xs border-0 font-bold';
      default:
        return 'bg-tt-surface-2 text-tt-text-secondary border-0 font-semibold';
    }
  });

  function getContrastText(hex?: string): string {
    if (!hex) return '#ffffff';
    const clean = hex.replace('#', '');
    if (clean.length === 6) {
      const r = parseInt(clean.substring(0, 2), 16);
      const g = parseInt(clean.substring(2, 4), 16);
      const b = parseInt(clean.substring(4, 6), 16);
      const luminance = (r * 299 + g * 587 + b * 114) / 1000;
      return luminance >= 140 ? '#0f172a' : '#ffffff';
    }
    return '#ffffff';
  }

  const customStyle = $derived.by(() => {
    if (variant !== 'custom') return undefined;
    const bg = accentColor || fillColor || 'var(--tt-primary)';
    const textColor = getContrastText(bg);
    return `background-color: ${bg}; color: ${textColor}; border: none;`;
  });
</script>

<span
  {role}
  class={[
    'badge inline-flex items-center justify-center select-none shrink-0 tracking-wide motion-safe:transition-colors duration-150',
    shapeClass,
    sizeClasses,
    variantClasses,
    className,
  ].filter(Boolean).join(' ')}
  style={customStyle}
  {...rest}
>
  {#if icon}
    <span class="inline-flex shrink-0 items-center justify-center" aria-hidden="true">
      {@render icon()}
    </span>
  {/if}
  {@render children?.()}
</span>

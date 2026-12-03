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
  interface Props {
    checked?: boolean;
    disabled?: boolean;
    class?: string;
    onchange?: (event: Event) => void;
    [key: string]: unknown;
  }

  let {
    checked = $bindable(false),
    disabled = false,
    class: className = '',
    onchange,
    ...rest
  }: Props = $props();

  function handleChange(e: Event) {
    const target = e.target as HTMLInputElement;
    checked = target.checked;
    onchange?.(e);
  }
</script>

<label
  class={[
    'relative inline-flex items-center cursor-pointer select-none',
    disabled ? 'opacity-50 cursor-not-allowed' : '',
    className,
  ].filter(Boolean).join(' ')}
>
  <input
    type="checkbox"
    checked={Boolean(checked)}
    disabled={Boolean(disabled)}
    class="sr-only peer"
    onchange={handleChange}
    {...rest}
  />
  <div
    class="w-11 h-6 bg-tt-surface-3 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-transform after:shadow-xs peer-checked:bg-tt-primary transition-colors"
  ></div>
</label>

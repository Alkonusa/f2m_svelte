<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '$lib/cn';

  let { value = $bindable(''), name, id, disabled = false, required = false, error, onchange, children }: {
    value?: string; name?: string; id?: string; disabled?: boolean; required?: boolean; error?: string;
    onchange?: (e: Event) => void; children?: Snippet;
  } = $props();
</script>
<select {id} {name} {disabled} {required} bind:value {onchange} aria-invalid={error ? 'true' : undefined}
  class={cn(
    'h-9 w-full rounded-md border border-slate-300 bg-white px-3 py-1 text-sm text-slate-900 shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-slate-400 focus-visible:ring-2 focus-visible:ring-indigo-200 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-600',
    error && 'border-rose-400 focus-visible:ring-rose-200'
  )}>
  {@render children?.()}
</select>

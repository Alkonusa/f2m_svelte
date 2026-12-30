<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Label } from './shadcn/label';

  let { label, required = false, hint, error, htmlFor, id, children }: {
    label?: string; required?: boolean; hint?: string; error?: string; htmlFor?: string; id?: string; children?: Snippet;
  } = $props();
  const fieldId = $derived(htmlFor ?? id);
</script>
<div class="space-y-1.5">
  {#if label}
    <Label for={fieldId} class="text-slate-800">{label}{#if required}<span class="text-rose-600" aria-hidden="true"> *</span>{/if}</Label>
  {/if}
  {@render children?.()}
  {#if error}
    <p class="text-xs font-medium text-rose-600" role="alert">{error}</p>
  {:else if hint}
    <p class="text-xs text-slate-500">{hint}</p>
  {/if}
</div>

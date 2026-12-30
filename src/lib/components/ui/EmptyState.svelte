<script lang="ts">
  import type { Snippet } from 'svelte';
  let { title, description, action }: { title: string; description?: string; action?: Snippet } = $props();
</script>
<div class="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
  <p class="text-sm font-semibold text-slate-900">{title}</p>
  {#if description}<p class="mx-auto mt-1 max-w-md text-sm text-slate-600">{description}</p>{/if}
  {#if action}<div class="mt-4 flex justify-center">{@render action()}</div>{/if}
</div>

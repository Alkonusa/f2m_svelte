<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Lightbulb as LightbulbIcon } from '@lucide/svelte';
  let { title, description, steps = [], tone = 'neutral', action }: {
    title: string; description?: string; steps?: string[]; tone?: 'neutral' | 'brand'; action?: Snippet;
  } = $props();
</script>
<section aria-label={title} class="flex gap-3 rounded-xl border px-4 py-4 {tone === 'brand' ? 'border-indigo-200 bg-indigo-50' : 'border-slate-200 bg-white'}">
  <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg {tone === 'brand' ? 'bg-indigo-600 text-white' : 'bg-slate-900 text-white'}"><LightbulbIcon class="size-4" /></span>
  <div class="min-w-0 flex-1">
    <div class="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 class="text-sm font-semibold text-slate-900">{title}</h2>
        {#if description}<p class="mt-0.5 text-sm text-slate-600">{description}</p>{/if}
      </div>
      {@render action?.()}
    </div>
    {#if steps.length}
      <ol class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {#each steps as step, i (step)}
          <li class="flex gap-2 text-sm text-slate-700">
            <span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">{i + 1}</span>
            <span>{step}</span>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</section>

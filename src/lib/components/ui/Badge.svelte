<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Badge } from './shadcn/badge';
  import { cn } from '$lib/cn';

  let { tone = 'slate', dot = false, title, class: cls = '', children }: { tone?: string; dot?: boolean; title?: string; class?: string; children?: Snippet } = $props();
  const tones: Record<string, string> = {
    slate: 'bg-slate-100 text-slate-700 ring-slate-200',
    neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
    emerald: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    rose: 'bg-rose-50 text-rose-700 ring-rose-200',
    danger: 'bg-rose-50 text-rose-700 ring-rose-200',
    amber: 'bg-amber-50 text-amber-700 ring-amber-200',
    warning: 'bg-amber-50 text-amber-700 ring-amber-200',
    sky: 'bg-sky-50 text-sky-700 ring-sky-200',
    info: 'bg-sky-50 text-sky-700 ring-sky-200',
    violet: 'bg-violet-50 text-violet-700 ring-violet-200',
    indigo: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  };
</script>
<Badge variant="outline" {title} class={cn('ring-1 ring-inset', tones[tone] ?? tones.slate, cls)}>
  {#if dot}<span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-current"></span>{/if}
  {@render children?.()}
</Badge>

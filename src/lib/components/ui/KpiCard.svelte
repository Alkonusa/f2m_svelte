<script lang="ts">
  import type { Snippet } from 'svelte';
  let { label, value, hint, tone = 'default', icon, children }: {
    label: string; value: string; hint?: string; tone?: 'default' | 'positive' | 'negative' | 'warning' | 'info' | 'danger' | 'violet'; icon?: Snippet; children?: Snippet;
  } = $props();
  const accent: Record<string, string> = {
    default: 'from-slate-300 to-slate-400', positive: 'from-emerald-400 to-emerald-600',
    negative: 'from-rose-400 to-rose-600', danger: 'from-rose-400 to-rose-600', violet: 'from-indigo-400 to-violet-600', warning: 'from-amber-400 to-amber-600', info: 'from-indigo-400 to-indigo-600',
  };
  const iconBox: Record<string, string> = {
    default: 'bg-slate-100 text-slate-600', positive: 'bg-emerald-50 text-emerald-700',
    negative: 'bg-rose-50 text-rose-700', danger: 'bg-rose-50 text-rose-700', violet: 'bg-violet-50 text-violet-700', warning: 'bg-amber-50 text-amber-700', info: 'bg-indigo-50 text-indigo-700',
  };
</script>
<section class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
  <div class="h-1 bg-gradient-to-r {accent[tone]}" aria-hidden="true"></div>
  <div class="px-4 py-4">
    <div class="flex items-start justify-between gap-2">
      <p class="text-xs font-semibold uppercase tracking-wide text-slate-600">{label}</p>
      {#if icon || children}<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg {iconBox[tone]}" aria-hidden="true">{#if icon}{@render icon()}{:else}{@render children?.()}{/if}</span>{/if}
    </div>
    <p class="num mt-1 text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
    {#if hint}<p class="mt-1 text-xs leading-relaxed text-slate-600">{hint}</p>{/if}
  </div>
</section>

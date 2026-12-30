<script lang="ts">
  let { value, label, tone = 'default' }: { value: number; label: string; tone?: 'default' | 'positive' | 'warning' | 'danger' | 'info' } = $props();
  const clamped = $derived(Math.max(0, Math.min(100, value)));
  const colors = { default: 'bg-indigo-600', positive: 'bg-emerald-500', warning: 'bg-amber-500', danger: 'bg-rose-500', info: 'bg-indigo-600' };
</script>
<div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(clamped)}
  aria-valuetext={`${label}: ${clamped.toFixed(1)}%`} class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
  <div class="h-full rounded-full transition-[width] duration-300 {colors[tone]}" style="width: {clamped}%"></div>
</div>

<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import Chart from 'chart.js/auto';
  import { formatCurrency } from '$lib/format';
  import Button from './Button.svelte';

  export interface ChartSeries { label: string; data: (number | null)[]; color: string; kind?: 'bar' | 'line'; fill?: boolean }
  let { labels, series, ariaLabel, emptyText = 'Belum ada data untuk digambarkan.', defaultOpen = true }: {
    labels: string[]; series: ChartSeries[]; ariaLabel: string; emptyText?: string; defaultOpen?: boolean;
  } = $props();

  let open = $state(defaultOpen);
  let canvas: HTMLCanvasElement | undefined = $state();
  let chart: Chart | undefined;
  const hasData = $derived(labels.length > 0 && series.some((s) => s.data.some((v) => v !== null && v !== 0)));

  function compact(value: number): string {
    const abs = Math.abs(value);
    if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} M`;
    if (abs >= 1_000_000) return `${(value / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 0 })} jt`;
    return String(Math.round(value));
  }

  function render() {
    if (!canvas || !open) return;
    chart?.destroy();
    chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: series.map((s) => ({
          label: s.label,
          data: s.data,
          backgroundColor: s.kind === 'line' ? s.color : s.color,
          borderColor: s.color,
          borderWidth: s.kind === 'line' ? 2 : 0,
          fill: s.fill ?? false,
          tension: 0.25,
          type: s.kind === 'line' ? 'line' as const : 'bar' as const,
          yAxisID: 'y',
        })),
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { labels: { usePointStyle: true, pointStyle: 'circle', boxWidth: 6, font: { size: 11 } } },
          tooltip: { callbacks: { label: (ctx) => `${ctx.dataset.label}: ${formatCurrency(Number(ctx.parsed.y ?? 0))}` } },
        },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 11 }, maxRotation: 0 } },
          y: { grid: { color: '#e2e8f0' }, ticks: { font: { size: 11 }, callback: (v) => compact(Number(v)) } },
        },
      },
    });
  }

  onMount(render);
  onDestroy(() => chart?.destroy());
  $effect(() => { labels; series; open; render(); });
</script>

<div>
  <div class="mb-2 flex justify-end">
    <Button variant="outline" size="sm" ariaLabel={open ? 'Sembunyikan grafik' : 'Tampilkan grafik'} onclick={() => (open = !open)}>
      {open ? 'Sembunyikan Grafik' : 'Tampilkan Grafik'}
    </Button>
  </div>
  {#if !open}
    <p class="py-6 text-center text-sm text-slate-500" role="status">Grafik disembunyikan.</p>
  {:else if !hasData}
    <p class="py-10 text-center text-sm text-slate-500" role="status">{emptyText}</p>
  {:else}
    <div role="img" aria-label={ariaLabel} class="h-72 w-full"><canvas bind:this={canvas} aria-hidden="true"></canvas></div>
  {/if}
</div>

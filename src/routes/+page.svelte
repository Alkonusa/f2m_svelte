<script lang="ts">
  import { goto } from '$app/navigation';
  import Card from '$lib/components/ui/Card.svelte';
  import KpiCard from '$lib/components/ui/KpiCard.svelte';
  import HelperBanner from '$lib/components/ui/HelperBanner.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import CashFlowChart from '$lib/components/ui/CashFlowChart.svelte';
  import NewProjectDialog from '$lib/components/dialogs/NewProjectDialog.svelte';
  import { formatCurrency, formatDate, periodLabel } from '$lib/format';
  import type { PortfolioSummaryDTO } from '$lib/dto';
  import TrendingDownIcon from '@lucide/svelte/icons/trending-down';
  import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
  import WalletIcon from '@lucide/svelte/icons/wallet';
  import FileTextIcon from '@lucide/svelte/icons/file-text';

  let { data } = $props();
  const portfolio = data.portfolio as PortfolioSummaryDTO;
  const totals = portfolio.totals;
  const months = portfolio.months ?? [];
  const isAdmin = data.user?.role === 'ADMIN';
  let newOpen = $state(false);
  const first = months[0]; const last = months[months.length - 1];
  const currencyCells = (v: string | undefined) => formatCurrency(v ?? '0');
  const isNeg = (v: string | undefined) => Number(v ?? 0) < 0;
  const rows = [
              { label: 'Cash In Rencana', tone: 'text-emerald-700', get: (m: typeof months[number]) => m.totalCashIn, total: totals.totalCashIn },
              { label: 'Cash In Realisasi', tone: 'text-emerald-700', get: (m: typeof months[number]) => m.cashInRealized, total: totals.totalCashInRealized },
              { label: 'Cash Out Rencana', tone: 'text-rose-700', get: (m: typeof months[number]) => m.cashOutPlanned, total: totals.totalCashOutPlanned },
              { label: 'Cash Out Realisasi', tone: 'text-rose-700', get: (m: typeof months[number]) => m.cashOutRealized, total: totals.totalCashOutRealized },
              { label: 'Net Cash Flow (Proyeksi)', tone: '', get: (m: typeof months[number]) => m.nettCashFlow, total: undefined },
              { label: 'Saldo Kumulatif Proyeksi', tone: 'font-semibold', get: (m: typeof months[number]) => m.cumulativeCashBalance, total: totals.closingCashBalance },
              { label: 'Saldo Realisasi', tone: 'font-semibold', get: (m: typeof months[number]) => m.cumulativeCashBalanceRealized, total: totals.closingCashBalanceRealized },
            ] as Array<{label: string; tone: string; get: (m: typeof months[number]) => string; total?: string}>;
</script>

<svelte:head><title>Portfolio Executive Dashboard | F2M</title></svelte:head>

<div class="space-y-5">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Portfolio Executive Dashboard</h1>
      <p class="mt-1 text-sm text-slate-600">
        Ringkasan gabungan {totals.projectCount} proyek{#if data.user?.role === 'DIREKSI'} (akses baca / read-only){/if}
        {#if first && last} • periode {periodLabel(first.periodYear, first.periodMonth, 'long')} – {periodLabel(last.periodYear, last.periodMonth, 'long')}{/if}
      </p>
    </div>
    {#if isAdmin}<Button onclick={() => (newOpen = true)}><span aria-hidden="true">＋</span> Tambah Proyek Baru</Button>{/if}
  </div>

  <HelperBanner tone="neutral" title="Mulai dari sini"
    description="Dashboard ini mengagregasikan seluruh proyek yang dapat Anda akses."
    steps={['Periksa rekonsiliasi dan peringatan likuiditas di bawah.', 'Buka Daftar Proyek untuk menelusuri kesehatan tiap proyek.', 'Tekan Buka Workspace untuk membuka detail kontrak dan cash flow.']} />

  {#if totals.projectCount > 0}
    <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <KpiCard label="Cash In Rencana" value={currencyCells(totals.totalCashIn)} tone="info"><TrendingDownIcon class="size-4" /></KpiCard>
      <KpiCard label="Cash In Realisasi" value={currencyCells(totals.totalCashInRealized)} tone="positive"><TrendingDownIcon class="size-4" /></KpiCard>
      <KpiCard label="Cash Out Rencana" value={currencyCells(totals.totalCashOutPlanned)} tone="warning"><TrendingUpIcon class="size-4" /></KpiCard>
      <KpiCard label="Cash Out Realisasi" value={currencyCells(totals.totalCashOutRealized)} tone="negative"><TrendingUpIcon class="size-4" /></KpiCard>
      <KpiCard label="Total Anggaran PB" value={currencyCells(totals.totalPbBudgetValue)} hint="Pagu material seluruh proyek" tone="info"><WalletIcon class="size-4" /></KpiCard>
      <KpiCard label="Total Nilai Kontrak" value={currencyCells(totals.contractValue)} hint={`${totals.projectCount} proyek terdaftar`}><FileTextIcon class="size-4" /></KpiCard>
    </div>
  {/if}

  {#if Number(totals.undatedCashOut) > 0}
    <Alert tone="warning" title="Kewajiban belum bertanggal">{currencyCells(totals.undatedCashOut)} kewajiban termin PO belum memiliki tanggal efektif sehingga tidak termasuk Cash Out bertanggal di atas.</Alert>
  {/if}
  {#if totals.deficitProjectCount > 0}
    <Alert tone="warning" title="Perhatian likuiditas">{totals.deficitProjectCount} proyek memiliki bulan dengan saldo kas kumulatif negatif. Lihat badge Defisit pada halaman Daftar Proyek.</Alert>
  {/if}
  {#if totals.unbalancedProjectCount > 0}
    <Alert tone="warning" title="Rekonsiliasi belum seimbang">{totals.unbalancedProjectCount} proyek memiliki jadwal bayar yang belum seimbang terhadap nilai PO (CQ ≠ 0).</Alert>
  {/if}

  <Card title="Proyeksi Arus Kas Portofolio" subtitle="Empat seri Cash In/Cash Out rencana & realisasi beserta saldo kumulatif proyeksi dan realisasi.">
    {#snippet actions()}
      <span class="flex flex-wrap items-center gap-2 text-xs text-slate-600">
        <Badge tone="success" dot>Cash In</Badge><Badge tone="danger" dot>Cash Out</Badge><Badge tone="indigo" dot>Saldo Proyeksi</Badge><Badge tone="slate" dot>Saldo Realisasi</Badge>
      </span>
    {/snippet}
    <CashFlowChart
      labels={months.map((m) => periodLabel(m.periodYear, m.periodMonth))}
      ariaLabel={`Grafik proyeksi arus kas portofolio selama ${months.length} bulan.`}
      emptyText="Belum ada data arus kas untuk digambarkan."
      series={[
        { label: 'Cash In Rencana', data: months.map((m) => Number(m.totalCashIn)), color: '#10b981' },
        { label: 'Cash Out', data: months.map((m) => Number(m.totalCashOut)), color: '#fb7185' },
        { label: 'Saldo Proyeksi', data: months.map((m) => Number(m.cumulativeCashBalance)), color: '#4f46e5', kind: 'line' },
        { label: 'Saldo Realisasi', data: months.map((m) => Number(m.cumulativeCashBalanceRealized)), color: '#64748b', kind: 'line' },
      ]} />
  </Card>

  <Card title="Matriks Arus Kas Portofolio" subtitle="Cash In dan Cash Out per bulan. Saldo proyeksi memakai seluruh komitmen; saldo realisasi hanya kas yang sudah terjadi.">
    {#snippet actions()}<Badge tone="info" dot>{months.length} bulan</Badge>{/snippet}
    {#if months.length === 0}
      <EmptyState title="Belum ada data arus kas" description="Belum ada data arus kas untuk ditampilkan. Lengkapi kontrak dan jadwal pembayaran pada workspace proyek." />
    {:else}
      <div class="matrix-scroll max-h-[560px]">
        <table class="w-full min-w-[760px] text-left text-sm">
          <caption class="sr-only">Matriks arus kas portofolio per bulan</caption>
          <thead>
            <tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700">
              <th scope="col" class="sticky-col px-3 py-2">Komponen / Periode</th>
              {#each months as m (m.periodYear + '-' + m.periodMonth)}<th scope="col" class="px-3 py-2 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}
              <th scope="col" class="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2">
            {#each rows as row (row.label)}
              <tr class="border-b border-slate-50 odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">{row.label}</th>
                {#each months as m (m.periodYear + '-' + m.periodMonth + row.label)}
                  <td class="num text-right {row.tone} {isNeg(row.get(m)) ? 'deficit-cell' : ''}">{Number(row.get(m)) === 0 ? '—' : currencyCells(row.get(m))}</td>
                {/each}
                <td class="num text-right font-semibold text-slate-900">{row.total ? currencyCells(row.total) : '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-xs text-slate-500">Sel defisit ditandai merah. Tanggal acuan data: {formatDate(portfolio.generatedAt?.slice(0, 10))}.</p>
    {/if}
  </Card>
</div>

<NewProjectDialog bind:open={newOpen} onCreated={(id) => goto(`/projects/${id}`)} />

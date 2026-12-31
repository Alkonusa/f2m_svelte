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
  import { TrendingDown as TrendingDownIcon } from '@lucide/svelte';
  import { TrendingUp as TrendingUpIcon } from '@lucide/svelte';
  import { Wallet as WalletIcon } from '@lucide/svelte';
  import { FileText as FileTextIcon } from '@lucide/svelte';

  let { data } = $props();
  const portfolio = $derived(data.portfolio as PortfolioSummaryDTO);
  const totals = $derived(portfolio.totals);
  const months = $derived(portfolio.months ?? []);
  const isAdmin = $derived(data.user?.role === 'ADMIN');
  let newOpen = $state(false);
  const first = $derived(months[0]);
  const last = $derived(months[months.length - 1]);
  const currencyCells = (v: string | undefined) => formatCurrency(v ?? '0');
  const isNeg = (v: string | undefined) => Number(v ?? 0) < 0;
  const columns = $derived([
              { label: 'Cash In Rencana', tone: 'text-emerald-700', get: (m: typeof months[number]) => m.totalCashIn, total: totals.totalCashIn },
              { label: 'Cash In Realisasi', tone: 'text-emerald-700', get: (m: typeof months[number]) => m.cashInRealized, total: totals.totalCashInRealized },
              { label: 'Cash Out Rencana', tone: 'text-rose-700', get: (m: typeof months[number]) => m.cashOutPlanned, total: totals.totalCashOutPlanned },
              { label: 'Cash Out Realisasi', tone: 'text-rose-700', get: (m: typeof months[number]) => m.cashOutRealized, total: totals.totalCashOutRealized },
              { label: 'Net Cash Flow (Proyeksi)', tone: '', get: (m: typeof months[number]) => m.nettCashFlow, total: undefined },
              { label: 'Saldo Kumulatif Proyeksi', tone: 'font-semibold', get: (m: typeof months[number]) => m.cumulativeCashBalance, total: totals.closingCashBalance },
              { label: 'Saldo Realisasi', tone: 'font-semibold', get: (m: typeof months[number]) => m.cumulativeCashBalanceRealized, total: totals.closingCashBalanceRealized },
            ]);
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
      <!-- Desktop: bulan sebagai baris (ke bawah), komponen sebagai kolom -->
      <div class="hidden max-h-[560px] overflow-y-auto lg:block">
        <table class="w-full table-fixed text-left text-sm">
          <caption class="sr-only">Matriks arus kas portofolio per bulan</caption>
          <thead class="sticky top-0 z-20">
            <tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700">
              <th scope="col" class="w-[12%] px-3 py-2">Periode</th>
              {#each columns as col (col.label)}<th scope="col" class="px-3 py-2 text-right align-top">{col.label}</th>{/each}
            </tr>
          </thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2">
            {#each months as m (m.periodYear + '-' + m.periodMonth)}
              <tr class="border-b border-slate-50 odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <th scope="row" class="px-3 py-2 text-left font-medium whitespace-nowrap text-slate-700">{periodLabel(m.periodYear, m.periodMonth)}</th>
                {#each columns as col (col.label)}
                  <td class="num text-right break-words {col.tone} {isNeg(col.get(m)) ? 'deficit-cell' : ''}">{Number(col.get(m)) === 0 ? '—' : currencyCells(col.get(m))}</td>
                {/each}
              </tr>
            {/each}
          </tbody>
          <tfoot class="[&_td]:px-3 [&_td]:py-2">
            <tr class="border-t-2 border-slate-200 bg-slate-100 font-semibold text-slate-900">
              <th scope="row" class="px-3 py-2 text-left">Total</th>
              {#each columns as col (col.label)}
                <td class="num text-right break-words {col.tone} {isNeg(col.total) ? 'deficit-cell' : ''}">{col.total ? currencyCells(col.total) : '—'}</td>
              {/each}
            </tr>
          </tfoot>
        </table>
      </div>

      <!-- Mobile/tablet: satu blok per bulan, tersusun ke bawah -->
      <div class="space-y-3 lg:hidden">
        {#each months as m (m.periodYear + '-' + m.periodMonth)}
          <section class="rounded-lg border border-slate-200 bg-white px-3 py-2" aria-label={periodLabel(m.periodYear, m.periodMonth)}>
            <h3 class="border-b border-slate-100 pb-1.5 text-sm font-semibold text-slate-900">{periodLabel(m.periodYear, m.periodMonth)}</h3>
            <dl class="divide-y divide-slate-50">
              {#each columns as col (col.label)}
                <div class="flex items-baseline justify-between gap-3 py-1.5">
                  <dt class="text-xs font-medium text-slate-600">{col.label}</dt>
                  <dd class="num text-right text-sm break-words {col.tone} {isNeg(col.get(m)) ? 'deficit-cell px-1' : ''}">{Number(col.get(m)) === 0 ? '—' : currencyCells(col.get(m))}</dd>
                </div>
              {/each}
            </dl>
          </section>
        {/each}
        <section class="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2" aria-label="Total">
          <h3 class="border-b border-slate-200 pb-1.5 text-sm font-semibold text-slate-900">Total</h3>
          <dl class="divide-y divide-slate-200/70">
            {#each columns as col (col.label)}
              <div class="flex items-baseline justify-between gap-3 py-1.5">
                <dt class="text-xs font-medium text-slate-600">{col.label}</dt>
                <dd class="num text-right text-sm font-semibold break-words text-slate-900 {col.tone} {isNeg(col.total) ? 'deficit-cell px-1' : ''}">{col.total ? currencyCells(col.total) : '—'}</dd>
              </div>
            {/each}
          </dl>
        </section>
      </div>
      <p class="mt-2 text-xs text-slate-500">Sel defisit ditandai merah. Tanggal acuan data: {formatDate(portfolio.generatedAt?.slice(0, 10))}.</p>
    {/if}
  </Card>
</div>

<NewProjectDialog bind:open={newOpen} onCreated={(id) => goto(`/projects/${id}`)} />

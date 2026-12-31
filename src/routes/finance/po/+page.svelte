<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import KpiCard from '$lib/components/ui/KpiCard.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import TermActionDialog from '$lib/components/dialogs/TermActionDialog.svelte';
  import { formatCurrency, formatDate } from '$lib/format';
  import { apiRequest, errorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { ClipboardList as ClipboardListIcon } from '@lucide/svelte';
  import { CircleCheck as CircleCheckIcon } from '@lucide/svelte';
  import { Landmark as LandmarkIcon } from '@lucide/svelte';
  import { HandCoins as HandCoinsIcon } from '@lucide/svelte';
  import { TriangleAlert as TriangleAlertIcon } from '@lucide/svelte';
  import { FINANCE_PO_STATUS_LABELS, PO_PAYMENT_TERM_STATUS_LABELS, PO_PAYMENT_METHOD_LABELS, FINANCE_PO_VIEW_LABELS } from '$lib/roles';
  const FINANCE_PO_FILTER_STATUSES = ['FORECAST','LUNAS','SEBAGIAN','BELUM_DIBAYAR','BELUM_BAYAR','GIRO_BEREDAR','JATUH_TEMPO','OVERDUE'] as const;
  const FINANCE_PO_METHOD_FILTERS = ['TRANSFER','GIRO','CASH'] as const;

  let { data } = $props();
  let override = $state<Record<string, any> | null>(null);
  const dataset = $derived(override ?? (data.data as Record<string, any>));
  const view = $derived(dataset.view ?? 'termin');
  const rows = $derived(dataset.rows ?? []);
  const terms = $derived(dataset.terms ?? []);
  const kpis = $derived(dataset.kpis ?? {});
  const filters = $derived(dataset.filters ?? { projects: [], vendors: [], statuses: [], methods: [], views: [] });
  const today = $derived(dataset.today ?? new Date().toISOString().slice(0, 10));

  // filter state
  let filter = $state({
    q: '', projectId: '', vendor: '', status: 'SEMUA', view: 'termin', method: 'SEMUA',
    dateFrom: '', dateTo: '', page: 1, pageSize: 25,
  });
  let loading = $state(false);
  let errorMsg = $state('');
  let termAction: { open: boolean; term: any } = $state({ open: false, term: null });
  let exportLoading = $state(false);

  const hasActiveFilter = $derived(filter.q || filter.projectId || filter.vendor || filter.status !== 'SEMUA' || filter.method !== 'SEMUA' || filter.dateFrom || filter.dateTo);

  async function load() {
    loading = true; errorMsg = '';
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) params.set(k, String(v)); });
    try {
      override = await apiRequest<Record<string, any>>(`/api/finance/po?${params}`);
    } catch (err) { errorMsg = 'Gagal memuat daftar PO. ' + errorMessage(err); toast.error(errorMsg); }
    finally { loading = false; }
  }

  async function exportExcel() {
    exportLoading = true;
    try {
      const params = new URLSearchParams();
      Object.entries(filter).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) params.set(k, String(v)); });
      const blob = await fetch(`/api/finance/po/export?${params}`, { credentials: 'include' }).then((r) => r.blob());
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `finance-po-${today}.xlsx`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Export Excel selesai.');
    } catch (err) { toast.error('Gagal ekspor Excel. ' + errorMessage(err)); }
    finally { exportLoading = false; }
  }

  function openTermAction(term: any) { termAction = { open: true, term }; }
</script>

<svelte:head><title>Semua PO | F2M</title></svelte:head>

<div class="space-y-5">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Semua PO</h1>
      <p class="mt-1 text-sm text-slate-600">Daftar Purchase Order lintas proyek beserta status pembayaran.</p>
    </div>
  </div>

  <!-- KPI Grid -->
  <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
    <KpiCard label="Total Nilai PO Aktif" value={formatCurrency(kpis.totalActivePoValue)}><ClipboardListIcon class="size-4" /></KpiCard>
    <KpiCard label="Total Sudah Dibayar" value={formatCurrency(kpis.totalPaid)} tone="positive"><CircleCheckIcon class="size-4" /></KpiCard>
    <KpiCard label="Giro Beredar" value={formatCurrency(kpis.totalGiroOutstanding)} hint={`${kpis.giroOutstandingCount} termin`} tone="violet"><LandmarkIcon class="size-4" /></KpiCard>
    <KpiCard label="Sisa Hutang" value={formatCurrency(kpis.remainingDebt)} tone="negative"><HandCoinsIcon class="size-4" /></KpiCard>
    <KpiCard label="Tagihan Jatuh Tempo/Overdue" value={formatCurrency(kpis.dueOrOverdueAmount)} tone={Number(kpis.dueOrOverdueAmount) > 0 ? 'danger' : 'default'}><TriangleAlertIcon class="size-4" /></KpiCard>
  </div>

  <!-- Filter & Pencarian -->
  <Card title="Filter &amp; Pencarian">
    {#snippet actions()}<Button variant="outline" size="sm" disabled={!hasActiveFilter} onclick={() => { filter = { q: '', projectId: '', vendor: '', status: 'SEMUA', view: 'termin', method: 'SEMUA', dateFrom: '', dateTo: '', page: 1, pageSize: 25 }; load(); }}>Reset Filter</Button>{/snippet}
    <div class="space-y-3">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Pencarian" htmlFor="fp-q"><Input id="fp-q" bind:value={filter.q} placeholder="No PO, vendor, termin, proyek…" /></Field>
        <Field label="Proyek" htmlFor="fp-proj"><Select id="fp-proj" bind:value={filter.projectId}><option value="">Semua</option>{#each filters.projects as p (p.id)}<option value={p.id}>{p.code} — {p.name}</option>{/each}</Select></Field>
        <Field label="Vendor / Supplier" htmlFor="fp-vend"><Select id="fp-vend" bind:value={filter.vendor}><option value="">Semua</option>{#each filters.vendors as v (v)}<option value={v}>{v}</option>{/each}</Select></Field>
        <Field label="Status Pembayaran" htmlFor="fp-st"><Select id="fp-st" bind:value={filter.status}><option value="SEMUA">Semua</option>{#each FINANCE_PO_FILTER_STATUSES as s (s)}<option value={s}>{FINANCE_PO_STATUS_LABELS[s] ?? s}</option>{/each}</Select></Field>
        <Field label="Metode Pembayaran" htmlFor="fp-meth"><Select id="fp-meth" bind:value={filter.method}><option value="SEMUA">Semua</option>{#each FINANCE_PO_METHOD_FILTERS as m (m)}<option value={m}>{PO_PAYMENT_METHOD_LABELS[m]}</option>{/each}</Select></Field>
        <Field label="Dari Tanggal Efektif" htmlFor="fp-df"><Input id="fp-df" type="date" bind:value={filter.dateFrom} /></Field>
        <Field label="Sampai Tanggal Efektif" htmlFor="fp-dt"><Input id="fp-dt" type="date" bind:value={filter.dateTo} /></Field>
      </div>
      <div class="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
        <div class="flex items-center gap-2">
          <span class="text-sm font-medium text-slate-700">Tampilan:</span>
          <div role="radiogroup" aria-label="Mode tampilan Semua PO" class="flex gap-1 rounded-lg bg-slate-100 p-1">
            {#each filters.views as v (v)}
              <button type="button" role="radio" aria-checked={filter.view === v} class="rounded-md px-3 py-1.5 text-sm font-medium transition {filter.view === v ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:bg-slate-200'}" onclick={() => { filter.view = v; filter.page = 1; load(); }}>{FINANCE_PO_VIEW_LABELS[v]}</button>
            {/each}
          </div>
        </div>
        <div class="flex-1"></div>
        <Button size="sm" onclick={exportExcel} loading={exportLoading}>⤓ Export Excel</Button>
      </div>
    </div>
  </Card>

  <!-- Daftar -->
  <Card title={filter.view === 'termin' ? 'Daftar Termin Pembayaran PO' : 'Daftar Purchase Order'} subtitle={filter.view === 'termin' ? `Menampilkan ${terms.length} dari ${dataset.totalTerms ?? terms.length} termin terfilter (tanggal acuan ${formatDate(today)}, WIB).` : `Menampilkan ${rows.length} dari ${dataset.totalPo ?? rows.length} PO terfilter (tanggal acuan ${formatDate(today)}, WIB).`}>
    {#snippet actions()}<span class="flex items-center gap-2"><Badge tone="info" dot>{filter.view === 'termin' ? 'Per Termin' : 'Per PO'}</Badge><Badge tone="slate">{filter.view === 'termin' ? (dataset.totalTerms ?? terms.length) : (dataset.totalPo ?? rows.length)}</Badge></span>{/snippet}
    {#if loading}
      <p class="py-6 text-center text-sm text-slate-500" role="status">Memuat data…</p>
    {:else if errorMsg}
      <Alert tone="danger" title="Gagal memuat daftar PO">{errorMsg}</Alert>
    {:else if (filter.view === 'termin' ? terms.length : rows.length) === 0}
      <EmptyState title={filter.view === 'termin' ? 'Belum ada termin yang cocok' : 'Belum ada PO yang cocok'} description={filter.view === 'termin' ? 'Tidak ada termin pembayaran yang sesuai dengan filter yang dipilih.' : 'Tidak ada Purchase Order yang sesuai dengan filter yang dipilih.'} />
    {:else}
      {#if filter.view === 'termin'}
        <div class="matrix-scroll">
          <table class="w-full min-w-[1100px] text-left text-sm">
            <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">No PO</th><th scope="col" class="px-3 py-2">Proyek</th><th scope="col" class="px-3 py-2">Vendor</th><th scope="col" class="px-3 py-2">Termin</th><th scope="col" class="px-3 py-2 text-right">Jumlah</th><th scope="col" class="px-3 py-2">Tanggal Efektif</th><th scope="col" class="px-3 py-2">Giro</th><th scope="col" class="px-3 py-2">Status</th><th scope="col" class="px-3 py-2 text-right">Aksi</th></tr></thead>
            <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
              {#each terms as t (t.id)}
                <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                  <td class="font-mono text-slate-700">{t.poNumber ?? '—'}</td>
                  <td>{t.projectName}</td>
                  <td>{t.vendor ?? '—'}</td>
                  <td>
                    <p class="font-medium">{t.label}</p>
                    {#if t.notes}<p class="truncate max-w-[160px] text-xs text-slate-500" title={t.notes}>{t.notes}</p>{/if}
                    <Badge tone="slate">{PO_PAYMENT_METHOD_LABELS[t.paymentMethod] ?? t.paymentMethod}</Badge>
                  </td>
                  <td class="num text-right font-semibold">{formatCurrency(t.amount)}</td>
                  <td>{formatDate(t.effectiveDate)}</td>
                  <td>{t.giroNumber ? `${t.giroNumber} (jatuh tempo ${formatDate(t.giroDueDate)})` : '—'}</td>
                  <td><StatusBadge kind="term" value={t.isLocked ? 'LUNAS' : t.status} /></td>
                  <td class="text-right">
                    {#if !t.isLocked}<Button variant="outline" size="sm" onclick={() => openTermAction(t)}>Tindakan</Button>{:else}<span class="text-xs text-slate-400">Terkunci</span>{/if}
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <div class="matrix-scroll">
          <table class="w-full min-w-[1200px] text-left text-sm">
            <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">No PO</th><th scope="col" class="px-3 py-2">Proyek</th><th scope="col" class="px-3 py-2">Vendor</th><th scope="col" class="px-3 py-2 text-right">Total Nilai</th><th scope="col" class="px-3 py-2 text-right">Sudah Dibayar</th><th scope="col" class="px-3 py-2 text-right">Giro Beredar</th><th scope="col" class="px-3 py-2 text-right">Sisa</th><th scope="col" class="px-3 py-2">Jatuh Tempo</th><th scope="col" class="px-3 py-2">Status</th><th scope="col" class="px-3 py-2 text-right">Aksi</th></tr></thead>
            <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
              {#each rows as r (r.id)}
                <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                  <td class="font-mono text-slate-700">{r.poNumber ?? '—'}<Badge tone={r.isForecast ? 'info' : 'success'} dot>{r.isForecast ? 'Forecast' : 'PO Resmi'}</Badge></td>
                  <td>{r.projectName}</td>
                  <td>{r.vendor ?? '—'}</td>
                  <td class="num text-right">{formatCurrency(r.poValue)}</td>
                  <td class="num text-right">{formatCurrency(r.paidAmount)}</td>
                  <td class="num text-right">{formatCurrency(r.giroOutstandingAmount)}</td>
                  <td class="num text-right">{formatCurrency(r.remainingAmount)}</td>
                  <td>{formatDate(r.nextDueDate)}</td>
                  <td><StatusBadge kind="po" value={r.status ?? (r.isForecast ? 'FORECAST' : 'RESMI')} /></td>
                  <td class="text-right"><Button variant="outline" size="sm" onclick={() => { /* buka dialog PO */ }}>Detail</Button></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}

      <!-- Pagination -->
      <div class="mt-4 flex justify-center gap-2">
        <Button variant="outline" size="sm" disabled={filter.page <= 1 || loading} onclick={() => { filter.page -= 1; load(); }}>Sebelumnya</Button>
        <span class="flex items-center px-3 text-sm text-slate-600">Halaman {filter.page} / {dataset.totalPages ?? 1}</span>
        <Button variant="outline" size="sm" disabled={filter.page >= (dataset.totalPages ?? 1) || loading} onclick={() => { filter.page += 1; load(); }}>Berikutnya</Button>
      </div>
    {/if}
  </Card>
</div>

{#if termAction.open && termAction.term}
<TermActionDialog bind:open={termAction.open} term={termAction.term} onSuccess={() => { termAction.open = false; termAction.term = null; load(); }} />
{/if}

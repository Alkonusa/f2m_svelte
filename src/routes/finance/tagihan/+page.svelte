<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import KpiCard from '$lib/components/ui/KpiCard.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { formatCurrency, formatDate, formatPercent } from '$lib/format';
  import { apiRequest, errorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { ReceiptText as ReceiptTextIcon } from '@lucide/svelte';
  import { CircleCheck as CircleCheckIcon } from '@lucide/svelte';
  import { Hourglass as HourglassIcon } from '@lucide/svelte';
  import { TriangleAlert as TriangleAlertIcon } from '@lucide/svelte';
  import { FINANCE_BILLING_STATUS_LABELS } from '$lib/roles';

  let { data } = $props();
  let override = $state<Record<string, any> | null>(null);
  const dataset = $derived(override ?? (data.data as Record<string, any>));
  const rows = $derived(dataset.rows ?? []);
  const kpis = $derived(dataset.kpis ?? {});
  const filters = $derived(dataset.filters ?? { projects: [], statuses: [] });
  const today = $derived(dataset.today ?? new Date().toISOString().slice(0, 10));

  let filter = $state({ q: '', projectId: '', status: 'SEMUA', dateFrom: '', dateTo: '', page: 1, pageSize: 25 });
  let loading = $state(false);
  let errorMsg = $state('');
  let exportLoading = $state(false);
  const hasActiveFilter = $derived(filter.q || filter.projectId || filter.status !== 'SEMUA' || filter.dateFrom || filter.dateTo);

  async function load() {
    loading = true; errorMsg = '';
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) params.set(k, String(v)); });
    try {
      override = await apiRequest<Record<string, any>>(`/api/finance/tagihan?${params}`);
    } catch (err) { errorMsg = 'Gagal memuat daftar tagihan. ' + errorMessage(err); toast.error(errorMsg); }
    finally { loading = false; }
  }

  async function exportExcel() {
    exportLoading = true;
    try {
      const params = new URLSearchParams();
      Object.entries(filter).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) params.set(k, String(v)); });
      const blob = await fetch(`/api/finance/tagihan/export?${params}`, { credentials: 'include' }).then((r) => r.blob());
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `finance-tagihan-${today}.xlsx`; a.click();
      URL.revokeObjectURL(url);
      toast.success('Export Excel selesai.');
    } catch (err) { toast.error('Gagal ekspor Excel. ' + errorMessage(err)); }
    finally { exportLoading = false; }
  }
</script>

<svelte:head><title>Semua Tagihan | F2M</title></svelte:head>

<div class="space-y-5">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Semua Tagihan</h1>
      <p class="mt-1 text-sm text-slate-600">Daftar tagihan kontrak lintas proyek beserta status bayar dan jatuh tempo.</p>
    </div>
  </div>

  <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard label="Total Tagihan" value={formatCurrency(kpis.totalAmount)}><ReceiptTextIcon class="size-4" /></KpiCard>
    <KpiCard label="Sudah Cair" value={formatCurrency(kpis.paidAmount)} tone="positive"><CircleCheckIcon class="size-4" /></KpiCard>
    <KpiCard label="Outstanding" value={formatCurrency(kpis.outstandingAmount)} tone="warning"><HourglassIcon class="size-4" /></KpiCard>
    <KpiCard label="Overdue" value={formatCurrency(kpis.overdueAmount)} hint={`${kpis.overdueCount} tagihan`} tone={kpis.overdueCount > 0 ? 'danger' : 'default'}><TriangleAlertIcon class="size-4" /></KpiCard>
  </div>

  <Card title="Filter &amp; Pencarian">
    {#snippet actions()}<Button variant="outline" size="sm" disabled={!hasActiveFilter} onclick={() => { filter = { q: '', projectId: '', status: 'SEMUA', dateFrom: '', dateTo: '', page: 1, pageSize: 25 }; load(); }}>Reset Filter</Button>{/snippet}
    <div class="space-y-3">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <Field label="Pencarian" htmlFor="fb-q"><Input id="fb-q" bind:value={filter.q} placeholder="No invoice, kontrak, proyek…" /></Field>
        <Field label="Proyek" htmlFor="fb-proj"><Select id="fb-proj" bind:value={filter.projectId}><option value="">Semua</option>{#each filters.projects as p (p.id)}<option value={p.id}>{p.code} — {p.name}</option>{/each}</Select></Field>
        <Field label="Status" htmlFor="fb-st"><Select id="fb-st" bind:value={filter.status}><option value="SEMUA">Semua</option>{#each Object.entries(FINANCE_BILLING_STATUS_LABELS) as [k, v] (k)}<option value={k}>{v}</option>{/each}</Select></Field>
        <Field label="Dari Tanggal" htmlFor="fb-df"><Input id="fb-df" type="date" bind:value={filter.dateFrom} /></Field>
        <Field label="Sampai Tanggal" htmlFor="fb-dt"><Input id="fb-dt" type="date" bind:value={filter.dateTo} /></Field>
      </div>
      <div class="flex justify-end pt-2"><Button size="sm" onclick={exportExcel} loading={exportLoading}>⤓ Export Excel</Button></div>
    </div>
  </Card>

  <Card title="Daftar Tagihan" subtitle={`Menampilkan ${rows.length} dari ${dataset.total ?? rows.length} tagihan terfilter (tanggal acuan ${formatDate(today)}, WIB).`}>
    {#snippet actions()}<span class="flex items-center gap-2"><Badge tone="slate">{rows.length} tagihan</Badge></span>{/snippet}
    {#if loading}<p class="py-6 text-center text-sm text-slate-500" role="status">Memuat data…</p>
    {:else if errorMsg}<Alert tone="danger" title="Gagal memuat daftar tagihan">{errorMsg}</Alert>
    {:else if rows.length === 0}<EmptyState title="Belum ada tagihan yang cocok" description="Tidak ada tagihan yang sesuai dengan filter yang dipilih." />
    {:else}
      <div class="matrix-scroll">
        <table class="w-full min-w-[980px] text-left text-sm">
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">Invoice / BAPP</th><th scope="col" class="px-3 py-2">Proyek</th><th scope="col" class="px-3 py-2">Kontrak</th><th scope="col" class="px-3 py-2">Periode</th><th scope="col" class="px-3 py-2">Diajukan</th><th scope="col" class="px-3 py-2">Jatuh Tempo</th><th scope="col" class="px-3 py-2">Cair</th><th scope="col" class="px-3 py-2 text-right">Nominal</th><th scope="col" class="px-3 py-2 text-right">% Ditagih</th><th scope="col" class="px-3 py-2">Status</th></tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            {#each rows as b (b.id)}
              <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <td class="font-medium text-slate-900">{b.invoiceNumber}</td>
                <td>{b.projectName}</td>
                <td>{b.contractName}</td>
                <td>{b.periodYear}/{String(b.periodMonth).padStart(2,'0')}</td>
                <td>{formatDate(b.submittedDate)}</td>
                <td>{formatDate(b.dueDate)}</td>
                <td>{b.paidDate ? formatDate(b.paidDate) : '—'}</td>
                <td class="num text-right font-semibold">{formatCurrency(b.amountNetto)}</td>
                <td class="num text-right">{b.billedProgressPct ? formatPercent(b.billedProgressPct) : '—'}</td>
                <td><span class="flex items-center gap-1.5"><StatusBadge kind="billing" value={b.displayStatus ?? b.status} />{#if b.isOverdue}<Badge tone="danger">Jatuh tempo</Badge>{/if}</span></td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <div class="mt-4 flex justify-center gap-2">
        <Button variant="outline" size="sm" disabled={filter.page <= 1 || loading} onclick={() => { filter.page -= 1; load(); }}>Sebelumnya</Button>
        <span class="flex items-center px-3 text-sm text-slate-600">Halaman {filter.page} / {dataset.totalPages ?? 1}</span>
        <Button variant="outline" size="sm" disabled={filter.page >= (dataset.totalPages ?? 1) || loading} onclick={() => { filter.page += 1; load(); }}>Berikutnya</Button>
      </div>
    {/if}
  </Card>
</div>

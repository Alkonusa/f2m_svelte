<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import KpiCard from '$lib/components/ui/KpiCard.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte'
  import EmptyState from '$lib/components/ui/EmptyState.svelte'
  import Alert from '$lib/components/ui/Alert.svelte'
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte'
  import Modal from '$lib/components/ui/Modal.svelte'
  import CashFlowChart from '$lib/components/ui/CashFlowChart.svelte'
  import BillingSubmitDialog from '$lib/components/dialogs/BillingSubmitDialog.svelte'
  import BillingPayDialog from '$lib/components/dialogs/BillingPayDialog.svelte'
  import { formatCurrency, formatDate, formatPercent, periodLabel } from '$lib/format'
  import { apiRequest, errorMessage } from '$lib/api'
  import { invalidateAll } from '$app/navigation'
  import { toast } from '$lib/components/ui/toast.svelte'
  import { FINANCE_BILLING_STATUS_LABELS } from '$lib/roles'

  let { data } = $props()
  const project = $derived(data.project as Record<string, any>)
  const billings = $derived(data.billings as Array<Record<string, any>>)
  const effectiveRole = $derived(((data as any).effectiveRole ?? (project as any).projectRole ?? (data as any).userRole) as string)
  const canManage = $derived(['ADMIN', 'KEUANGAN'].includes(effectiveRole))
  const cashFlow = $derived(data.cashFlow as Record<string, any> | null)
  const months = $derived(cashFlow?.months ?? [])
  const contracts = $derived(cashFlow?.contracts ?? [])
  const billingOptions = $derived((data as any).billingOptions as Record<string, any> | null)

  const totalRealized = $derived(contracts.reduce((a: number, c: any) => a + (c.months ?? []).reduce((x: number, m: any) => x + Number(m.realizedCashIn ?? 0), 0), 0))
  const submittedList = $derived(billings.filter((b) => b.status !== 'DRAFT'))
  const totalSubmitted = $derived(submittedList.reduce((a, b) => a + Number(b.amountNetto ?? 0), 0))
  const totalPaid = $derived(billings.filter((b) => b.status === 'LUNAS').reduce((a, b) => a + Number(b.amountNetto ?? 0), 0))
  const unbilled = $derived(Math.max(totalRealized - totalSubmitted, 0))
  const billingRate = $derived(totalRealized > 0 ? (totalSubmitted / totalRealized) * 100 : 0)
  const collectionRate = $derived(totalSubmitted > 0 ? (totalPaid / totalSubmitted) * 100 : 0)
  const dsoList = $derived(billings.filter((b) => b.status === 'LUNAS' && b.paidDate && b.submittedDate).map((b) => (Number(new Date(b.paidDate).getTime()) - Number(new Date(b.submittedDate).getTime())) / 86400000))
  const avgDso = $derived(dsoList.length ? Math.round(dsoList.reduce((a, b) => a + b, 0) / dsoList.length) : 0)
  const overdueCount = $derived(billings.filter((b) => b.isOverdue).length)
  const overdueAmount = $derived(billings.filter((b) => b.isOverdue).reduce((a, b) => a + Number(b.amountNetto ?? 0), 0))

  let billingSubmitOpen = $state(false)
  let payDialogOpen = $state(false)
  let payBilling: Record<string, any> | null = $state(null)

  const monthKey = (d: any) => { const dt = new Date(d); return dt.getFullYear() * 100 + dt.getMonth() + 1; };
  const submittedByMonth = $derived(months.map((m: any) => billings.filter((b) => b.status !== 'DRAFT' && b.submittedDate && monthKey(b.submittedDate) === m.periodYear * 100 + m.periodMonth).reduce((a, b) => a + Number(b.amountNetto ?? 0), 0)))
  const paidByMonth = $derived(months.map((m: any) => billings.filter((b) => b.status === 'LUNAS' && b.paidDate && monthKey(b.paidDate) === m.periodYear * 100 + m.periodMonth).reduce((a, b) => a + Number(b.amountNetto ?? 0), 0), 0))
  const unbilledCum = $derived.by(() => { const u: number[] = []; let acc = 0; months.forEach((m: any, i: number) => { acc = Math.max(acc + Number(m.cashInRealized ?? 0) - submittedByMonth[i], 0); u.push(acc); }); return u; })
  const outstandingCum = $derived.by(() => { const o: number[] = []; let acc = 0; months.forEach((m: any, i: number) => { acc = Math.max(acc + submittedByMonth[i] - paidByMonth[i], 0); o.push(acc); }); return o; })

  function openBillingSubmit() { billingSubmitOpen = true }
  function openPay(b: Record<string, any>) { payBilling = b; payDialogOpen = true }
</script>

<svelte:head><title>Penagihan &amp; Cash In — {project.name} | F2M</title></svelte:head>

<div class="space-y-5">
  <!-- A. KPI Grid -->
  <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard label="Belum Ditagih (Unbilled)" value={formatCurrency(unbilled)} hint={`Siap tagih ${formatCurrency(String(totalRealized))}`} tone="info"><span aria-hidden="true">▤</span></KpiCard>
    <KpiCard label="Billing Rate" value={`${billingRate.toFixed(2)}%`} hint={`Diajukan ${formatCurrency(String(totalSubmitted))}`} tone="warning"><span aria-hidden="true">%</span></KpiCard>
    <KpiCard label="Collection Rate" value={`${collectionRate.toFixed(2)}%`} hint={`Cair ${formatCurrency(String(totalPaid))}`} tone="positive"><span aria-hidden="true">✓</span></KpiCard>
    <KpiCard label="Rata-rata Hari Cair (DSO)" value={`${avgDso} hari`} hint={overdueCount > 0 ? `Tagihan jatuh tempo: ${overdueCount} • ${formatCurrency(overdueAmount)}` : 'Tidak ada tagihan jatuh tempo'} tone={overdueCount > 0 ? 'warning' : 'default'}><span aria-hidden="true">⏱</span></KpiCard>
  </div>

  <!-- B. Grafik Perbandingan Penagihan -->
  <Card title="Grafik Perbandingan Penagihan" subtitle="Rencana Tagihan vs Siap Tagih vs Diajukan vs Cair per bulan.">
    {#snippet actions()}<Badge tone="slate">{months.length} bulan</Badge>{/snippet}
    <CashFlowChart
      labels={months.map((m: any) => periodLabel(m.periodYear, m.periodMonth))}
      ariaLabel={`Grafik perbandingan 4 seri penagihan: ${months.length} bulan.`}
      emptyText="Belum ada data penagihan untuk digambarkan."
      series={[
        { label: 'Rencana Tagihan', data: months.map((m: any) => Number(m.totalCashIn ?? 0)), color: '#10b981' },
        { label: 'Siap Tagih', data: months.map((m: any) => Number(m.cashInRealized ?? 0)), color: '#6ee7b7' },
        { label: 'Diajukan', data: submittedByMonth, color: '#f59e0b' },
        { label: 'Cair', data: paidByMonth, color: '#4f46e5' },
      ]}
    />
  </Card>

  <!-- C. Matriks Cash In & Penagihan Bulanan -->
  <Card title="Matriks Cash In &amp; Penagihan Bulanan" subtitle="Jeda waktu progres → invoice → pembayaran terlihat per kolom periode.">
    {#snippet actions()}<Badge tone="slate">{months.length} bulan</Badge>{/snippet}
    <div class="flex flex-wrap gap-2 text-xs text-slate-600 mb-2">
      <span class="flex items-center gap-1"><Badge tone="success" dot>Rencana Tagihan</Badge></span>
      <span class="flex items-center gap-1"><Badge tone="emerald" dot>Siap Tagih</Badge></span>
      <span class="flex items-center gap-1"><Badge tone="amber" dot>Diajukan</Badge></span>
      <span class="flex items-center gap-1"><Badge tone="indigo" dot>Cair</Badge></span>
      <span class="text-slate-500">Unbilled & Outstanding dihitung kumulatif</span>
    </div>
    {#if months.length === 0}
      <EmptyState title="Belum ada data penagihan" description="Tambahkan kontrak dan isi progres untuk menghasilkan data penagihan." />
    {:else}
      <div class="matrix-scroll max-h-[560px]">
        <table class="w-full min-w-[1180px] text-left text-sm">
          <caption class="sr-only">Matriks penagihan bulanan</caption>
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="sticky-col px-3 py-2">Komponen / Periode</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<th scope="col" class="px-3 py-2 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}<th scope="col" class="px-3 py-2 text-right">Kumulatif</th></tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">Rencana Tagihan</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-emerald-700">{formatCurrency(m.totalCashIn)}</td>{/each}<td class="num text-right font-semibold text-emerald-700">{formatCurrency(cashFlow?.totals?.totalCashIn ?? '0')}</td></tr>
            <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">Realisasi Siap Tagih</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-emerald-700">{formatCurrency(m.cashInRealized)}</td>{/each}<td class="num text-right font-semibold text-emerald-700">{formatCurrency(cashFlow?.totals?.totalCashInRealized ?? '0')}</td></tr>
            <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">Pengajuan Tagihan (DIAJUKAN)</th>{#each months as m, idx (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-amber-700">{submittedByMonth[idx] ? formatCurrency(String(submittedByMonth[idx])) : '—'}</td>{/each}<td class="num text-right font-semibold text-amber-700">{formatCurrency(String(totalSubmitted))}</td></tr>
            <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">Pembayaran / Cash In Aktual (LUNAS)</th>{#each months as m, idx (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-indigo-700">{paidByMonth[idx] ? formatCurrency(String(paidByMonth[idx])) : '—'}</td>{/each}<td class="num text-right font-semibold text-indigo-700">{formatCurrency(String(totalPaid))}</td></tr>
            <tr class="bg-amber-50 font-semibold"><th scope="row" class="sticky-col px-3 py-2 text-left text-amber-800">Unbilled Work (Kumulatif)</th>{#each months as m, idx (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-amber-700">{formatCurrency(String(unbilledCum[idx]))}</td>{/each}<td class="num text-right font-semibold text-amber-800">{formatCurrency(String(unbilled))}</td></tr>
            <tr class="bg-indigo-50 font-semibold"><th scope="row" class="sticky-col px-3 py-2 text-left text-indigo-800">Outstanding Tagihan (Kumulatif)</th>{#each months as m, idx (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-indigo-700">{formatCurrency(String(outstandingCum[idx]))}</td>{/each}<td class="num text-right font-semibold text-indigo-800">{formatCurrency(String(Math.max(totalSubmitted - totalPaid, 0)))}</td></tr>
          </tbody>
        </table>
      </div>
    {/if}
  </Card>

  <!-- D. Daftar Pengajuan & Pembayaran Tagihan -->
  <Card title="Daftar Pengajuan &amp; Pembayaran Tagihan" subtitle="Tagihan parsial didukung; status DIAJUKAN dapat diubah menjadi LUNAS saat uang cair.">
    {#snippet actions()}{#if canManage}<Button size="sm" onclick={openBillingSubmit}>＋ Ajukan Tagihan</Button>{/if}{/snippet}
    {#if billings.length === 0}
      <EmptyState title="Belum ada tagihan" description="Ajukan tagihan pertama dari kontrak yang sudah memiliki kontrak aktif.">
        {#snippet action()}{#if canManage}<Button onclick={openBillingSubmit}>Ajukan Tagihan</Button>{/if}{/snippet}
      </EmptyState>
    {:else}
      <div class="matrix-scroll">
        <table class="w-full min-w-[980px] text-left text-sm">
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">Invoice / BAPP</th><th scope="col" class="px-3 py-2">Kontrak</th><th scope="col" class="px-3 py-2">Periode</th><th scope="col" class="px-3 py-2">Diajukan</th><th scope="col" class="px-3 py-2">Jatuh Tempo</th><th scope="col" class="px-3 py-2">Cair</th><th scope="col" class="px-3 py-2 text-right">Nominal</th><th scope="col" class="px-3 py-2 text-right">% Ditagih</th><th scope="col" class="px-3 py-2">Status</th><th scope="col" class="px-3 py-2 text-right">Aksi</th></tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            {#each billings as b (b.id)}
              <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <td class="font-medium text-slate-900">{b.invoiceNumber}</td>
                <td>{b.contractName}</td>
                <td>{periodLabel(b.periodYear, b.periodMonth)}</td>
                <td>{formatDate(b.submittedDate)}</td>
                <td>{formatDate(b.dueDate)}</td>
                <td>{b.paidDate ? formatDate(b.paidDate) : '—'}</td>
                <td class="num text-right font-semibold">{formatCurrency(b.amountNetto)}</td>
                <td class="num text-right">{b.billedProgressPct ? formatPercent(b.billedProgressPct) : '—'}</td>
                <td>
                  <span class="flex items-center gap-1.5">
                    <StatusBadge kind="billing" value={b.displayStatus ?? b.status} />
                    {#if b.isOverdue}<Badge tone="danger">Jatuh tempo</Badge>{/if}
                  </span>
                </td>
                <td class="text-right">
                  <div class="flex justify-end gap-1.5">
                    {#if canManage && b.status === 'DIAJUKAN'}<Button variant="outline" size="sm" onclick={() => openPay(b)}>💼 Catat Pembayaran</Button>{/if}
                    {#if effectiveRole === 'ADMIN'}<Button variant="ghost" size="sm" class="text-rose-600 hover:bg-rose-50" onclick={async () => { if (confirm(`Hapus tagihan "${b.invoiceNumber}"?`)) { try { await apiRequest(`/api/projects/${project.id}/billings`, { method: 'POST', body: JSON.stringify({ action: 'delete-billing', payload: { billingId: b.id } }) }); toast.success('Tagihan dihapus.'); } catch (e) { toast.error('Gagal menghapus tagihan. ' + errorMessage(e)); } } }}>Hapus</Button>{/if}
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</div>

{#if billingSubmitOpen}
  <BillingSubmitDialog
    bind:open={billingSubmitOpen}
    projectId={project.id}
    projectCode={billingOptions?.projectCode ?? project.code ?? ''}
    options={billingOptions?.options ?? []}
    mainContractName={billingOptions?.mainContract?.name ?? ''}
    mainContractError={billingOptions?.error ?? (billingOptions === null ? 'Gagal memuat opsi tagihan. Muat ulang halaman.' : '')}
    onClose={() => (billingSubmitOpen = false)}
    onSuccess={async () => { billingSubmitOpen = false; await invalidateAll(); }}
  />
{/if}

{#if payDialogOpen && payBilling}
<BillingPayDialog bind:open={payDialogOpen} projectId={project.id} billingId={payBilling.id} invoiceNumber={payBilling.invoiceNumber} onClose={() => { payDialogOpen = false; payBilling = null; }} onSuccess={async () => { payDialogOpen = false; payBilling = null; await invalidateAll(); }} />
{/if}

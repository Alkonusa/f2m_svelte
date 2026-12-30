<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import CashFlowChart from '$lib/components/ui/CashFlowChart.svelte';
  import TermActionDialog from '$lib/components/dialogs/TermActionDialog.svelte';
  import { formatCurrency, formatDate, periodLabel } from '$lib/format';
  import { apiRequest, errorMessage } from '$lib/api';
  import { invalidateAll } from '$app/navigation';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { FINANCE_PO_STATUS_LABELS, PO_PAYMENT_TERM_STATUS_LABELS, PO_PAYMENT_METHOD_LABELS } from '$lib/roles';

  let { data } = $props();
  const project = data.project as Record<string, any>;
  const cashFlow = data.cashFlow as Record<string, any> | null;
  const procurement = data.procurement as Record<string, any> | null;
  const effectiveRole = ((data as any).effectiveRole ?? (project as any).projectRole ?? (data as any).userRole) as string;
  const canManageFinance = ['ADMIN', 'KEUANGAN'].includes(effectiveRole);
  const months = cashFlow?.months ?? [];
  const contracts = cashFlow?.contracts ?? [];
  const items = cashFlow?.items ?? [];
  const reconciliation = cashFlow?.reconciliation ?? { isBalanced: true, totalVariance: '0', items: [] };
  const closedPeriods = cashFlow?.closedPeriods ?? [];
  const hasDeficit = cashFlow?.hasDeficitAlert === true;
  const firstDeficit = cashFlow?.firstDeficitPeriod;
  const warnings = (cashFlow?.warnings ?? []) as string[];
  const progress = cashFlow?.progress ?? { isComplete: false, incompleteContracts: [] };
  const openingBalance = cashFlow?.openingBalance ?? '0';

  let termAction: { open: boolean; term: any } = $state({ open: false, term: null });

  function openTermAction(term: any) { termAction = { open: true, term }; }
  const pKey = (cid: string, y: number, m: number) => `${cid}|${y}-${m}`;
  let planValues = $state<Record<string, string>>({});
  let realizationValues = $state<Record<string, string>>({});
  for (const c of contracts) for (const cm of (c.months ?? [])) {
    if (cm.cumulativeProgress != null && cm.cumulativeProgress !== '') planValues[pKey(c.contractId, cm.periodYear, cm.periodMonth)] = String(cm.cumulativeProgress);
    if (cm.realizationProgress != null && cm.realizationProgress !== '' && Number(cm.realizationProgress) !== 0) realizationValues[pKey(c.contractId, cm.periodYear, cm.periodMonth)] = String(cm.realizationProgress);
  }
  let savingPlans = $state(false); let savingReal = $state(false);
  async function saveProgress(kind: 'plan' | 'realization') {
    const busy = kind === 'plan' ? savingPlans : savingReal;
    if (busy) return;
    if (kind === 'plan') savingPlans = true; else savingReal = true;
    try {
      const values = kind === 'plan' ? planValues : realizationValues;
      const action = kind === 'plan' ? 'save-progress' : 'save-realization-progress';
      for (const c of contracts) {
        const plans = months.map((m: any) => ({ periodYear: m.periodYear, periodMonth: m.periodMonth, cumulativeProgress: (values[pKey(c.contractId, m.periodYear, m.periodMonth)] ?? '').trim() })).filter((x: any) => x.cumulativeProgress !== '');
        if (plans.length === 0) continue;
        await apiRequest(`/api/projects/${project.id}/cashflow`, { method: 'POST', body: JSON.stringify({ action, payload: { contractId: c.contractId, plans, replaceMissing: true } }) });
      }
      toast.success(kind === 'plan' ? 'Rencana progres disimpan.' : 'Realisasi progres disimpan.');
      await invalidateAll();
    } catch (e) { toast.error('Gagal menyimpan progres. ' + errorMessage(e)); }
    finally { if (kind === 'plan') savingPlans = false; else savingReal = false; }
  }
</script>

<svelte:head><title>Matriks Cash Flow &amp; Progres — {project.name} | F2M</title></svelte:head>

<div class="space-y-5">
  <!-- A. Ringkasan Atas -->
  <div class="flex flex-wrap items-center gap-2">
    <Badge tone="info" dot>Mode: Rencana (Proyeksi)</Badge>
    <Badge tone="slate">{months.length} bulan</Badge>
    <Badge tone={progress.isComplete ? 'success' : 'warning'}>{progress.isComplete ? 'Progres lengkap' : 'Progres belum lengkap'}</Badge>
    {#if hasDeficit}<Badge tone="danger">⚠ Defisit kas</Badge>{/if}
    {#if reconciliation.isBalanced}<Badge tone="success" dot>CQ = 0</Badge>{:else}<Badge tone="danger" dot>CQ ≠ 0 ({reconciliation.unbalancedCount} item)</Badge>{/if}
  </div>

  {#if hasDeficit && firstDeficit}
    <Alert tone="danger" title="Peringatan defisit kas">Bulan pertama defisit: {periodLabel(firstDeficit.periodYear, firstDeficit.periodMonth, 'long')} — saldo kumulatif negatif.</Alert>
  {/if}
  {#if warnings.length}
    <Alert tone="warning" title="Peringatan arus kas"><ul class="mt-1 ml-4 list-disc space-y-0.5 text-sm">{#each warnings as w (w)}<li>{w}</li>{/each}</ul></Alert>
  {/if}

  <!-- B. Grafik -->
  <div class="grid gap-4 xl:grid-cols-2">
    <Card title="Arus Kas Proyek" subtitle="Rencana vs realisasi Cash In/Out. Saldo kumulatif proyeksi & realisasi.">
      <CashFlowChart
        labels={months.map((m: any) => periodLabel(m.periodYear, m.periodMonth))}
        ariaLabel={`Grafik arus kas proyek ${project.name} selama ${months.length} bulan.`}
        emptyText="Belum ada data arus kas untuk digambarkan."
        series={[
          { label: 'Cash In Rencana', data: months.map((m: any) => Number(m.totalCashIn)), color: '#10b981' },
          { label: 'Cash Out Rencana', data: months.map((m: any) => Number(m.totalCashOut)), color: '#fb7185' },
          { label: 'Cash In Realisasi', data: months.map((m: any) => Number(m.cashInRealized ?? 0)), color: '#34d399' },
          { label: 'Cash Out Realisasi', data: months.map((m: any) => Number(m.cashOutRealized ?? 0)), color: '#f87171' },
          { label: 'Saldo Proyeksi', data: months.map((m: any) => Number(m.cumulativeCashBalance)), color: '#4f46e5', kind: 'line' },
          { label: 'Saldo Realisasi', data: months.map((m: any) => Number(m.cumulativeCashBalanceRealized ?? 0)), color: '#64748b', kind: 'line' },
        ]} />
    </Card>
    <Card title="Progres Kumulatif" subtitle="Progres kumulatif per kontrak. Kurva-S menggambarkan capaian rencana.">
      <CashFlowChart
        labels={months.map((m: any) => periodLabel(m.periodYear, m.periodMonth))}
        ariaLabel={`Grafik progres kumulatif proyek ${project.name} selama ${months.length} bulan.`}
        emptyText="Belum ada data progres untuk digambarkan."
        series={contracts.map((c: any, i: number) => ({
          label: c.contractName,
          data: months.map((m: any, mi: number) => {
            const cm = c.months?.[mi];
            return cm?.cumulativeProgress ? Number(cm.cumulativeProgress) : null;
          }),
          color: ['#4f46e5','#10b981','#fb7185','#f59e0b','#8b5cf6','#ec4899'][i % 6],
          kind: 'line',
          fill: false,
        }))} />
    </Card>
  </div>

  <!-- C. Matriks Cash Flow Bulanan -->
  <Card title="Matriks Cash Flow Bulanan" subtitle="Cash In dari termin kontrak, Cash Out dari jadwal pembayaran PO. Baris dan kolom defisit ditandai merah.">
    {#snippet actions()}<span class="flex items-center gap-2"><Badge tone="info" dot>Mode: Rencana (Proyeksi)</Badge><Badge tone="slate">{months.length} bulan</Badge><Badge tone="danger" dot>Defisit</Badge></span>{/snippet}
    {#if months.length === 0}
      <EmptyState title="Belum ada data arus kas" description="Belum ada jadwal pembayaran PO. Tambahkan item PO pada tab Schedule MOS & Pengadaan agar jadwal DP dan pelunasan terbentuk." />
    {:else}
      <div class="matrix-scroll max-h-[560px]">
        <table class="w-full min-w-[820px] text-left text-sm">
          <caption class="sr-only">Matriks cash flow bulanan proyek</caption>
          <thead>
            <tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700">
              <th scope="col" class="sticky-col px-3 py-2">Komponen / Periode</th>
              {#each months as m (m.periodYear + '-' + m.periodMonth)}<th scope="col" class="px-3 py-2 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}
              <th scope="col" class="px-3 py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            <!-- Cash In per kontrak -->
            {#each contracts as c (c.contractId)}
              <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700 flex items-center gap-2">
                  <StatusBadge kind="po" value={c.contractType ?? 'UTAMA'} />
                  {c.contractName}
                </th>
                {#each months as m (m.periodYear + '-' + m.periodMonth)}
                  {@const cm = c.months?.[m.periodYear + '-' + m.periodMonth] ?? c.months?.[months.indexOf(m)]}
                  <td class="num text-right text-emerald-700 {cm?.isCumulativeDeficit ? 'deficit-cell' : ''}">{cm?.totalCashIn && Number(cm.totalCashIn) !== 0 ? formatCurrency(cm.totalCashIn) : '—'}</td>
                {/each}
                <td class="num text-right font-semibold text-emerald-700">{formatCurrency(c.totalCashIn)}</td>
              </tr>
            {/each}
            <tr class="bg-emerald-50 font-semibold">
              <th scope="row" class="sticky-col px-3 py-2 text-left text-emerald-800">Total Cash In</th>
              {#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-emerald-700">{formatCurrency(m.totalCashIn)}</td>{/each}
              <td class="num text-right font-semibold text-emerald-800">{formatCurrency(cashFlow?.totals?.totalCashIn ?? '0')}</td>
            </tr>
            <!-- Cash Out per item -->
            {#each items as it (it.purchaseOrderItemId)}
              <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700 flex items-center gap-2">
                  <span class="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded ring-1 ring-slate-200">{it.itemCode}</span>
                  {it.description}
                </th>
                {#each months as m (m.periodYear + '-' + m.periodMonth)}
                  {@const pm = it.periods?.find((p: any) => p.periodYear === m.periodYear && p.periodMonth === m.periodMonth)}
                  <td class="num text-right {pm?.isLocked ? 'text-slate-400' : ''} {pm?.isCumulativeDeficit ? 'deficit-cell' : ''}">
                    {#if pm}<span class="flex items-center gap-1"><StatusBadge kind="term" value={pm.termStatus ?? 'BELUM_BAYAR'} /> {formatCurrency(pm.amount)}</span>{:else}—{/if}
                  </td>
                {/each}
                <td class="num text-right font-semibold text-rose-700">{formatCurrency(it.periods?.reduce((a: number, p: any) => a + Number(p.amount ?? 0), 0) ?? 0)}</td>
              </tr>
            {/each}
            {#if items.length === 0}
              <tr><td colspan={months.length + 2} class="px-3 py-8 text-center text-slate-500">Belum ada jadwal pembayaran PO. Tambahkan item PO pada tab Schedule MOS &amp; Pengadaan agar jadwal DP dan pelunasan terbentuk.</td></tr>
            {/if}
            <tr class="bg-rose-50 font-semibold">
              <th scope="row" class="sticky-col px-3 py-2 text-left text-rose-800">Total Cash Out</th>
              {#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-rose-700">{formatCurrency(m.totalCashOut)}</td>{/each}
              <td class="num text-right font-semibold text-rose-800">{formatCurrency(cashFlow?.totals?.totalCashOut ?? '0')}</td>
            </tr>
            <tr class="bg-slate-50 font-semibold">
              <th scope="row" class="sticky-col px-3 py-2 text-left text-slate-800">Nett Cash Flow</th>
              {#each months as m (m.periodYear + '-' + m.periodMonth)}
                <td class="num text-right {Number(m.nettCashFlow) < 0 ? 'deficit-cell text-rose-700' : 'text-slate-900'}">{formatCurrency(m.nettCashFlow)}</td>
              {/each}
              <td class="num text-right font-semibold text-slate-900">{formatCurrency(cashFlow?.totals?.totalNettCashFlow ?? '0')}</td>
            </tr>
            <tr class="bg-slate-50 font-semibold">
              <th scope="row" class="sticky-col px-3 py-2 text-left text-slate-800">Saldo Kumulatif (Proyeksi)</th>
              {#each months as m (m.periodYear + '-' + m.periodMonth)}
                <td class="num text-right {m.isCumulativeDeficit ? 'deficit-cell' : ''}">{formatCurrency(m.cumulativeCashBalance)}</td>
              {/each}
              <td class="num text-right font-semibold text-slate-800">{formatCurrency(cashFlow?.totals?.closingCashBalance ?? '0')}</td>
            </tr>
          </tbody>
        </table>
      </div>
    {/if}
  </Card>

  <!-- D. Realisasi -->
  <Card title="Matriks Cash Flow Bulanan — Realisasi" subtitle="Cash In dari Realisasi Progres Kumulatif, Cash Out dari termin PO berstatus LUNAS.">
    {#snippet actions()}<Badge tone="slate">{months.length} bulan</Badge>{/snippet}
    <div class="matrix-scroll max-h-[560px]">
      <table class="w-full min-w-[820px] text-left text-sm">
        <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="sticky-col px-3 py-2">Komponen / Periode</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<th scope="col" class="px-3 py-2 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}<th scope="col" class="px-3 py-2 text-right">Total</th></tr></thead>
        <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
          {#each contracts as c (c.contractId)}
            <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">{c.contractName} (Realisasi)</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-emerald-700">{c.months?.[months.indexOf(m)]?.realizedCashIn && Number(c.months[months.indexOf(m)]?.realizedCashIn) !== 0 ? formatCurrency(c.months[months.indexOf(m)]?.realizedCashIn) : '—'}</td>{/each}<td class="num text-right font-semibold text-emerald-700">{formatCurrency(c.totalRealizedCashIn)}</td></tr>
          {/each}
          <tr class="bg-emerald-50 font-semibold"><th scope="row" class="sticky-col px-3 py-2 text-left text-emerald-800">Total Cash In Realisasi</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="num text-right text-emerald-700">{formatCurrency(m.cashInRealized)}</td>{/each}<td class="num text-right font-semibold text-emerald-800">{formatCurrency(cashFlow?.totals?.totalCashInRealized ?? '0')}</td></tr>
          {#each items as it (it.purchaseOrderItemId)}
            <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">{it.itemCode} — {it.description} (Realisasi)</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}{@const pm = it.periods?.find((p: any) => p.periodYear === m.periodYear && p.periodMonth === m.periodMonth)}<td class="num text-right">{pm?.isPaid ? formatCurrency(pm.amount) : '—'}</td>{/each}<td class="num text-right font-semibold text-rose-700">{formatCurrency(it.periods?.filter((p: any) => p.isPaid).reduce((a: number, p: any) => a + Number(p.amount ?? 0), 0) ?? 0)}</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  </Card>

  <!-- E. Progres Rencana & Realisasi -->
  <div class="grid gap-4 xl:grid-cols-2">
    <Card title="Rencana Progres Kumulatif" subtitle={canManageFinance ? "Isi persentase kumulatif (0–100) per bulan, lalu tekan Simpan Progres. Nilai kosong menghapus rencana bulan tersebut." : "Hanya ADMIN/KEUANGAN yang dapat mengubah rencana progres."}>
      {#if contracts.length === 0}
        <EmptyState title="Belum ada kontrak" description="Tambahkan kontrak untuk mengisi progres." />
      {:else}
        <div class="matrix-scroll max-h-[560px]">
          <table class="w-full min-w-[720px] text-left text-sm">
            <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="sticky-col px-3 py-2">Kontrak</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<th scope="col" class="px-3 py-2 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}</tr></thead>
            <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
              {#each contracts as c (c.contractId)}
                <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">{c.contractName}</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="px-3 py-2"><input type="number" min="0" max="100" step="0.1" class="w-full h-8 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm text-right text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200" placeholder="—" aria-label={`Progres kumulatif ${c.contractName} ${periodLabel(m.periodYear, m.periodMonth)}`} bind:value={() => planValues[pKey(c.contractId, m.periodYear, m.periodMonth)] ?? '', (v: string) => { planValues[pKey(c.contractId, m.periodYear, m.periodMonth)] = v; }} disabled={!canManageFinance} /></td>{/each}</tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="mt-3 flex justify-end"><Button variant={canManageFinance ? 'primary' : 'outline'} disabled={!canManageFinance} loading={savingPlans} onclick={() => saveProgress('plan')}>Simpan Progres</Button></div>
      {/if}
    </Card>
    <Card title="Realisasi Progres Kumulatif" subtitle={canManageFinance ? "Isi persentase realisasi kumulatif (0–100) per bulan, lalu tekan Simpan Realisasi. Nilai kosong menghapus realisasi bulan tersebut." : "Hanya ADMIN/KEUANGAN yang dapat mengubah realisasi progres."}>
      {#if contracts.length === 0}<EmptyState title="Belum ada kontrak" description="Tambahkan kontrak pada tab Master Kontrak." />{:else}
        <div class="matrix-scroll max-h-[560px]">
          <table class="w-full min-w-[720px] text-left text-sm">
            <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="sticky-col px-3 py-2">Kontrak</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<th scope="col" class="px-3 py-2 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}</tr></thead>
            <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
              {#each contracts as c (c.contractId)}
                <tr class="odd:bg-white even:bg-slate-50/60"><th scope="row" class="sticky-col px-3 py-2 text-left font-medium text-slate-700">{c.contractName}</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<td class="px-3 py-2"><input type="number" min="0" max="100" step="0.1" class="w-full h-8 rounded-lg border border-slate-300 bg-white px-2 py-1 text-sm text-right text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200" placeholder="—" aria-label={`Realisasi progres kumulatif ${c.contractName} ${periodLabel(m.periodYear, m.periodMonth)}`} bind:value={() => realizationValues[pKey(c.contractId, m.periodYear, m.periodMonth)] ?? '', (v: string) => { realizationValues[pKey(c.contractId, m.periodYear, m.periodMonth)] = v; }} disabled={!canManageFinance} /></td>{/each}</tr>
              {/each}
            </tbody>
          </table>
        </div>
        <div class="mt-3 flex justify-end"><Button variant={canManageFinance ? 'primary' : 'outline'} disabled={!canManageFinance} loading={savingReal} onclick={() => saveProgress('realization')}>Simpan Realisasi</Button></div>
      {/if}
    </Card>
  </div>

  <!-- F. Rincian Cash In per Kontrak -->
  <Card title="Rincian Cash In per Kontrak" subtitle="Uang rencana = bruto progres rencana. Uang Realisasi, Pot. DP, Retensi, Netto, Cash In dihitung dari realisasi. DP awal tetap diperhitungkan.">
    {#if contracts.length === 0}<EmptyState title="Belum ada kontrak" description="Tambahkan kontrak pada tab Master Kontrak & Lead-Time." />{:else}
      <div class="matrix-scroll max-h-[560px]">
        <table class="w-full min-w-[1000px] text-left text-sm">
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="sticky-col px-3 py-2">Kontrak / Periode</th><th scope="col" class="px-3 py-2 text-right">% Progres</th><th scope="col" class="px-3 py-2 text-right">Bruto</th><th scope="col" class="px-3 py-2 text-right">Pot. DP</th><th scope="col" class="px-3 py-2 text-right">Retensi</th><th scope="col" class="px-3 py-2 text-right">Netto</th><th scope="col" class="px-3 py-2 text-right">Cash In</th></tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            {#each contracts as c (c.contractId)}
              {#each months as m (m.periodYear + '-' + m.periodMonth)}
                {@const cm = c.months?.[months.indexOf(m)]}
                <tr class="odd:bg-white even:bg-slate-50/60"><td class="sticky-col px-3 py-2 flex items-center gap-2"><StatusBadge kind="po" value={c.contractType ?? 'UTAMA'} />{c.contractName} — {periodLabel(m.periodYear, m.periodMonth)}</td><td class="num text-right">{cm?.cumulativeProgress ?? '—'}</td><td class="num text-right">{formatCurrency(cm?.grossProgressAmount ?? '0')}</td><td class="num text-right">{formatCurrency(cm?.dpRecoveryAmount ?? '0')}</td><td class="num text-right">{formatCurrency(cm?.retentionAmount ?? '0')}</td><td class="num text-right">{formatCurrency(cm?.netProgressAmount ?? '0')}</td><td class="num text-right">{formatCurrency(cm?.totalCashIn ?? '0')}</td></tr>
              {/each}
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>

  <!-- G. Rincian Cash Out per Item PO -->
  <Card title="Rincian Cash Out per Item PO" subtitle="Termin PO, tanggal efektif, status.">
    {#if items.length === 0}
      <EmptyState title="Belum ada jadwal pembayaran" description="Buat item PO dengan target MOS agar jadwal DP dan pelunasan terbentuk." />
    {:else}
      <div class="matrix-scroll max-h-[560px]">
        <table class="w-full min-w-[1100px] text-left text-sm">
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="sticky-col px-3 py-2">Item / Termin</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}<th scope="col" class="px-3 py-2 text-right">{periodLabel(m.periodYear, m.periodMonth)}</th>{/each}</tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            {#each items as it (it.purchaseOrderItemId)}
              <tr class="bg-slate-50"><th scope="row" class="sticky-col px-3 py-2 text-left font-semibold text-slate-700">{it.itemCode} — {it.description} <StatusBadge kind="po" value={it.isForecast ? 'FORECAST' : 'RESMI'} />{#if it.mosTargetDate}<span class="text-xs font-normal text-slate-500">MOS: {formatDate(it.mosTargetDate)}</span>{/if}</th>{#each months as m (m.periodYear + '-' + m.periodMonth)}{@const pm = it.periods?.find((p: any) => p.periodYear === m.periodYear && p.periodMonth === m.periodMonth)}<td class="num text-right">{#if pm}<StatusBadge kind="term" value={pm.termStatus ?? 'BELUM_BAYAR'} /> {formatCurrency(pm.amount)}{:else}—{/if}</td>{/each}</tr>
              {#each it.periods as term (term.scheduleId)}
                <tr class="odd:bg-white even:bg-slate-50/60"><td class="sticky-col px-3 py-2 text-left text-sm"><span class="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded ring-1 ring-slate-200">{term.label}</span> <StatusBadge kind="term" value={term.termStatus ?? 'BELUM_BAYAR'} /> {PO_PAYMENT_METHOD_LABELS[term.paymentMethod ?? 'TRANSFER'] ?? term.paymentMethod} {#if term.effectiveDate}<span class="text-slate-500">{formatDate(term.effectiveDate)}</span>{/if}</td>{#each months as m (m.periodYear + '-' + m.periodMonth)}{@const pm = it.periods.find((p: any) => p.scheduleId === term.scheduleId && p.periodYear === m.periodYear && p.periodMonth === m.periodMonth)}<td class="num text-right">{pm ? formatCurrency(pm.amount) : '—'}</td>{/each}</tr>
              {/each}
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</div>

{#if termAction.open && termAction.term}
<TermActionDialog bind:open={termAction.open} term={termAction.term} onSuccess={async () => { termAction.open = false; termAction.term = null; await invalidateAll(); }} />
{/if}

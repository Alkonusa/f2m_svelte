<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import KpiCard from '$lib/components/ui/KpiCard.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import BudgetItemDialog from '$lib/components/dialogs/BudgetItemDialog.svelte';
  import PurchaseOrderDialog from '$lib/components/dialogs/PurchaseOrderDialog.svelte';
  import { formatCurrency, formatDate } from '$lib/format';
  import { apiRequest, errorMessage } from '$lib/api';
  import { invalidateAll } from '$app/navigation';
  import { SvelteSet } from 'svelte/reactivity';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { FINANCE_PO_STATUS_LABELS, PO_PAYMENT_TERM_STATUS_LABELS, PO_PAYMENT_METHOD_LABELS } from '$lib/roles';

  let { data } = $props();
  const project = $derived(data.project as Record<string, any>);
  const procurement = $derived(data.procurement as Record<string, any> | null);
  const effectiveRole = $derived(((data as any).effectiveRole ?? (project as any).projectRole ?? (data as any).userRole) as string);
  const canManage = $derived(['ADMIN', 'PURCHASING'].includes(effectiveRole));
  const canEditMos = $derived(['ADMIN', 'PIC_PROYEK', 'PM_PROYEK'].includes(effectiveRole));
  const canPay = $derived(['ADMIN', 'KEUANGAN'].includes(effectiveRole));
  const procurementError = $derived((data as any).procurementError as string | null ?? null);
  const todayStr = new Date().toISOString().slice(0, 10);
  const items = $derived(procurement?.items ?? []);
  const totals = $derived(procurement?.totals ?? {});
  const warnings = $derived((procurement?.warnings ?? []) as string[]);
  const divisions = ['A','B','C','D','E'] as const;
  const divColor: Record<string,string> = { A: 'border-l-4 border-sky-500', B: 'border-l-4 border-emerald-500', C: 'border-l-4 border-amber-500', D: 'border-l-4 border-violet-500', E: 'border-l-4 border-rose-500' };
  const divisionItems = $derived(
    Object.fromEntries(divisions.map(d => [d, filteredItems.filter((it: any) => it.divisionCode === d)]))
  );
  let budgetDialogOpen = $state(false);
  let budgetEditId: string | null = $state(null);
  let poDialogOpen = $state(false);
  let poDialogData: { budgetItemId: string; poId?: string; itemCode?: string } | null = $state(null);
  const expandedPos = new SvelteSet<string>();
  let searchQuery = $state('');
  let poStatusFilter = $state<'ALL' | 'RESMI' | 'FORECAST'>('ALL');
  let overdueOnly = $state(false);

  function poPaidAmount(po: any): number {
    return (po.paymentTerms ?? []).filter((t: any) => t.status === 'LUNAS').reduce((a: number, t: any) => a + Number(t.amount ?? 0), 0);
  }
  function isOverdueTerm(term: any): boolean {
    return term.status === 'BELUM_BAYAR' && !!term.plannedDate && String(term.plannedDate).slice(0, 10) < todayStr;
  }
  function poMatchesFilter(po: any): boolean {
    if (poStatusFilter === 'RESMI' && po.isForecast) return false;
    if (poStatusFilter === 'FORECAST' && !po.isForecast) return false;
    if (overdueOnly && !(po.paymentTerms ?? []).some(isOverdueTerm)) return false;
    return true;
  }
  const filteredItems = $derived.by(() => {
    const q = searchQuery.trim().toLowerCase();
    return items
      .map((item: any) => {
        let pos = (item.purchaseOrders ?? []).filter(poMatchesFilter);
        if (q) {
          const itemHit = [item.itemCode, item.description, item.specification].some((v: any) => String(v ?? '').toLowerCase().includes(q));
          if (!itemHit) {
            pos = pos.filter((po: any) => [po.poNumber, po.brand, po.supplierName].some((v: any) => String(v ?? '').toLowerCase().includes(q)));
          }
          if (!itemHit && pos.length === 0) return null;
        } else if (poStatusFilter !== 'ALL' || overdueOnly) {
          if (pos.length === 0) return null;
        }
        return { ...item, purchaseOrders: pos };
      })
      .filter(Boolean);
  });
  const filterActive = $derived(searchQuery.trim() !== '' || poStatusFilter !== 'ALL' || overdueOnly);

  async function payTerm(po: any, term: any) {
    if (!confirm(`Tandai termin "${term.label}" sebesar ${formatCurrency(term.amount)} sebagai LUNAS (dibayar via ${term.paymentMethod ?? 'TRANSFER'})?`)) return;
    try {
      await apiRequest(`/api/finance/po/terms/${term.id}`, { method: 'PATCH', body: JSON.stringify({ action: 'bayar', paymentMethod: term.paymentMethod === 'GIRO' ? 'TRANSFER' : term.paymentMethod }) });
      await invalidateAll();
      toast.success('Termin ditandai lunas.');
    } catch (e) {
      toast.error('Gagal membayar termin. ' + errorMessage(e));
    }
  }

  async function openBudgetDialog(budget?: Record<string, any>) {
    budgetEditId = budget?.id ?? null;
    budgetDialogOpen = true;
  }
  async function openPoDialog(budgetItemId: string, po?: Record<string, any>, itemCode?: string) {
    poDialogData = { budgetItemId, poId: po?.id, itemCode };
    poDialogOpen = true;
  }
</script>

<svelte:head><title>Schedule MOS &amp; Pengadaan — {project.name} | F2M</title></svelte:head>

<div class="space-y-5">
  <!-- A. KPI Grid -->
  <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
    <KpiCard label="Total Anggaran PB" value={formatCurrency(totals.totalPbBudgetValue)} hint={`${totals.budgetItemCount ?? items.length} item anggaran`}><span aria-hidden="true">▤</span></KpiCard>
    <KpiCard label="Total Komitmen PO" value={formatCurrency(totals.totalPoValue)} hint={`${totals.poCount ?? 0} item PO termasuk multi-PO`} tone="info"><span aria-hidden="true">▦</span></KpiCard>
    <KpiCard label="Selisih PB vs PO" value={formatCurrency(totals.totalVariance)} hint={`${totals.overBudgetItemCount ?? 0} item melebihi pagu`} tone={Number(totals.totalVariance) < 0 ? 'negative' : 'positive'}><span aria-hidden="true">±</span></KpiCard>
    <KpiCard label="Status PO" value={`${totals.actualPoCount ?? 0} resmi`} hint={`${totals.forecastPoCount ?? 0} forecast • forecast belum menjadi komitmen final`} tone="positive"><span aria-hidden="true">✓</span></KpiCard>
  </div>

  <!-- B. Legenda Status -->
  <div class="rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200">
    <p class="text-xs font-semibold text-slate-600">Keterangan status:</p>
    <div class="mt-1 flex flex-wrap gap-3 text-sm">
      <span class="flex items-center gap-1.5"><StatusBadge kind="po" value="FORECAST" />estimasi perencanaan</span>
      <span class="flex items-center gap-1.5"><StatusBadge kind="po" value="RESMI" />PO bernomor final</span>
      <span class="flex items-center gap-1.5"><StatusBadge kind="term" value="GIRO_BEREDAR" />pembayaran PO dipecah per termin</span>
      <span class="flex items-center gap-1.5"><StatusBadge kind="term" value="BELUM_BAYAR" />Milestone (5 tanggal backward dari target MOS)</span>
      {#if canEditMos}<span class="flex items-center gap-1.5 text-indigo-700">⚠ Anda dapat mengubah tanggal target MOS.</span>{/if}
    </div>
  </div>

  <!-- C. Alert warning -->
  {#if warnings.length}
    <Alert tone="warning" title="Catatan pengadaan">
      <ul class="mt-1 ml-4 list-disc space-y-0.5 text-sm">{#each warnings as w (w)}<li>{w}</li>{/each}</ul>
    </Alert>
  {/if}

  {#if procurementError}
    <Alert tone="danger" title="Gagal memuat data pengadaan">
      <p class="text-sm">{procurementError}</p>
      <div class="mt-2"><Button size="sm" variant="outline" onclick={() => location.reload()}>⟳ Coba Lagi</Button></div>
    </Alert>
  {/if}

  <!-- Pencarian & filter -->
  <div class="flex flex-wrap items-end gap-3 rounded-lg bg-white px-4 py-3 ring-1 ring-slate-200">
    <div class="min-w-[220px] flex-1">
      <Input id="po-search" label="Cari PO / Supplier / Kode Item" placeholder="mis. PO/F2M/2026/001, nama supplier, kode item…" bind:value={searchQuery} />
    </div>
    <div class="w-[190px]">
      <label for="po-status-filter2" class="mb-1.5 block text-sm font-medium text-slate-700">Status PO</label>
      <Select id="po-status-filter2" value={poStatusFilter} onchange={(e) => (poStatusFilter = (e.currentTarget as HTMLSelectElement).value as typeof poStatusFilter)}>
        <option value="ALL">Semua status PO</option>
        <option value="RESMI">PO Resmi saja</option>
        <option value="FORECAST">Forecast saja</option>
      </Select>
    </div>
    <label class="flex items-center gap-2 pb-2 text-sm text-slate-700">
      <input type="checkbox" bind:checked={overdueOnly} class="h-4 w-4 rounded border-slate-300 accent-rose-600" />
      Hanya yang ada termin jatuh tempo
    </label>
    {#if filterActive}
      <Button size="sm" variant="ghost" onclick={() => { searchQuery = ''; poStatusFilter = 'ALL'; overdueOnly = false; }}>Atur ulang filter</Button>
    {/if}
  </div>

  <!-- D. Empty state global -->
  {#if items.length === 0 && !procurementError}
    <Card>
      <EmptyState title="Belum ada item anggaran" description={canManage ? "Tambahkan item anggaran (PB) per divisi, lalu pecah menjadi satu atau beberapa PO." : "Purchasing belum membuat item anggaran untuk proyek ini."}>
        {#snippet action()}{#if canManage}<Button onclick={() => openBudgetDialog()}>＋ Tambah Item Anggaran</Button>{/if}{/snippet}
      </EmptyState>
    </Card>
  {:else}
    {#if filteredItems.length === 0}
      <Card><EmptyState title="Tidak ada hasil untuk filter saat ini" description="Coba ubah kata kunci pencarian atau atur ulang filter." >
        {#snippet action()}<Button size="sm" variant="outline" onclick={() => { searchQuery = ''; poStatusFilter = 'ALL'; overdueOnly = false; }}>Atur ulang filter</Button>{/snippet}
      </EmptyState></Card>
    {/if}
    <!-- E. Kartu per Divisi A–E -->
    {#each divisions as divCode}
      {@const divItems = divisionItems[divCode] ?? []}
      <Card class={divColor[divCode] ?? 'border-l-4 border-slate-400'} title="Divisi {divCode} — {divItems[0]?.divisionName ?? divCode}" subtitle={`${divItems.length} item anggaran • ${divItems.reduce((a: number, it: any) => a + (it.purchaseOrders?.length ?? 0), 0)} PO`}>
        {#snippet actions()}{#if canManage}<Button size="sm" onclick={() => openBudgetDialog({ divisionCode: divCode })}>＋ Tambah Item</Button>{:else}<Badge tone="slate">Divisi {divCode}</Badge>{/if}{/snippet}
        {#if divItems.length === 0}
          <EmptyState title="Belum ada item pada divisi ini" />
        {:else}
          {#each divItems as item (item.id)}
            <div class="rounded-lg border border-slate-200 p-3 mt-3">
              <div class="flex flex-wrap items-start justify-between gap-2 bg-slate-50 rounded px-3 py-2 mb-3">
                <span class="font-mono text-xs bg-white px-2 py-0.5 rounded ring-1 ring-slate-200">{item.itemCode}</span>
                <p class="truncate font-medium text-slate-900">{item.description}</p>
                <span class="flex items-center gap-1.5">
                  {#if item.aggregate?.isOverBudget}<Badge tone="danger">⚠ Melebihi pagu</Badge>{:else if item.aggregate?.isFullyAllocated}<Badge tone="success" dot>Terpakai penuh</Badge>{:else}<Badge tone="slate" dot>Sisa anggaran</Badge>{/if}
                  {#if (item.purchaseOrders?.length ?? 0) > 1}<Badge tone="violet">MULTI-PO · {(item.purchaseOrders?.length ?? 0)} PO</Badge>{/if}
                </span>
              </div>
              <div class="flex flex-wrap gap-4 text-sm mb-2">
                <span>PB <span class="num font-semibold">{formatCurrency(item.pbBudgetValue)}</span></span>
                <span>PO <span class="num font-semibold">{formatCurrency(item.aggregate?.totalPoValue ?? '0')}</span></span>
                <span class="{item.aggregate?.variance && Number(item.aggregate.variance) < 0 ? 'text-rose-600' : ''}">Sisa <span class="num font-semibold">{formatCurrency(item.aggregate?.variance ?? '0')}</span></span>
                {#if item.specification}<span class="text-slate-500">{item.specification}</span>{/if}
              </div>
              {#if canManage}
                <div class="flex flex-wrap gap-2 mb-3">
                  <Button size="sm" onclick={() => openPoDialog(item.id, undefined, item.itemCode)}>＋ Tambah PO</Button>
                  <Button variant="ghost" size="sm" onclick={() => openBudgetDialog(item)}>Ubah</Button>
                  <Button variant="ghost" size="sm" class="text-rose-600 hover:bg-rose-50" onclick={async () => { if (confirm(`Hapus item "${item.itemCode}" beserta seluruh PO/jadwalnya?`)) { try { await apiRequest(`/api/projects/${project.id}/procurement/budget/${item.id}`, { method: 'DELETE' }); await invalidateAll(); toast.success('Item dihapus.'); } catch (e) { toast.error('Gagal menghapus item. ' + errorMessage(e)); } } }}>Hapus</Button>
                </div>
              {/if}
              {#if (item.purchaseOrders?.length ?? 0) === 0}
                <p class="text-sm text-slate-500">Belum ada PO. Nilai PB dihitung sekali meskipun dipecah menjadi beberapa PO.</p>
              {:else}
                <div class="matrix-scroll max-h-[560px]">
                  <table class="w-full min-w-[1240px] text-left text-sm">
                    <thead>
                      <tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700">
                        <th scope="col" class="px-3 py-2">Status / No. PO</th>
                        <th scope="col" class="px-3 py-2">Merk / Supplier</th>
                        <th scope="col" class="px-3 py-2 text-right">Nilai PO</th>
                        <th scope="col" class="px-3 py-2 text-right">Rencana Bayar</th>
                        <th scope="col" class="px-3 py-2 text-right">Target MOS</th>
                        <th scope="col" class="px-3 py-2 text-right">Termin</th>
                        <th scope="col" class="px-3 py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
                      {#each item.purchaseOrders as po (po.id)}
                        <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                          <td class="flex items-center gap-2">
                            <button type="button" aria-expanded={expandedPos.has(po.id)} aria-controls={`terms-${po.id}`} aria-label={expandedPos.has(po.id) ? `Tutup termin ${po.poNumber ?? ''}` : `Buka termin ${po.poNumber ?? ''}`} onclick={() => { expandedPos.has(po.id) ? expandedPos.delete(po.id) : expandedPos.add(po.id); }} class="rounded p-0.5 transition-transform hover:bg-slate-100 {expandedPos.has(po.id) ? 'rotate-180' : ''}">▾</button>
                            <StatusBadge kind="po" value={po.isForecast ? 'FORECAST' : 'RESMI'} />
                            <span class="font-mono">{po.poNumber ?? 'tanpa nomor'}</span>
                            {#if po.heldSchedules?.hasHeld}<Badge tone="warning">Jadwal ditahan</Badge>{/if}
                            {#if (po.paymentTerms?.length ?? 0) > 0}<Badge tone="violet">{(po.paymentTerms?.length ?? 0)} termin</Badge>{/if}
                          </td>
                          <td>
                            <p class="font-medium text-slate-900">{po.brand ?? '—'}</p>
                            <p class="text-xs text-slate-500">{po.supplierName ?? '—'}</p>
                          </td>
                          <td class="num text-right font-semibold">{formatCurrency(po.poValue)}</td>
                          <td class="num text-right"><span class="block text-slate-500">Terbayar {formatCurrency(poPaidAmount(po))}</span><span>Sisa {formatCurrency(Math.max(Number(po.poValue ?? 0) - poPaidAmount(po), 0))}</span></td>
                          <td class="num text-right font-medium">{formatDate(po.mosTargetDate)}</td>
                          <td class="num text-right">{(po.paymentTerms?.length ?? 0)} termin <span class="text-slate-500">Jatuh tempo berikutnya: {po.budget?.nextDueDate ? formatDate(po.budget.nextDueDate) : '—'}</span></td>
                          <td class="text-right">
                            <div class="flex justify-end gap-1.5">
                              {#if canManage}<Button variant="outline" size="sm" onclick={() => openPoDialog(item.id, po, item.itemCode)}>Ubah PO</Button>{/if}
                              {#if canEditMos}<Button variant="outline" size="sm" onclick={() => openPoDialog(item.id, po, item.itemCode)}>Atur MOS</Button>{/if}
                              {#if canManage}<Button variant="ghost" size="sm" class="text-rose-600 hover:bg-rose-50" onclick={async () => { if (confirm(`Hapus ${po.isForecast ? 'forecast' : 'PO'} "${po.poNumber ?? po.id}" beserta seluruh termin/jadwal pembayarannya?`)) { try { await apiRequest(`/api/projects/${project.id}/procurement/${po.id}`, { method: 'DELETE' }); await invalidateAll(); toast.success('PO dihapus.'); } catch (e) { toast.error('Gagal menghapus PO. ' + errorMessage(e)); } } }}>Hapus</Button>{/if}
                            </div>
                          </td>
                        </tr>
                        {#if expandedPos.has(po.id)}
                          <tr id={`terms-${po.id}`} class="bg-slate-50/50"><td colspan="7" class="px-3 py-2">
                            <div class="matrix-scroll max-h-[240px]">
                              <table class="w-full text-xs">
                                <thead><tr class="text-slate-500"><th class="px-2 py-1">Label</th><th class="px-2 py-1 text-right">%</th><th class="px-2 py-1 text-right">Nominal</th><th class="px-2 py-1">Metode</th><th class="px-2 py-1">Status</th><th class="px-2 py-1">Tgl Bayar</th><th class="px-2 py-1 text-right">Aksi</th></tr></thead>
                                <tbody class="divide-y divide-slate-100">
                                  {#each po.paymentTerms as term (term.id)}
                                    <tr class="odd:bg-white even:bg-slate-50/60">
                                      <td class="px-2 py-1 font-medium">{term.label}{#if term.locked} <Badge tone="warning">🔒 Terkunci</Badge>{/if}</td>
                                      <td class="px-2 py-1 text-right">{term.percentage ?? '—'}</td>
                                      <td class="px-2 py-1 text-right num">{formatCurrency(term.amount)}</td>
                                      <td class="px-2 py-1">{PO_PAYMENT_METHOD_LABELS[term.paymentMethod] ?? term.paymentMethod}</td>
                                      <td class="px-2 py-1"><StatusBadge kind="term" value={term.status} />{#if isOverdueTerm(term)} <Badge tone="danger">Jatuh Tempo</Badge>{/if}</td>
                                      <td class="px-2 py-1">{formatDate(term.paidDate ?? term.plannedDate)}</td>
                                      <td class="px-2 py-1 text-right">
                                        {#if canPay && term.status === 'BELUM_BAYAR' && term.paymentMethod !== 'GIRO'}
                                          <Button variant="outline" size="sm" onclick={() => payTerm(po, term)}>Bayar</Button>
                                        {/if}
                                      </td>
                                    </tr>
                                  {/each}
                                </tbody>
                              </table>
                            </div>
                          </td></tr>
                        {/if}
                      {/each}
                    </tbody>
                    <tfoot>
                      <tr class="border-t-2 border-slate-200 bg-slate-50 font-semibold">
                        <td colspan="2" class="px-3 py-2">Total PO item ini</td>
                        <td class="num px-3 py-2 text-right">{formatCurrency(item.aggregate?.totalPoValue ?? '0')}</td>
                        <td colspan="4"></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              {/if}
            </div>
          {/each}
        {/if}
      </Card>
    {/each}
  {/if}
</div>

<BudgetItemDialog bind:open={budgetDialogOpen} projectId={project.id} budgetItemId={budgetEditId} budgetItem={items.find((it: any) => it.id === budgetEditId) ?? null} divisions={project.divisions ?? []} onClose={() => { budgetDialogOpen = false; budgetEditId = null; }} onSuccess={async () => { budgetDialogOpen = false; budgetEditId = null; await invalidateAll(); }} />

<PurchaseOrderDialog bind:open={poDialogOpen} projectId={project.id} budgetItemId={poDialogData?.budgetItemId ?? ''} poId={poDialogData?.poId} po={items.flatMap((it: any) => it.purchaseOrders ?? []).find((x: any) => x.id === poDialogData?.poId) ?? null} itemCode={poDialogData?.itemCode} role={effectiveRole} onClose={() => { poDialogOpen = false; poDialogData = null; }} onSuccess={async () => { poDialogOpen = false; poDialogData = null; await invalidateAll(); }} />

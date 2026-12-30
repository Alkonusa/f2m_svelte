<script lang="ts">
  import { onMount } from 'svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { FINANCE_PO_STATUS_LABELS, PO_PAYMENT_METHOD_LABELS, PO_PAYMENT_TERM_STATUS_LABELS } from '$lib/roles';

  interface Term { id?: string; label: string; sortOrder: number; percentage?: string; amount?: string; plannedDate?: string; paymentMethod?: string; status?: string; giroNumber?: string; giroDueDate?: string; paidDate?: string; notes?: string; }
  let { open = $bindable(false), projectId, budgetItemId, poId, po, itemCode, onClose, onSuccess }: { open?: boolean; projectId: string; budgetItemId: string; poId?: string; po?: Record<string, any> | null; itemCode?: string; onClose: () => void; onSuccess: () => void } = $props();

  let loading = $state(false);
  let globalError = $state('');
  let form = $state({ poNumber: '', isForecast: true, brand: '', supplierName: '', poValue: '', mosTargetDate: '' });
  let terms = $state<Term[]>([{ label: 'DP', sortOrder: 1, percentage: '30', paymentMethod: 'TRANSFER' }, { label: 'Pelunasan Produksi', sortOrder: 2, percentage: '40', paymentMethod: 'TRANSFER' }, { label: 'On Site / MOS', sortOrder: 3, percentage: '30', paymentMethod: 'TRANSFER' }]);
  let balanceError = $state(false);
  let editingTermId: string | null = $state(null);
  let editTermForm = $state<Term>({ label: '', sortOrder: 0, percentage: '', amount: '', plannedDate: '', paymentMethod: 'TRANSFER', notes: '' });

  function checkBalance() {
    const totalPct = terms.reduce((sum, t) => sum + Number(t.percentage ?? 0), 0);
    const totalAmt = terms.reduce((sum, t) => sum + Number(t.amount ?? 0), 0);
    balanceError = !!(totalPct > 100 || (totalAmt > 0 && form.poValue && totalAmt !== Number(form.poValue)));
  }

  async function load() {
    if (!po) return;
    loading = true;
    try {
      form = { poNumber: po.poNumber ?? '', isForecast: po.isForecast ?? true, brand: po.brand ?? '', supplierName: po.supplierName ?? '', poValue: po.poValue ?? '', mosTargetDate: po.mosTargetDate ?? '' };
      terms = (po.paymentTerms ?? []).map((t: any) => ({ id: t.id, label: t.label, sortOrder: t.sortOrder, percentage: t.percentage ?? undefined, amount: t.amount ?? undefined, plannedDate: t.plannedDate, paymentMethod: t.paymentMethod, status: t.status, giroNumber: t.giroNumber, giroDueDate: t.giroDueDate, paidDate: t.paidDate, notes: t.notes }));
      checkBalance();
    } catch (err) { toast.error('Gagal memuat PO. ' + errorMessage(err)); }
    finally { loading = false; }
  }
  onMount(load);

  function addTerm() { terms = [...terms, { label: `Termin ${terms.length + 1}`, sortOrder: terms.length + 1, percentage: '', paymentMethod: 'TRANSFER' }]; }
  function removeTerm(id: string) { terms = terms.filter((t) => t.id !== id); checkBalance(); }
  function startEdit(t: Term) { editingTermId = t.id ?? null; editTermForm = { ...t }; }
  function saveEdit() { if (!editingTermId) return; terms = terms.map((t) => (t.id === editingTermId ? { ...editTermForm } : t)); editingTermId = null; checkBalance(); }
  function distributeEven() { const n = terms.length; if (!n || !form.poValue) return; const val = (Number(form.poValue) / n).toFixed(2); terms = terms.map((t) => ({ ...t, amount: val, percentage: undefined })); checkBalance(); }

  async function saveTerms() {
    if (!poId) return;
    const payload = { terms: terms.map((t) => ({ id: t.id, label: t.label, sortOrder: t.sortOrder, percentage: t.percentage ?? null, amount: t.amount ?? null, plannedDate: t.plannedDate ?? null, paymentMethod: t.paymentMethod ?? 'TRANSFER', status: t.status ?? 'BELUM_BAYAR', giroNumber: t.giroNumber ?? null, giroDueDate: t.giroDueDate ?? null, paidDate: t.paidDate ?? null, notes: t.notes ?? null })) };
    try {
      await apiRequest(`/api/projects/${projectId}/procurement/${poId}/terms`, { method: 'PUT', body: JSON.stringify(payload) });
      toast.success('Termin diperbarui.');
    } catch (err) { toast.error('Gagal memperbarui termin. ' + errorMessage(err)); throw err; }
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; globalError = '';
    checkBalance();
    if (balanceError) { globalError = 'Total persentase/nominal termin tidak seimbang dengan nilai PO.'; loading = false; return; }
    const payload = { ...form, budgetItemId, poValue: form.poValue.trim(), paymentTerms: poId ? undefined : terms.map((t) => ({ label: t.label, sortOrder: t.sortOrder, percentage: t.percentage ?? null, amount: t.amount ?? null, plannedDate: t.plannedDate ?? null, paymentMethod: t.paymentMethod ?? 'TRANSFER', status: 'BELUM_BAYAR', giroNumber: t.giroNumber ?? null, giroDueDate: t.giroDueDate ?? null, paidDate: null, notes: t.notes ?? null })) };
    try {
      if (poId) {
        await apiRequest(`/api/projects/${projectId}/procurement/${poId}`, { method: 'PATCH', body: JSON.stringify({ ...payload, id: poId }) });
        toast.success('PO diperbarui.');
        if (terms.length > 0) await saveTerms();
      } else {
        await apiRequest(`/api/projects/${projectId}/procurement`, { method: 'POST', body: JSON.stringify({ entity: 'purchaseOrder', payload }) });
        toast.success('PO ditambahkan.');
      }
      onSuccess();
    } catch (err) {
      globalError = 'Gagal menyimpan PO. ' + errorMessage(err);
      for (const k of ['poNumber','poValue','brand','supplierName','mosTargetDate']) { const m = fieldErrorMessage(err, k); if (m) (globalError as any)[k] = m; }
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

<Modal bind:open title={poId ? 'Ubah PO + Termin' : 'Tambah PO + Termin'} description={poId ? 'Mengubah PO yang sudah ada. Termin yang sudah Lunas tidak dapat diubah.' : 'Membuat PO baru beserta termin pembayarannya.'} size="lg" busy={loading}>
  <form id="form-po" onsubmit={submit} class="space-y-3">
    {#if globalError}<Alert tone="danger" title="Gagal menyimpan PO">{globalError}</Alert>{/if}
    <Field label="Status PO" required htmlFor="po-status">
      <Select id="po-status" bind:value={() => String(form.isForecast), (v) => (form.isForecast = v === 'true')}><option value="true">FORECAST (estimasi)</option><option value="false">PO RESMI (bernomor)</option></Select>
    </Field>
    <div class="grid gap-3 sm:grid-cols-2">
      <Field label="Nomor PO" htmlFor="po-num"><Input id="po-num" bind:value={form.poNumber} placeholder="PO/F2M/2026/001" /></Field>
      <Field label="Merk / Brand" htmlFor="po-brand"><Input id="po-brand" bind:value={form.brand} /></Field>
      <Field label="Supplier" htmlFor="po-sup"><Input id="po-sup" bind:value={form.supplierName} /></Field>
      <Field label="Nilai PO (Rp)" required htmlFor="po-val" hint="Angka tanpa pemisah ribuan, maksimal 2 desimal."><Input id="po-val" required inputmode="decimal" bind:value={form.poValue} placeholder="1000000000" /></Field>
      <Field label="Target MOS" htmlFor="po-mos"><Input id="po-mos" type="date" bind:value={form.mosTargetDate} /></Field>
    </div>

    <h3 class="text-sm font-semibold text-slate-900 mt-2 mb-1">Termin Pembayaran</h3>
    {#if balanceError}<Alert tone="warning" title="Keseimbangan termin">Total persentase/nominal termin tidak seimbang dengan nilai PO.</Alert>{/if}
    <div class="space-y-2 border-t border-slate-100 pt-2">
      {#each terms as term (term.id ?? term.label + term.sortOrder)}
        <div class="rounded-lg border border-slate-200 p-2 bg-slate-50/50">
          {#if editingTermId === term.id}
            <div class="grid gap-2 sm:grid-cols-4">
              <Field label="Label" required htmlFor="et-label"><Input id="et-label" required bind:value={editTermForm.label} /></Field>
              <div class="grid gap-2 sm:grid-cols-2">
                <Field label="Dasar" htmlFor="et-basis"><Select id="et-basis" bind:value={() => (editTermForm.percentage ? 'pct' : 'amt'), (v) => { if (v === 'pct') { editTermForm.amount = undefined; editTermForm.percentage = ''; } else { editTermForm.percentage = undefined; editTermForm.amount = ''; } }}><option value="pct">Persentase</option><option value="amt">Nominal</option></Select></Field>
                <Field label={editTermForm.percentage ? 'Persentase (%)' : 'Nominal (Rp)'} htmlFor="et-val"><Input id="et-val" inputmode="decimal" bind:value={() => editTermForm.percentage ?? editTermForm.amount ?? '', (v) => { if (editTermForm.percentage !== undefined && editTermForm.percentage !== null) editTermForm.percentage = v; else editTermForm.amount = v; }} placeholder="mis. 30" /></Field>
              </div>
              <div class="grid gap-2 sm:grid-cols-2">
                <Field label="Metode" htmlFor="et-meth"><Select id="et-meth" bind:value={editTermForm.paymentMethod}><option value="TRANSFER">Transfer</option><option value="GIRO">Giro</option><option value="CASH">Tunai</option></Select></Field>
                <Field label="Rencana Bayar" htmlFor="et-date"><Input id="et-date" type="date" bind:value={editTermForm.plannedDate} /></Field>
              </div>
              <Field label="Catatan" htmlFor="et-notes"><Input id="et-notes" bind:value={editTermForm.notes} maxlength={300} placeholder="Opsional" /></Field>
              <div class="flex gap-2"><Button type="button" variant="outline" size="sm" onclick={saveEdit}>Simpan</Button><Button type="button" variant="ghost" size="sm" onclick={() => { editingTermId = null; }}>Batal</Button></div>
            </div>
          {:else}
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-medium">{term.label}</span>
              <span class="text-xs text-slate-500">{term.percentage ? `${term.percentage}%` : term.amount ? `Rp ${term.amount}` : '—'}</span>
              <span class="text-xs text-slate-500">{PO_PAYMENT_METHOD_LABELS[term.paymentMethod ?? 'TRANSFER'] ?? term.paymentMethod ?? 'Transfer'}</span>
              <span class="text-xs">{PO_PAYMENT_TERM_STATUS_LABELS[term.status ?? 'BELUM_BAYAR'] ?? term.status}</span>
              <span class="text-xs">{term.plannedDate ? term.plannedDate : '—'}</span>
              <div class="flex gap-1.5"><Button variant="ghost" size="sm" onclick={() => startEdit(term)}>Ubah</Button><Button variant="ghost" size="sm" class="text-rose-600" onclick={() => removeTerm(term.id ?? '')}>Hapus</Button></div>
            </div>
          {/if}
        </div>
      {/each}
      <div class="flex gap-2 pt-2"><Button type="button" variant="outline" size="sm" onclick={addTerm}>＋ Tambah Termin</Button><Button type="button" variant="ghost" size="sm" onclick={distributeEven}>Distribusi Sisa Rata</Button></div>
    </div>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={onClose}>Batal</Button>
    <Button type="submit" form="form-po" loading={loading} disabled={balanceError}>Simpan</Button>
  {/snippet}
</Modal>

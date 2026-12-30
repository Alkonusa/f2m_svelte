<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { formatCurrency } from '$lib/format';

  interface Contract { contractId: string; contractName: string; contractValue: string; dpPercentage: string; retentionPercentage: string; billingMethod: string; billingTopDays: number; retentionPeriodMonths: number; }
  let { open = $bindable(false), projectId, contracts, onClose, onSuccess }: { open?: boolean; projectId: string; contracts: Contract[]; onClose: () => void; onSuccess: () => void } = $props();

  let loading = $state(false);
  let globalError = $state('');
  let form = $state({ contractId: '', periodYear: '' as number | '', periodMonth: '' as number | '', invoiceNumber: '', submittedDate: '', dueDate: '', billedProgressPct: '', notes: '' });
  let overrideMode = $state(false);
  const yearOptions = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i);

  $effect(() => { form.submittedDate = new Date().toISOString().slice(0, 10); });

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; globalError = '';
    const payload = {
      contractId: form.contractId,
      periodYear: Number(form.periodYear),
      periodMonth: Number(form.periodMonth),
      invoiceNumber: form.invoiceNumber.trim(),
      submittedDate: form.submittedDate,
      dueDate: form.dueDate || null,
      amountNetto: '0', // server calculates from progress delta, DP, retention
      billedProgressPct: form.billedProgressPct || null,
      notes: form.notes.trim() || null,
    };
    try {
      await apiRequest(`/api/projects/${projectId}/billings`, { method: 'POST', body: JSON.stringify({ action: 'create-billing', payload }) });
      toast.success('Tagihan diajukan.');
      onSuccess();
    } catch (err) {
      globalError = 'Gagal mengajukan tagihan. ' + errorMessage(err);
      for (const k of ['contractId','periodYear','periodMonth','invoiceNumber','submittedDate','dueDate','billedProgressPct']) { const m = fieldErrorMessage(err, k); if (m) (globalError as any)[k] = m; }
      if (errorMessage(err).includes('Melebihi sisa siap tagih')) { overrideMode = true; globalError += ' ADMIN dapat override.'; }
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

<Modal bind:open title="Ajukan Tagihan" description="Persentase default adalah sisa delta realisasi periode; nominal netto dihitung otomatis setelah Pot. DP dan retensi." size="lg" busy={loading}>
  <form id="form-ajukan-tagihan" onsubmit={submit} class="space-y-3">
    {#if globalError}<Alert tone="danger" title="Gagal mengajukan tagihan">{globalError}</Alert>{/if}
    {#if overrideMode}<Alert tone="warning" title="Melebihi sisa siap tagih">Persentase melebihi sisa siap tagih. ADMIN dapat mengirim dengan override.</Alert>{/if}
    <Field label="Kontrak" required htmlFor="bs-contract"><Select id="bs-contract" required bind:value={form.contractId}><option value="">— Pilih kontrak —</option>{#each contracts as c (c.contractId)}<option value={c.contractId}>{c.contractName} (Rp {c.contractValue})</option>{/each}</Select></Field>
    <div class="grid gap-3 sm:grid-cols-2">
      <Field label="Periode Tagihan (bulan)" htmlFor="bs-pm"><Select id="bs-pm" required bind:value={() => String(form.periodMonth), (v) => (form.periodMonth = v === '' ? '' : Number(v))}><option value="">—</option>{#each [1,2,3,4,5,6,7,8,9,10,11,12] as m (m)}<option value={String(m)}>{m}</option>{/each}</Select></Field>
      <Field label="Periode Tagihan (tahun)" htmlFor="bs-py"><Select id="bs-py" required bind:value={() => String(form.periodYear), (v) => (form.periodYear = v === '' ? '' : Number(v))}><option value="">—</option>{#each yearOptions as y (y)}<option value={String(y)}>{y}</option>{/each}</Select></Field>
      <Field label="No. Invoice / BAPP" required htmlFor="bs-inv"><Input id="bs-inv" required bind:value={form.invoiceNumber} placeholder="INV/2026/001" /></Field>
      <Field label="Tanggal Ajuan" required htmlFor="bs-sub"><Input id="bs-sub" type="date" required bind:value={form.submittedDate} /></Field>
      <Field label="Jatuh Tempo" htmlFor="bs-due"><Input id="bs-due" type="date" bind:value={form.dueDate} /></Field>
      <Field label="Persentase yang Ditagih (%)" htmlFor="bs-pct" hint="Kosongkan untuk otomatis (delta realisasi periode)."><Input id="bs-pct" inputmode="decimal" bind:value={form.billedProgressPct} placeholder="mis. 12.5" /></Field>
    </div>
    <Field label="Catatan" htmlFor="bs-notes"><Input id="bs-notes" bind:value={form.notes} maxlength={500} placeholder="Opsional" /></Field>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={onClose}>Batal</Button>
    <Button type="submit" form="form-ajukan-tagihan" loading={loading}>Ajukan</Button>
  {/snippet}
</Modal>

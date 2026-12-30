<script lang="ts">
  import { onMount } from 'svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import PeriodFields from '$lib/components/ui/PeriodFields.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { PROJECT_STATUS_LABELS } from '$lib/roles';

  let { open = $bindable(false), projectId, contractId, contract, onClose, onSuccess }: { open?: boolean; projectId: string; contractId: string | null; contract?: Record<string, any> | null; onClose: () => void; onSuccess: () => void } = $props();

  let loading = $state(false);
  let globalError = $state('');
  let form = $state({
    type: 'UTAMA',
    name: '',
    contractValue: '',
    dpPercentage: '20',
    retentionPercentage: '5',
    signedDate: '',
    billingMethod: 'PROGRES_BULANAN',
    billingTopDays: '30',
    retentionPeriodMonths: '6',
    dpPaymentMonth: '' as number | '',
    dpPaymentYear: '' as number | '',
  });

  async function load() {
    if (!contract) return;
    loading = true;
    try {
      const c = contract;
      form = { type: c.type ?? 'UTAMA', name: c.name ?? '', contractValue: c.contractValue ?? '', dpPercentage: c.dpPercentage ?? '20', retentionPercentage: c.retentionPercentage ?? '5', signedDate: c.signedDate ?? '', billingMethod: c.billingMethod ?? 'PROGRES_BULANAN', billingTopDays: String(c.billingTopDays ?? 30), retentionPeriodMonths: String(c.retentionPeriodMonths ?? 6), dpPaymentMonth: c.dpPaymentMonth ?? '', dpPaymentYear: c.dpPaymentYear ?? '' };
    } catch (err) { toast.error('Gagal memuat kontrak. ' + errorMessage(err)); }
    finally { loading = false; }
  }

  onMount(load);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; globalError = '';
    const payload = { ...form, billingTopDays: Number(form.billingTopDays), retentionPeriodMonths: form.retentionPeriodMonths === '' ? null : Number(form.retentionPeriodMonths), contractValue: form.contractValue.trim(), name: form.name.trim() };
    try {
      await apiRequest(`/api/projects/${projectId}/contracts`, {
        method: 'POST',
        body: JSON.stringify({ ...payload, id: contractId ?? undefined }),
      });
      toast.success(contractId ? 'Kontrak diperbarui.' : 'Kontrak ditambahkan.');
      onSuccess();
    } catch (err) {
      globalError = 'Gagal menyimpan kontrak. ' + errorMessage(err);
      for (const k of ['name','contractValue','dpPercentage','retentionPercentage','signedDate','billingMethod','billingTopDays','retentionPeriodMonths','dpPaymentMonth','dpPaymentYear']) {
        const m = fieldErrorMessage(err, k); if (m) (globalError as any)[k] = m;
      }
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

<Modal bind:open title={contractId ? 'Ubah Kontrak' : 'Tambah Kontrak / Addendum'} description="Nilai kontrak dipakai untuk perhitungan Cash In, DP awal, dan retensi." size="md" busy={loading}>
  <form id="form-kontrak" onsubmit={submit} class="space-y-3">
    {#if globalError}<Alert tone="danger" title="Gagal menyimpan kontrak">{globalError}</Alert>{/if}
    <Field label="Tipe Kontrak" required htmlFor="c-type">
      <Select id="c-type" bind:value={form.type}>
        <option value="UTAMA">UTAMA</option>
        <option value="ADDENDUM">ADDENDUM</option>
      </Select>
    </Field>
    <Field label="Nama Kontrak" required htmlFor="c-name"><Input id="c-name" required bind:value={form.name} placeholder="Kontrak Utama" /></Field>
    <div class="grid gap-3 sm:grid-cols-2">
      <Field label="Nilai Kontrak (Rp)" required htmlFor="c-value" hint="Angka tanpa pemisah ribuan, maksimal 2 desimal."><Input id="c-value" required inputmode="decimal" bind:value={form.contractValue} placeholder="68376899600" /></Field>
      <Field label="DP (%)" htmlFor="c-dp"><Input id="c-dp" inputmode="decimal" bind:value={form.dpPercentage} /></Field>
      <Field label="Retensi (%)" htmlFor="c-ret"><Input id="c-ret" inputmode="decimal" bind:value={form.retentionPercentage} /></Field>
      <Field label="Tanggal Kontrak" htmlFor="c-signed"><Input id="c-signed" type="date" bind:value={form.signedDate} /></Field>
    </div>
    <div class="grid gap-3 sm:grid-cols-2">
      <Field label="Metode Penagihan" htmlFor="c-bm">
        <Select id="c-bm" bind:value={form.billingMethod}>
          <option value="PROGRES_BULANAN">PROGRES_BULANAN</option>
          <option value="TERMIN_MILESTONE">TERMIN_MILESTONE</option>
        </Select>
      </Field>
      <Field label="TOP Penagihan (hari)" htmlFor="c-top"><Input id="c-top" type="number" min="0" max="365" bind:value={form.billingTopDays} /></Field>
      <Field label="Periode Retensi (bulan)" htmlFor="c-rp"><Input id="c-rp" type="number" min="0" max="120" bind:value={form.retentionPeriodMonths} /></Field>
    </div>
    <PeriodFields monthLabel="Bulan Pembayaran DP" yearLabel="Tahun Pembayaran DP" monthId="c-dpm" yearId="c-dpy" allowEmpty bind:month={form.dpPaymentMonth} bind:year={form.dpPaymentYear} />
    <p class="text-xs text-slate-600">Pembayaran DP bersifat opsional — bulan penerimaan DP awal.</p>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={onClose}>Batal</Button>
    <Button type="submit" form="form-kontrak" loading={loading}>Simpan</Button>
  {/snippet}
</Modal>

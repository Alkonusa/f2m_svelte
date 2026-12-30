<script lang="ts">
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

  let { open = $bindable(false), onCreated }: { open?: boolean; onCreated?: (projectId: string) => void } = $props();
  let loading = $state(false);
  let globalError = $state('');
  let errors = $state<Record<string, string | undefined>>({});
  const now = new Date();
  let f = $state({ code: '', name: '', status: 'PERENCANAAN', location: '', ownerName: '', startDate: '', startMonth: now.getMonth() + 1 as number | '', startYear: now.getFullYear() as number | '', endMonth: now.getMonth() + 1 as number | '', endYear: now.getFullYear() + 1 as number | '', contractName: '', contractValue: '', dp: '20', retention: '5', signedDate: '', dpMonth: '' as number | '', dpYear: '' as number | '' });

  function fe(field: string) {
    return errors[field] ?? fieldErrorMessage(undefined, field);
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; globalError = ''; errors = {};
    const payload = {
      code: f.code.trim(), name: f.name.trim(), status: f.status,
      location: f.location.trim() || null, ownerName: f.ownerName.trim() || null,
      startDate: f.startDate || null,
      cashFlowStartYear: Number(f.startYear), cashFlowStartMonth: Number(f.startMonth),
      cashFlowEndYear: Number(f.endYear), cashFlowEndMonth: Number(f.endMonth),
      contracts: [{
        type: 'UTAMA', name: f.contractName.trim(), contractValue: f.contractValue.trim(),
        dpPercentage: f.dp.trim() || undefined, retentionPercentage: f.retention.trim() || undefined,
        signedDate: f.signedDate || null,
        dpPaymentYear: f.dpYear === '' ? null : Number(f.dpYear),
        dpPaymentMonth: f.dpMonth === '' ? null : Number(f.dpMonth),
      }],
    };
    try {
      const res = await apiRequest<{ project: { id: string; name: string } }>('/api/projects', { method: 'POST', body: JSON.stringify(payload) });
      toast.success(`Proyek "${res.project.name}" berhasil dibuat dan siap dibuka.`);
      open = false;
      onCreated?.(res.project.id);
    } catch (err) {
      globalError = 'Gagal menyimpan proyek. ' + errorMessage(err);
      for (const k of ['code','name','location','ownerName','status','startDate','cashFlowStartYear','cashFlowStartMonth','cashFlowEndYear','cashFlowEndMonth','contracts','contractValue','name']) {
        const m = fieldErrorMessage(err, k); if (m) errors[k] = m;
      }
      const c0 = fieldErrorMessage(err, 'contracts.0.contractValue'); if (c0) errors.contractValue = c0;
      const cn = fieldErrorMessage(err, 'contracts.0.name'); if (cn) errors.contractName = cn;
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

<Modal bind:open title="Tambah Proyek Baru" description="Satu master proyek memiliki lima divisi standar (A–E) dan satu kontrak utama." size="lg" busy={loading}>
  <form id="form-proyek-baru" onsubmit={submit} class="space-y-5">
    {#if globalError}<Alert tone="danger" title="Gagal menyimpan proyek">{globalError}</Alert>{/if}
    <fieldset class="space-y-3">
      <legend class="text-sm font-semibold text-slate-900">Identitas Proyek</legend>
      <div class="grid gap-3 sm:grid-cols-2">
        <Field label="Kode Proyek" required htmlFor="np-code" error={errors.code}><Input id="np-code" required bind:value={f.code} placeholder="F2M-FMR-002" /></Field>
        <Field label="Status" htmlFor="np-status">
          <Select id="np-status" bind:value={f.status}>
            {#each Object.entries(PROJECT_STATUS_LABELS) as [v, l] (v)}<option value={v}>{l}</option>{/each}
          </Select>
        </Field>
        <Field label="Nama Proyek" required htmlFor="np-name" error={errors.name}><Input id="np-name" required bind:value={f.name} placeholder="Fairfield Merauke - Tahap 2" /></Field>
        <Field label="Tanggal Mulai" htmlFor="np-start"><Input id="np-start" type="date" bind:value={f.startDate} /></Field>
        <Field label="Lokasi" htmlFor="np-location"><Input id="np-location" bind:value={f.location} placeholder="Merauke, Papua Selatan" /></Field>
        <Field label="Nama Owner" htmlFor="np-owner"><Input id="np-owner" bind:value={f.ownerName} placeholder="PT. Alkonusa Teknik Inti" /></Field>
      </div>
    </fieldset>
    <fieldset class="space-y-3">
      <legend class="text-sm font-semibold text-slate-900">Rentang Cash Flow &amp; Lead-Time</legend>
      <div class="grid gap-3 sm:grid-cols-2">
        <PeriodFields monthLabel="Periode Awal (bulan)" yearLabel="Periode Awal (tahun)" monthId="np-sm" yearId="np-sy" bind:month={f.startMonth} bind:year={f.startYear} />
        <PeriodFields monthLabel="Periode Akhir (bulan)" yearLabel="Periode Akhir (tahun)" monthId="np-em" yearId="np-ey" bind:month={f.endMonth} bind:year={f.endYear} />
      </div>
    </fieldset>
    <fieldset class="space-y-3">
      <legend class="text-sm font-semibold text-slate-900">Kontrak Utama</legend>
      <div class="grid gap-3 sm:grid-cols-2">
        <Field label="Nama Kontrak" required htmlFor="np-cname" error={errors.contractName}><Input id="np-cname" required bind:value={f.contractName} placeholder="Kontrak Utama" /></Field>
        <Field label="Nilai Kontrak (Rp)" required htmlFor="np-cvalue" hint="Angka tanpa pemisah ribuan, maksimal 2 desimal." error={errors.contractValue}><Input id="np-cvalue" required inputmode="decimal" bind:value={f.contractValue} placeholder="68376899600" /></Field>
        <Field label="DP (%)" htmlFor="np-dp"><Input id="np-dp" inputmode="decimal" bind:value={f.dp} /></Field>
        <Field label="Retensi (%)" htmlFor="np-ret"><Input id="np-ret" inputmode="decimal" bind:value={f.retention} /></Field>
        <Field label="Tanggal Kontrak" htmlFor="np-signed"><Input id="np-signed" type="date" bind:value={f.signedDate} /></Field>
        <PeriodFields monthLabel="Bulan Pembayaran DP" yearLabel="Tahun Pembayaran DP" monthId="np-dpm" yearId="np-dpy" allowEmpty bind:month={f.dpMonth} bind:year={f.dpYear} />
      </div>
      <p class="text-xs text-slate-600">Pembayaran DP bersifat opsional — bulan penerimaan DP awal.</p>
    </fieldset>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={() => (open = false)}>Batal</Button>
    <Button type="submit" form="form-proyek-baru" loading={loading}>Simpan &amp; Buka Workspace</Button>
  {/snippet}
</Modal>

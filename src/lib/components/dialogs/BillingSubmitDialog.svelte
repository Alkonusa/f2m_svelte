<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { periodLabel } from '$lib/format';

  interface BillingPeriodOption {
    periodYear: number;
    periodMonth: number;
    cumulativeProgressPct: string;
    periodProgressPct: string;
    alreadyBilledPct: string;
    remainingProgressPct: string;
    available: boolean;
    unavailableReason?: string;
  }

  let {
    open = $bindable(false),
    projectId,
    projectCode,
    options,
    mainContractName = '',
    mainContractError = '',
    onClose,
    onSuccess,
  }: {
    open?: boolean;
    projectId: string;
    projectCode: string;
    options: BillingPeriodOption[];
    mainContractName?: string;
    mainContractError?: string;
    onClose: () => void;
    onSuccess: () => void;
  } = $props();

  let loading = $state(false);
  let globalError = $state('');
  let form = $state({
    periodKey: '',
    invoiceNumber: '',
    submittedDate: '',
    dueDate: '',
    notes: '',
  });

  const availableOptions = $derived((options ?? []).filter((o) => o.available));
  const selected = $derived(
    availableOptions.find((o) => `${o.periodYear}-${o.periodMonth}` === form.periodKey) ?? null,
  );

  $effect(() => {
    if (open) {
      form.submittedDate = new Date().toISOString().slice(0, 10);
      form.periodKey = availableOptions.length === 1 ? `${availableOptions[0].periodYear}-${availableOptions[0].periodMonth}` : '';
      globalError = '';
    }
  });

  function periodText(o: BillingPeriodOption): string {
    return `${periodLabel(o.periodYear, o.periodMonth, 'long')} — progres ${o.periodProgressPct}%`;
  }

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    if (!selected) {
      globalError = 'Pilih periode tagihan dari progres realisasi.';
      return;
    }
    loading = true;
    globalError = '';
    const payload = {
      periodYear: selected.periodYear,
      periodMonth: selected.periodMonth,
      invoiceNumber: form.invoiceNumber.trim(),
      submittedDate: form.submittedDate,
      dueDate: form.dueDate || null,
      notes: form.notes.trim() || null,
    };
    try {
      await apiRequest(`/api/projects/${projectId}/billings`, {
        method: 'POST',
        body: JSON.stringify({ action: 'create-billing', payload }),
      });
      toast.success('Tagihan diajukan.');
      onSuccess();
    } catch (err) {
      globalError = 'Gagal mengajukan tagihan. ' + errorMessage(err);
      for (const k of ['periodYear', 'periodMonth', 'invoiceNumber', 'submittedDate', 'dueDate']) {
        const m = fieldErrorMessage(err, k);
        if (m) globalError += ` ${m}`;
      }
      toast.error(globalError);
    } finally {
      loading = false;
    }
  }
</script>

<Modal bind:open title="Ajukan Tagihan" description="Periode tagihan diambil dari progres realisasi kontrak utama. Persentase ditagih otomatis dari delta progres periode." size="lg" busy={loading}>
  <form id="form-ajukan-tagihan" onsubmit={submit} class="space-y-3">
    {#if globalError}<Alert tone="danger" title="Gagal mengajukan tagihan">{globalError}</Alert>{/if}
    {#if mainContractError}
      <Alert tone="warning" title="Tidak bisa mengajukan tagihan">{mainContractError}</Alert>
    {:else if availableOptions.length === 0}
      <Alert tone="warning" title="Belum ada periode yang bisa ditagih">Belum ada progres realisasi yang siap ditagih, atau semua periode realisasi sudah ditagih / ditutup.</Alert>
    {/if}

    <div class="grid gap-3 sm:grid-cols-2">
      <Field label="Kode Proyek" htmlFor="bs-project-code" hint={mainContractName ? `Kontrak utama: ${mainContractName}` : undefined}>
        <Input id="bs-project-code" value={projectCode} readonly class="bg-slate-50" />
      </Field>

      <Field label="Periode Tagihan" required htmlFor="bs-period">
        <Select id="bs-period" required bind:value={form.periodKey} disabled={availableOptions.length === 0 || !!mainContractError}>
          <option value="">— Pilih periode realisasi —</option>
          {#each availableOptions as o (`${o.periodYear}-${o.periodMonth}`)}
            <option value={`${o.periodYear}-${o.periodMonth}`}>{periodText(o)}</option>
          {/each}
        </Select>
      </Field>

      <Field label="Progress Realisasi Periode (%)" htmlFor="bs-progress" hint="Delta progress realisasi kumulatif periode ini.">
        <Input id="bs-progress" value={selected ? `${selected.periodProgressPct}% (kumulatif ${selected.cumulativeProgressPct}%)` : '—'} readonly class="bg-slate-50" />
      </Field>

      <Field label="Persentase yang Ditagih (%)" htmlFor="bs-pct" hint="Otomatis dari sisa progress realisasi periode.">
        <Input id="bs-pct" value={selected ? selected.remainingProgressPct : ''} readonly class="bg-slate-50" placeholder="Pilih periode dulu" />
      </Field>

      <Field label="No. Invoice / BAPP" required htmlFor="bs-inv">
        <Input id="bs-inv" required bind:value={form.invoiceNumber} placeholder="INV/2026/001" />
      </Field>

      <Field label="Tanggal Ajuan" required htmlFor="bs-sub">
        <Input id="bs-sub" type="date" required bind:value={form.submittedDate} />
      </Field>

      <Field label="Jatuh Tempo" htmlFor="bs-due">
        <Input id="bs-due" type="date" bind:value={form.dueDate} />
      </Field>

      <div class="sm:col-span-2">
        <Field label="Catatan" htmlFor="bs-notes">
          <Input id="bs-notes" bind:value={form.notes} maxlength={500} placeholder="Opsional" />
        </Field>
      </div>
    </div>

    {#if selected && Number(selected.alreadyBilledPct) > 0}
      <p class="text-xs text-amber-700">Periode ini sudah pernah ditagih {selected.alreadyBilledPct}%. Sisa yang bisa diajukan: {selected.remainingProgressPct}%.</p>
    {/if}
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={onClose}>Batal</Button>
    <Button type="submit" form="form-ajukan-tagihan" loading={loading} disabled={!selected || !!mainContractError}>Ajukan</Button>
  {/snippet}
</Modal>

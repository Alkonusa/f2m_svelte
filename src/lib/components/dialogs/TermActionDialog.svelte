<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import { apiRequest, errorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { formatCurrency, formatDate } from '$lib/format';
  import { PO_PAYMENT_METHOD_LABELS, PO_PAYMENT_TERM_STATUS_LABELS } from '$lib/roles';

  export interface TermTarget { termId: string; label: string; amount: string; status: string; paymentMethod: string | null; effectiveDate: string | null; poNumber: string | null; projectName?: string; giroDueDate?: string | null; isLocked?: boolean }
  let { open = $bindable(false), term, onSuccess }: { open?: boolean; term: TermTarget | null; onSuccess?: () => void } = $props();

  let loading = $state(false);
  let globalError = $state('');
  let action = $state<'bayar' | 'serahkan-giro' | 'cairkan-giro' | 'batalkan'>('bayar');
  let paidDate = $state(''); let method = $state('TRANSFER'); let notes = $state('');
  let giroNumber = $state(''); let giroDueDate = $state('');

  const available = $derived.by(() => {
    if (!term) return [] as { key: typeof action; label: string }[];
    if (term.status === 'BELUM_BAYAR') return term.paymentMethod === 'GIRO'
      ? [{ key: 'serahkan-giro' as const, label: 'Serahkan Giro' }]
      : [{ key: 'bayar' as const, label: 'Bayar Termin' }];
    if (term.status === 'GIRO_BEREDAR') return [{ key: 'cairkan-giro' as const, label: 'Cairkan Giro' }, { key: 'batalkan' as const, label: 'Batalkan Status Pembayaran' }];
    if (term.status === 'LUNAS') return [{ key: 'batalkan' as const, label: 'Batalkan Status Pembayaran' }];
    return [];
  });

  $effect(() => {
    if (open && term) { action = available[0]?.key ?? 'bayar'; paidDate = ''; notes = ''; giroNumber = ''; giroDueDate = term.giroDueDate ?? ''; globalError = ''; }
  });

  const submitLabel = $derived(available.find((a) => a.key === action)?.label ?? 'Simpan');
  const successMessages: Record<string, string> = {
    bayar: 'Termin berhasil ditandai Lunas.',
    'serahkan-giro': 'Giro berhasil diserahkan dan berstatus Giro Beredar.',
    'cairkan-giro': 'Giro berhasil dicairkan dan termin berstatus Lunas.',
    batalkan: 'Status pembayaran termin berhasil dikembalikan ke Belum Bayar.',
  };

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading || !term) return;
    loading = true; globalError = '';
    const body: Record<string, unknown> = { action };
    if (action === 'bayar') { body.paymentMethod = method; if (paidDate) body.paidDate = paidDate; if (notes.trim()) body.notes = notes.trim(); }
    if (action === 'serahkan-giro') { body.giroNumber = giroNumber.trim(); body.giroDueDate = giroDueDate; if (notes.trim()) body.notes = notes.trim(); }
    if (action === 'cairkan-giro') { if (paidDate) body.paidDate = paidDate; if (notes.trim()) body.notes = notes.trim(); }
    try {
      await apiRequest(`/api/finance/po/terms/${term.termId}`, { method: 'PATCH', body: JSON.stringify(body) });
      toast.success(successMessages[action]);
      open = false; onSuccess?.();
    } catch (err) {
      globalError = 'Gagal memproses aksi termin. ' + errorMessage(err);
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

{#if term}
<Modal bind:open title={`Aksi Termin — ${term.label}`} description={`${term.poNumber ?? 'Tanpa nomor PO'}${term.projectName ? ` • ${term.projectName}` : ''}`} size="md" busy={loading}>
  <form id="form-aksi-termin" onsubmit={submit} class="space-y-4">
    {#if globalError}<Alert tone="danger" title="Gagal memproses aksi termin">{globalError}</Alert>{/if}
    <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
      <div class="rounded-lg bg-slate-50 px-3 py-2"><p class="text-xs text-slate-500">Nominal</p><p class="num text-sm font-semibold text-slate-900">{formatCurrency(term.amount)}</p></div>
      <div class="rounded-lg bg-slate-50 px-3 py-2"><p class="text-xs text-slate-500">Status saat ini</p><StatusBadge kind="term" value={term.status} /></div>
      <div class="rounded-lg bg-slate-50 px-3 py-2"><p class="text-xs text-slate-500">Metode</p><p class="text-sm font-medium text-slate-900">{term.paymentMethod ? (PO_PAYMENT_METHOD_LABELS[term.paymentMethod] ?? term.paymentMethod) : '—'}</p></div>
      <div class="rounded-lg bg-slate-50 px-3 py-2"><p class="text-xs text-slate-500">Tanggal Efektif</p><p class="text-sm font-medium text-slate-900">{formatDate(term.effectiveDate)}</p></div>
    </div>
    {#if term.isLocked}<Alert tone="warning" title="Periode terkunci">Termin ini berada pada periode snapshot dan tidak dapat diubah.</Alert>{/if}
    <Field label="Aksi" required htmlFor="ta-action">
      <Select id="ta-action" bind:value={() => action, (v) => (action = v as typeof action)}>
        {#each available as a (a.key)}<option value={a.key}>{a.label}</option>{/each}
      </Select>
    </Field>
    {#if action === 'bayar'}
      <div class="grid gap-3 sm:grid-cols-2">
        <Field label="Metode Pembayaran" htmlFor="ta-method">
          <Select id="ta-method" bind:value={method}><option value="TRANSFER">Transfer</option><option value="CASH">Tunai</option></Select>
        </Field>
        <Field label="Tanggal Bayar" htmlFor="ta-paid" hint="Kosongkan bila dibayar hari ini (WIB)."><Input id="ta-paid" type="date" bind:value={paidDate} /></Field>
      </div>
    {:else if action === 'serahkan-giro'}
      <div class="grid gap-3 sm:grid-cols-2">
        <Field label="Nomor Giro" required htmlFor="ta-gironum"><Input id="ta-gironum" required bind:value={giroNumber} placeholder="BG-001" /></Field>
        <Field label="Tanggal Jatuh Tempo / Cair Giro" required htmlFor="ta-girodue"><Input id="ta-girodue" type="date" required bind:value={giroDueDate} /></Field>
      </div>
    {:else if action === 'cairkan-giro'}
      <Field label="Tanggal Cair Giro" htmlFor="ta-paid" hint={`Kosongkan bila cair pada jatuh tempo giro${term.giroDueDate ? ` (${formatDate(term.giroDueDate)})` : ''}.`}><Input id="ta-paid" type="date" bind:value={paidDate} /></Field>
    {:else if action === 'batalkan'}
      <Alert tone="warning" title="Konfirmasi pembatalan">Status pembayaran kembali ke Belum Bayar; nomor giro dan tanggal pembayaran dihapus. Aksi ditolak bila periode berada dalam snapshot.</Alert>
    {/if}
    {#if action !== 'batalkan'}
      <Field label="Catatan" htmlFor="ta-notes" hint="Maksimal 300 karakter."><Input id="ta-notes" bind:value={notes} maxlength={300} placeholder="Opsional" /></Field>
    {/if}
    <p class="sr-only">Status saat ini: {PO_PAYMENT_TERM_STATUS_LABELS[term.status] ?? term.status}</p>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={() => (open = false)}>Batal</Button>
    <Button type="submit" form="form-aksi-termin" variant={action === 'batalkan' ? 'danger' : 'primary'} loading={loading} disabled={term.isLocked}>{submitLabel}</Button>
  {/snippet}
</Modal>
{/if}

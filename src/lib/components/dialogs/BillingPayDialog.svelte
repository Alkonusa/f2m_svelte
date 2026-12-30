<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { apiRequest, errorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';

  let { open = $bindable(false), projectId, billingId, invoiceNumber, onClose, onSuccess }: {
    open?: boolean; projectId: string; billingId: string; invoiceNumber?: string; onClose?: () => void; onSuccess?: () => void;
  } = $props();
  let loading = $state(false);
  let globalError = $state('');
  let paidDate = $state(new Date().toISOString().slice(0, 10));

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; globalError = '';
    try {
      await apiRequest(`/api/projects/${projectId}/billings`, {
        method: 'POST',
        body: JSON.stringify({ action: 'mark-billing-paid', payload: { billingId, paidDate: paidDate || null } }),
      });
      toast.success(`Pembayaran tagihan ${invoiceNumber ?? ''} berhasil dicatat dan berstatus LUNAS.`.trim());
      open = false; onSuccess?.();
    } catch (err) {
      globalError = 'Gagal mencatat pembayaran. ' + errorMessage(err);
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

<Modal bind:open title="Catat Pembayaran Tagihan" description="Status tagihan berubah menjadi LUNAS dan tanggal cair disimpan." size="sm" busy={loading}>
  <form id="form-bayar-tagihan" onsubmit={submit} class="space-y-4">
    {#if globalError}<Alert tone="danger" title="Gagal mencatat pembayaran">{globalError}</Alert>{/if}
    <Field label="Tanggal Cair" required htmlFor="bp-date"><Input id="bp-date" type="date" required bind:value={paidDate} /></Field>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={() => { open = false; onClose?.(); }}>Batal</Button>
    <Button type="submit" form="form-bayar-tagihan" loading={loading}>Catat Pembayaran</Button>
  {/snippet}
</Modal>

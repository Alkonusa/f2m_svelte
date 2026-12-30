<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';

  let { open = $bindable(false), projectId, budgetItemId, budgetItem, divisions = [], onClose, onSuccess }: { open?: boolean; projectId: string; budgetItemId: string | null; budgetItem?: Record<string, any> | null; divisions?: Array<{id: string; code: string; name: string}>; onClose: () => void; onSuccess: () => void } = $props();
  let loading = $state(false);
  let globalError = $state('');
  let form = $state({ divisionId: '', itemCode: '', description: '', specification: '', pbBudgetValue: '', pnValue: '' });

  async function load() {
    if (!budgetItem) return;
    loading = true;
    try {
      const b = budgetItem;
      form = { divisionId: b.divisionId ?? '', itemCode: b.itemCode ?? '', description: b.description ?? '', specification: b.specification ?? '', pbBudgetValue: b.pbBudgetValue ?? '', pnValue: b.pnValue ?? '' };
    } catch (err) { toast.error('Gagal memuat item anggaran. ' + errorMessage(err)); }
    finally { loading = false; }
  }
  import { onMount } from 'svelte';
  onMount(load);

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; globalError = '';
    const payload = { divisionId: form.divisionId, itemCode: form.itemCode.trim(), description: form.description.trim(), specification: form.specification.trim() || null, pbBudgetValue: form.pbBudgetValue.trim(), pnValue: form.pnValue.trim() || null };
    try {
      if (budgetItemId) {
        await apiRequest(`/api/projects/${projectId}/procurement/budget/${budgetItemId}`, { method: 'PATCH', body: JSON.stringify(payload) });
        toast.success('Item anggaran diperbarui.');
      } else {
        await apiRequest(`/api/projects/${projectId}/procurement`, { method: 'POST', body: JSON.stringify({ entity: 'budgetItem', payload }) });
        toast.success('Item anggaran ditambahkan.');
      }
      onSuccess();
    } catch (err) {
      globalError = 'Gagal menyimpan item anggaran. ' + errorMessage(err);
      for (const k of ['divisionId','itemCode','description','pbBudgetValue']) { const m = fieldErrorMessage(err, k); if (m) (globalError as any)[k] = m; }
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

<Modal bind:open title={budgetItemId ? 'Ubah Item Anggaran' : 'Tambah Item Anggaran (PB)'} description="Nilai PB hanya dihitung satu kali, sedangkan PO dapat dipecah menjadi beberapa transaksi." size="md" busy={loading}>
  <form id="form-budget" onsubmit={submit} class="space-y-3">
    {#if globalError}<Alert tone="danger" title="Gagal menyimpan item anggaran">{globalError}</Alert>{/if}
    <Field label="Divisi Pekerjaan" required htmlFor="bi-div"><Select id="bi-div" required bind:value={form.divisionId}><option value="">— Pilih divisi —</option>{#each divisions as d (d.id)}<option value={d.id}>{d.code} — {d.name}</option>{/each}</Select></Field>
    <Field label="Kode Item" required htmlFor="bi-code"><Input id="bi-code" required bind:value={form.itemCode} placeholder="C-01" /></Field>
    <Field label="Deskripsi" required htmlFor="bi-desc"><Input id="bi-desc" required bind:value={form.description} placeholder="Pekerjaan struktur beton K-350" /></Field>
    <Field label="Spesifikasi" htmlFor="bi-spec"><Input id="bi-spec" bind:value={form.specification} placeholder="Opsional — detail teknis material" /></Field>
    <div class="grid gap-3 sm:grid-cols-2">
      <Field label="Nilai PB (Rp)" required htmlFor="bi-pb" hint="Angka tanpa pemisah ribuan, maksimal 2 desimal."><Input id="bi-pb" required inputmode="decimal" bind:value={form.pbBudgetValue} placeholder="5000000000" /></Field>
      <Field label="Nilai PN (Rp)" htmlFor="bi-pn" hint="Opsional"><Input id="bi-pn" inputmode="decimal" bind:value={form.pnValue} placeholder="0" /></Field>
    </div>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={onClose}>Batal</Button>
    <Button type="submit" form="form-budget" loading={loading}>Simpan</Button>
  {/snippet}
</Modal>

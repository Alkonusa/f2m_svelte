<script lang="ts">
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { apiRequest, errorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { ROLE_LABELS, type Role } from '$lib/roles';

  let { open = $bindable(false), projectId, onClose, onSuccess }: { open?: boolean; projectId: string; onClose: () => void; onSuccess: () => void } = $props();
  let loading = $state(false);
  let globalError = $state('');
  let form = $state({ userId: '', projectRole: '' });
  let users = $state<Array<{id: string; name: string; username: string; role: string}>>([]);
  import { onMount } from 'svelte';
  onMount(async () => { try { const res = await apiRequest<{ users: Array<{id: string; name: string; username: string; role: string}> }>('/api/users'); users = res.users ?? []; } catch (e) { toast.error('Gagal memuat daftar pengguna. ' + errorMessage(e)); } });

  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; globalError = '';
    try {
      await apiRequest(`/api/projects/${projectId}/members`, {
        method: 'POST',
        body: JSON.stringify({ userId: form.userId, projectRole: form.projectRole || null }),
      });
      toast.success('Anggota ditambahkan.');
      onSuccess();
    } catch (err) {
      globalError = 'Gagal menambah anggota. ' + errorMessage(err);
      toast.error(globalError);
    } finally { loading = false; }
  }
</script>

<Modal bind:open title="Tambah Anggota Proyek" description="Anggota hanya dapat mengakses proyek yang ditugaskan kepadanya." size="sm" busy={loading}>
  <form id="form-anggota" onsubmit={submit} class="space-y-3">
    {#if globalError}<Alert tone="danger" title="Gagal menambah anggota">{globalError}</Alert>{/if}
    <Alert tone="info" title="Role Global vs Role Proyek">Role proyek mengizinkan perubahan pada proyek ini (PIC/PM = edit MOS; PURCHASING = kelola pengadaan; KEUANGAN = kelola cash flow). Kosongkan untuk menggunakan role global.</Alert>
    <Field label="Pengguna" required htmlFor="m-user">
      <Select id="m-user" required bind:value={form.userId}>
        <option value="">— Pilih pengguna —</option>
        {#each users as u (u.id)}<option value={u.id}>{u.name} (@{u.username}) — {u.role}</option>{/each}
      </Select>
    </Field>
    <Field label="Peran dalam Proyek" htmlFor="m-prole">
      <Select id="m-prole" bind:value={form.projectRole}>
        <option value="">— role global —</option>
        <option value="PIC_PROYEK">PIC Proyek</option>
        <option value="PM_PROYEK">PM Proyek</option>
        <option value="PURCHASING">Purchasing</option>
        <option value="KEUANGAN">Keuangan</option>
      </Select>
    </Field>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={onClose}>Batal</Button>
    <Button type="submit" form="form-anggota" loading={loading}>Tambah</Button>
  {/snippet}
</Modal>

<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { invalidateAll } from '$app/navigation';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { ROLE_LABELS, ROLE_BADGE_CLASS, type Role } from '$lib/roles';
  import { formatDateTime } from '$lib/format';

  let { data } = $props();
  const users = $derived(data.users as Array<Record<string, any>>);

  let dialogOpen = $state(false);
  let dialogMode = $state<'create' | 'edit'>('create');
  let tempPassword = $state('');
  let tempPasswordUser = $state('');
  let editUser: Record<string, any> | null = $state(null);
  let loading = $state(false);
  let errorMsg = $state('');
  let form = $state({ name: '', username: '', password: '', role: 'PIC_PROYEK' as Role, isActive: true });

  function openCreate() { dialogMode = 'create'; editUser = null; form = { name: '', username: '', password: '', role: 'PIC_PROYEK', isActive: true }; dialogOpen = true; }
  function openEdit(u: Record<string, any>) { dialogMode = 'edit'; editUser = u; form = { name: u.name, username: u.username, password: '', role: u.role, isActive: u.isActive }; dialogOpen = true; }
  async function submit(e: SubmitEvent) {
    e.preventDefault();
    if (loading) return;
    loading = true; errorMsg = '';
    try {
      if (dialogMode === 'create') {
        await apiRequest('/api/admin/users', { method: 'POST', body: JSON.stringify({ name: form.name.trim(), username: form.username.trim().toLowerCase(), password: form.password, role: form.role, email: null }) });
        toast.success('Anggota ditambahkan.');
      } else {
        const payload: Record<string, any> = { name: form.name.trim() };
        if (form.username !== editUser!.username) payload.username = form.username.trim().toLowerCase();
        if (form.password) payload.password = form.password;
        if (form.role !== editUser!.role) payload.role = form.role;
        if (form.isActive !== editUser!.isActive) payload.isActive = form.isActive;
        await apiRequest(`/api/admin/users/${editUser!.id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        toast.success('Anggota diperbarui.');
      }
      dialogOpen = false;
      await invalidateAll();
    } catch (err) { errorMsg = 'Gagal menyimpan anggota. ' + errorMessage(err); toast.error(errorMsg); }
    finally { loading = false; }
  }
</script>

<svelte:head><title>Kelola Pengguna | F2M</title></svelte:head>

<div class="space-y-5">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Kelola Pengguna</h1>
      <p class="mt-1 text-sm text-slate-600">Manajemen akun pengguna dan penugasan proyek.</p>
    </div>
    <Button onclick={openCreate}>＋ Tambah Anggota</Button>
  </div>

  <Card title="Daftar Pengguna">
    {#if users.length === 0}
      <EmptyState title="Tidak ada pengguna" description="Tambahkan anggota baru untuk memulai." />
    {:else}
      <div class="matrix-scroll">
        <table class="w-full min-w-[820px] text-left text-sm">
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">Username</th><th scope="col" class="px-3 py-2">Nama</th><th scope="col" class="px-3 py-2">Email</th><th scope="col" class="px-3 py-2">Role</th><th scope="col" class="px-3 py-2">Aktif</th><th scope="col" class="px-3 py-2 text-right">Aksi</th></tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            {#each users as u (u.id)}
              <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <td class="font-mono text-slate-700">{u.username}{#if u.isSelf} <Badge tone="info">Anda</Badge>{/if}</td>
                <td class="font-medium text-slate-900">{u.name}</td>
                <td>{u.email ?? '—'}</td>
                <td><StatusBadge kind="role" value={u.role} /></td>
                <td>{u.isActive ? 'Aktif' : 'Nonaktif'}</td>
                <td class="text-right">
                  <div class="flex justify-end gap-1.5">
                    <Button variant="outline" size="sm" onclick={() => openEdit(u)}>Ubah</Button>
                    <Button variant="outline" size="sm" onclick={async () => { try { const res = await apiRequest<{ temporaryPassword: string; user: { username: string } }>(`/api/admin/users/${u.id}/reset-password`, { method: 'POST' }); tempPassword = res.temporaryPassword; tempPasswordUser = res.user.username; await invalidateAll(); } catch (e) { toast.error('Gagal reset password. ' + errorMessage(e)); } }}>Reset Password</Button>
                    <Button variant="ghost" size="sm" class="text-rose-600 hover:bg-rose-50" onclick={async () => { if (!confirm(`Nonaktifkan pengguna "${u.username}"? Akun tidak dapat login lagi (soft-delete).`)) return; try { await apiRequest(`/api/admin/users/${u.id}`, { method: 'DELETE' }); await invalidateAll(); toast.success('Pengguna dinonaktifkan.'); } catch (e) { toast.error('Gagal menonaktifkan pengguna. ' + errorMessage(e)); } }}>Hapus</Button>
                  </div>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</div>

{#if tempPassword}
  <div class="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="alert">
    <p class="font-semibold">Password sementara untuk {tempPasswordUser} (sekali tampil):</p>
    <div class="mt-2 flex flex-wrap items-center gap-2">
      <code class="rounded bg-white px-3 py-1.5 font-mono text-base ring-1 ring-amber-200">{tempPassword}</code>
      <Button variant="outline" size="sm" onclick={async () => { try { await navigator.clipboard.writeText(tempPassword); toast.success('Password disalin.'); } catch { toast.error('Gagal menyalin password.'); } }}>Salin</Button>
      <Button variant="ghost" size="sm" onclick={() => (tempPassword = '')}>Tutup</Button>
    </div>
    <p class="mt-2 text-xs">Berikan password ini secara aman kepada pengguna. Password tidak disimpan di database dalam bentuk teks dan tidak akan ditampilkan lagi.</p>
  </div>
{/if}

<Modal bind:open={dialogOpen} title={dialogMode === 'create' ? 'Tambah Anggota' : 'Ubah Anggota'} description={dialogMode === 'create' ? 'Anggota baru akan dapat login dan diberi tugas proyek.' : 'Perbarui detail akun pengguna.'} size="md" busy={loading}>
  <form id="form-user" onsubmit={submit} class="space-y-3">
    {#if errorMsg}<Alert tone="danger" title="Gagal menyimpan anggota">{errorMsg}</Alert>{/if}
    <Field label="Nama Lengkap" required htmlFor="u-name"><Input id="u-name" required bind:value={form.name} placeholder="mis. Budi Santoso" /></Field>
    <Field label="Username" required htmlFor="u-username" hint="2–32 karakter, huruf/angka/titik/garis bawah/hubung. Huruf kecil.">{#if dialogMode === 'edit'}<Input id="u-username" disabled bind:value={form.username} />{:else}<Input id="u-username" required bind:value={form.username} placeholder="mis. budi.santoso" />{/if}</Field>
    {#if dialogMode === 'create'}<Field label="Password" required htmlFor="u-pw" hint="Minimal 8 karakter."><Input id="u-pw" type="password" required bind:value={form.password} placeholder="••••••••" /></Field>{/if}
    <Field label="Role Global" required htmlFor="u-role"><Select id="u-role" required bind:value={form.role}><option value="ADMIN">Administrator</option><option value="DIREKSI">Direksi</option><option value="PIC_PROYEK">PIC Proyek</option><option value="PM_PROYEK">PM Proyek</option><option value="PURCHASING">Purchasing</option><option value="KEUANGAN">Keuangan</option></Select></Field>
    <div class="space-y-1"><label for="u-active" class="block text-sm font-medium text-slate-800">Status Akun</label><label class="flex items-center gap-2 text-sm text-slate-700"><input id="u-active" type="checkbox" bind:checked={form.isActive} class="h-4 w-4 rounded border-slate-300 accent-indigo-600" /> Aktif</label><p class="text-xs text-slate-600">Akun nonaktif tidak dapat login.</p></div>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={loading} onclick={() => (dialogOpen = false)}>Batal</Button>
    <Button type="submit" form="form-user" loading={loading}>Simpan</Button>
  {/snippet}
</Modal>

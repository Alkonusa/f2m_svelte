<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import { formatDateTime } from '$lib/format';
  import { ACTION_LABELS, ACTION_CLASS, ENTITY_LABELS } from '$lib/roles';
  import { apiRequest, errorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';

  let { data } = $props();
  let override = $state<Record<string, any> | null>(null);
  const result = $derived(override ?? (data.result as Record<string, any>));
  const logs = $derived(result.logs ?? []);
  const pagination = $derived(result.pagination ?? { page: 1, pageSize: 50, total: 0, totalPages: 1 });
  const filters = $derived(result.filters ?? { projects: [], users: [], roles: [], actions: [] });

  let filter = $state({ projectId: '', userId: '', role: '', action: '', dateFrom: '', dateTo: '', page: pagination.page, pageSize: pagination.pageSize });
  let loading = $state(false);
  let errorMsg = $state('');

  async function load() {
    loading = true; errorMsg = '';
    const params = new URLSearchParams();
    Object.entries(filter).forEach(([k, v]) => { if (v !== '' && v !== undefined && v !== null) params.set(k, String(v)); });
    try {
      override = await apiRequest<Record<string, any>>(`/api/admin/activity-logs?${params}`);
    } catch (err) { errorMsg = 'Gagal memuat activity log. ' + errorMessage(err); toast.error(errorMsg); }
    finally { loading = false; }
  }
</script>

<svelte:head><title>Activity Log | F2M</title></svelte:head>

<div class="space-y-5">
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Activity Log</h1>
      <p class="mt-1 text-sm text-slate-600">Jejak audit terpusat seluruh mutasi data.</p>
    </div>
  </div>

  <Card title="Filter &amp; Pencarian">
    <div class="space-y-3">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <Field label="Proyek" htmlFor="al-proj"><Select id="al-proj" bind:value={filter.projectId}><option value="">Semua</option>{#each filters.projects as p (p.id)}<option value={p.id}>{p.code} — {p.name}</option>{/each}</Select></Field>
        <Field label="Pengguna" htmlFor="al-user"><Select id="al-user" bind:value={filter.userId}><option value="">Semua</option>{#each filters.users as u (u.id)}<option value={u.id}>{u.name} (@{u.username})</option>{/each}</Select></Field>
        <Field label="Role" htmlFor="al-role"><Select id="al-role" bind:value={filter.role}><option value="">Semua</option>{#each filters.roles as r (r)}<option value={r}>{r}</option>{/each}</Select></Field>
        <Field label="Aksi" htmlFor="al-act"><Select id="al-act" bind:value={filter.action}><option value="">Semua</option>{#each filters.actions as a (a)}<option value={a}>{ACTION_LABELS[a] ?? a}</option>{/each}</Select></Field>
        <Field label="Dari Tanggal" htmlFor="al-df"><Input id="al-df" type="date" bind:value={filter.dateFrom} /></Field>
        <Field label="Sampai Tanggal" htmlFor="al-dt"><Input id="al-dt" type="date" bind:value={filter.dateTo} /></Field>
      </div>
    </div>
  </Card>

  <Card title="Riwayat Aktivitas" subtitle={`${result.total} total • Halaman ${pagination.page} / ${pagination.totalPages}`}>
    {#if loading}<p class="py-6 text-center text-sm text-slate-500" role="status">Memuat data…</p>
    {:else if errorMsg}<Alert tone="danger" title="Gagal memuat activity log">{errorMsg}</Alert>
    {:else if logs.length === 0}<EmptyState title="Belum ada aktivitas" description="Setiap mutasi data akan tercatat di sini." />
    {:else}
      <div class="matrix-scroll">
        <table class="w-full min-w-[920px] text-left text-sm">
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">Waktu</th><th scope="col" class="px-3 py-2">Aksi</th><th scope="col" class="px-3 py-2">Entitas</th><th scope="col" class="px-3 py-2">Pengguna</th><th scope="col" class="px-3 py-2">Perubahan</th></tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            {#each logs as l (l.id)}
              <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <td>{formatDateTime(l.createdAt)}</td>
                <td><Badge class={ACTION_CLASS[l.action] ?? ''}>{ACTION_LABELS[l.action] ?? l.action}</Badge></td>
                <td>{ENTITY_LABELS[l.entityName] ?? l.entityName} <span class="font-mono text-xs text-slate-500">{l.entityId.slice(0,8)}</span></td>
                <td>{l.userName} <StatusBadge kind="role" value={l.userRole} /></td>
                <td class="max-w-[360px] truncate">{l.oldValue ? `${JSON.stringify(l.oldValue).slice(0,80)} → ${JSON.stringify(l.newValue).slice(0,80)}` : '—'}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
      <div class="mt-4 flex justify-center gap-2">
        <Button variant="outline" size="sm" disabled={filter.page <= 1 || loading} onclick={() => { filter.page -= 1; load(); }}>Sebelumnya</Button>
        <span class="flex items-center px-3 text-sm text-slate-600">Halaman {filter.page} / {pagination.totalPages}</span>
        <Button variant="outline" size="sm" disabled={filter.page >= pagination.totalPages || loading} onclick={() => { filter.page += 1; load(); }}>Berikutnya</Button>
      </div>
    {/if}
  </Card>
</div>

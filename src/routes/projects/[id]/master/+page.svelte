<script lang="ts">
  import Card from '$lib/components/ui/Card.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Select from '$lib/components/ui/Select.svelte';
  import PeriodFields from '$lib/components/ui/PeriodFields.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { formatCurrency, formatDate } from '$lib/format';
  import { PROJECT_STATUS_LABELS } from '$lib/roles';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { invalidateAll } from '$app/navigation';
  import { toast } from '$lib/components/ui/toast.svelte';
  import ContractDialog from '$lib/components/dialogs/ContractDialog.svelte';
  import MemberDialog from '$lib/components/dialogs/MemberDialog.svelte';

  let { data } = $props();
  const project = $derived(data.project as Record<string, any>);
  const effectiveRole = $derived(((data as any).effectiveRole ?? (project as any).projectRole ?? (data as any).userRole) as string);
  const canManage = $derived(effectiveRole === 'ADMIN');
  const contracts = $derived((project.contracts ?? []) as Array<Record<string, any>>);
  const members = $derived((project.members ?? []) as Array<Record<string, any>>);
  const cashFlowStart = $derived(project.cashFlowStartYear && project.cashFlowStartMonth ? { year: project.cashFlowStartYear, month: project.cashFlowStartMonth } : null);
  const cashFlowEnd = $derived(project.cashFlowEndYear && project.cashFlowEndMonth ? { year: project.cashFlowEndYear, month: project.cashFlowEndMonth } : null);

  // state
  let identEdit = $state(false);
  let identSaving = $state(false);
  let identError = $state('');
  let identForm = $state({
    name: project.name ?? '',
    status: project.status ?? 'PERENCANAAN',
    location: project.location ?? '',
    ownerName: project.ownerName ?? '',
    startDate: project.startDate ?? '',
    cashFlowStartYear: cashFlowStart?.year ?? '',
    cashFlowStartMonth: cashFlowStart?.month ?? '',
    cashFlowEndYear: cashFlowEnd?.year ?? '',
    cashFlowEndMonth: cashFlowEnd?.month ?? '',
  });
  // Sinkronkan form dengan data proyek terbaru (mis. setelah invalidateAll) saat tidak sedang mengedit.
  $effect(() => {
    if (identEdit) return;
    identForm = {
      name: project.name ?? '',
      status: project.status ?? 'PERENCANAAN',
      location: project.location ?? '',
      ownerName: project.ownerName ?? '',
      startDate: project.startDate ?? '',
      cashFlowStartYear: cashFlowStart?.year ?? '',
      cashFlowStartMonth: cashFlowStart?.month ?? '',
      cashFlowEndYear: cashFlowEnd?.year ?? '',
      cashFlowEndMonth: cashFlowEnd?.month ?? '',
    };
  });
  let contractOpen = $state(false);
  let contractId: string | null = $state(null);
  let memberOpen = $state(false);
  let deletingContractId: string | null = $state(null);
  let deletingMemberId: string | null = $state(null);

  async function saveIdent() {
    if (identSaving) return;
    identSaving = true; identError = '';
    try {
      await apiRequest(`/api/projects/${project.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ project: identForm }),
      });
      identEdit = false;
      await invalidateAll();
      toast.success('Identitas proyek diperbarui.');
    } catch (err) {
      identError = 'Gagal menyimpan identitas. ' + errorMessage(err);
      toast.error(identError);
    } finally { identSaving = false; }
  }

  async function deleteContract(id: string, name: string) {
    if (!confirm(`Hapus kontrak "${name}" beserta rencana progresnya?`)) return;
    try {
      await apiRequest(`/api/projects/${project.id}/contracts/${id}`, { method: 'DELETE' });
      await invalidateAll();
      toast.success('Kontrak dihapus.');
    } catch (err) { toast.error('Gagal menghapus kontrak. ' + errorMessage(err)); }
  }
  async function deleteMember(id: string, name: string) {
    if (!confirm(`Keluarkan ${name} dari proyek ini?`)) return;
    try {
      await apiRequest(`/api/projects/${project.id}/members/${id}`, { method: 'DELETE' });
      await invalidateAll();
      toast.success('Anggota dikeluarkan.');
    } catch (err) { toast.error('Gagal mengeluarkan anggota. ' + errorMessage(err)); }
  }
</script>

<svelte:head><title>Master Kontrak &amp; Lead-Time — {project.name} | F2M</title></svelte:head>

<div class="space-y-5">
  <!-- A. Identitas Proyek -->
  <Card title="Identitas Proyek" subtitle={canManage ? 'Master proyek mengatur identitas dan rentang periode cash flow.' : 'Hanya ADMIN yang dapat mengubah master proyek.'}>
    {#snippet actions()}<span class="rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset {canManage ? 'bg-indigo-50 text-indigo-700 ring-indigo-200' : 'bg-slate-100 text-slate-700 ring-slate-200'}">{canManage ? 'Dapat diedit' : 'Read-only'}</span>{/snippet}
    <div class="space-y-3">
      {#if identEdit}
        <form onsubmit={saveIdent} class="space-y-3">
          {#if identError}<Alert tone="danger" title="Gagal menyimpan">{identError}</Alert>{/if}
          <div class="grid gap-3 sm:grid-cols-2">
            <Field label="Nama Proyek" required htmlFor="mi-name"><Input id="mi-name" required disabled={!canManage} bind:value={identForm.name} /></Field>
            <Field label="Status" htmlFor="mi-status">
              <Select id="mi-status" disabled={!canManage} bind:value={identForm.status}>
                {#each Object.entries(PROJECT_STATUS_LABELS) as [v, l] (v)}<option value={v}>{l}</option>{/each}
              </Select>
            </Field>
            <Field label="Lokasi" htmlFor="mi-loc"><Input id="mi-loc" disabled={!canManage} bind:value={identForm.location} /></Field>
            <Field label="Nama Owner" htmlFor="mi-owner"><Input id="mi-owner" disabled={!canManage} bind:value={identForm.ownerName} /></Field>
            <Field label="Tanggal Mulai" htmlFor="mi-start"><Input id="mi-start" type="date" disabled={!canManage} bind:value={identForm.startDate} /></Field>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <PeriodFields monthLabel="Periode Awal (bulan)" yearLabel="Periode Awal (tahun)" monthId="mi-sm" yearId="mi-sy" disabled={!canManage} bind:month={identForm.cashFlowStartMonth} bind:year={identForm.cashFlowStartYear} />
            <PeriodFields monthLabel="Periode Akhir (bulan)" yearLabel="Periode Akhir (tahun)" monthId="mi-em" yearId="mi-ey" disabled={!canManage} bind:month={identForm.cashFlowEndMonth} bind:year={identForm.cashFlowEndYear} />
          </div>
          <div class="flex justify-end gap-2">
            <Button type="button" variant="outline" disabled={identSaving} onclick={() => { identForm = { name: project.name ?? '', status: project.status ?? 'PERENCANAAN', location: project.location ?? '', ownerName: project.ownerName ?? '', startDate: project.startDate ?? '', cashFlowStartYear: cashFlowStart?.year ?? '', cashFlowStartMonth: cashFlowStart?.month ?? '', cashFlowEndYear: cashFlowEnd?.year ?? '', cashFlowEndMonth: cashFlowEnd?.month ?? '' }; identEdit = false; }}>Reset</Button>
            <Button type="submit" disabled={!canManage} loading={identSaving}>Simpan Perubahan</Button>
          </div>
        </form>
      {:else}
        <div class="grid gap-3 sm:grid-cols-2 text-sm">
          <div><p class="text-slate-500">Nama Proyek</p><p class="font-medium text-slate-900">{identForm.name}</p></div>
          <div><p class="text-slate-500">Status</p><StatusBadge kind="project" value={identForm.status} /></div>
          <div><p class="text-slate-500">Lokasi</p><p class="text-slate-900">{identForm.location || '—'}</p></div>
          <div><p class="text-slate-500">Nama Owner</p><p class="text-slate-900">{identForm.ownerName || '—'}</p></div>
          <div><p class="text-slate-500">Tanggal Mulai</p><p class="text-slate-900">{formatDate(identForm.startDate)}</p></div>
          <div><p class="text-slate-500">Periode Awal</p><p class="text-slate-900">{cashFlowStart ? `${cashFlowStart.month}/${cashFlowStart.year}` : '—'}</p></div>
          <div><p class="text-slate-500">Periode Akhir</p><p class="text-slate-900">{cashFlowEnd ? `${cashFlowEnd.month}/${cashFlowEnd.year}` : '—'}</p></div>
        </div>
        {#if canManage}<div class="flex justify-end"><Button variant="outline" size="sm" onclick={() => (identEdit = true)}>Edit</Button></div>{/if}
      {/if}
    </div>
  </Card>

  <!-- B. Ringkasan Kontrak -->
  <Card title="Ringkasan Kontrak" subtitle="Cash In dihitung dari selisih progres kumulatif, dipotong DP & retensi proporsional.">
    <div class="grid gap-3 sm:grid-cols-2 mb-4">
      <div class="rounded-lg bg-slate-50 px-3 py-2"><p class="text-xs text-slate-500">Nilai Kontrak</p><p class="num text-sm font-semibold text-slate-900">{formatCurrency(project.contractValue)}</p></div>
      <div class="rounded-lg bg-slate-50 px-3 py-2"><p class="text-xs text-slate-500">Periode Cash Flow</p><p class="text-sm font-semibold text-slate-900">{cashFlowStart && cashFlowEnd ? `${cashFlowStart.month}/${cashFlowStart.year} – ${cashFlowEnd.month}/${cashFlowEnd.year}` : '—'}</p></div>
    </div>

    {#if contracts.length === 0}
      <div class="space-y-3">
        <EmptyState title="Belum ada kontrak" description="Tambahkan kontrak utama terlebih dahulu." />
        {#if canManage}<Button size="sm" onclick={() => { contractId = null; contractOpen = true; }}>＋ Tambah Kontrak / Addendum</Button>{/if}
      </div>
    {:else}
      <div class="space-y-3 divide-y divide-slate-100">
        {#each contracts as c (c.id)}
          <div class="flex flex-wrap items-start justify-between gap-3 py-2">
            <div class="min-w-0 flex-1">
              <p class="truncate font-medium text-slate-900">{c.name}</p>
              <p class="flex flex-wrap items-center gap-2 text-xs">
                <StatusBadge kind="po" value={c.type ?? 'UTAMA'} />
                <span class="text-slate-500">DP {c.dpPercentage ?? '20'}% · Retensi {c.retentionPercentage ?? '5'}%</span>
                <span class="text-slate-500">DP dibayar: {c.dpPaymentYear && c.dpPaymentMonth ? `${c.dpPaymentMonth}/${c.dpPaymentYear}` : '—'}</span>
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-2 text-sm text-slate-600">
              <span>Progres: {c.progressPlanCount ?? 0} bulan</span>
              <span>Penagihan: {c.billingMethod ?? 'PROGRES_BULANAN'}</span>
              <span>TOP: {c.billingTopDays ?? 0} hari</span>
              <span>Retensi: {c.retentionPeriodMonths ?? 0} bulan</span>
            </div>
            {#if canManage}
              <div class="flex gap-1.5">
                <Button variant="outline" size="sm" onclick={() => { contractId = c.id; contractOpen = true; }}>Ubah</Button>
                <Button variant="ghost" size="sm" class="text-rose-600 hover:bg-rose-50" onclick={() => deleteContract(c.id, c.name)}>Hapus</Button>
              </div>
            {/if}
          </div>
        {/each}
        {#if canManage}<Button size="sm" onclick={() => { contractId = null; contractOpen = true; }}>＋ Tambah Kontrak / Addendum</Button>{/if}
      </div>
    {/if}
  </Card>

  <!-- C. Anggota Proyek -->
  <Card title="Anggota Proyek" subtitle="Role efektif anggota menentukan kolom yang boleh diubah pada proyek ini.">
    {#snippet actions()}{#if canManage}<Button size="sm" onclick={() => { memberOpen = true; }}>＋ Tambah Anggota</Button>{/if}{/snippet}
    {#if members.length === 0 && !canManage}
      <EmptyState title="Belum ada anggota khusus" description="ADMIN dan DIREKSI tetap dapat mengakses proyek." />
    {:else}
      <div class="matrix-scroll">
        <table class="w-full min-w-[720px] text-left text-sm">
          <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700">
            <th scope="col" class="px-3 py-2">Nama</th><th scope="col" class="px-3 py-2">Username</th><th scope="col" class="px-3 py-2">Role Global</th><th scope="col" class="px-3 py-2">Role Proyek</th><th scope="col" class="px-3 py-2">Efektif</th><th scope="col" class="px-3 py-2 text-right">Aksi</th>
          </tr></thead>
          <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
            {#each members as m (m.id)}
              <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <td class="font-medium text-slate-900">{m.name}</td>
                <td class="font-mono text-slate-600">{m.username}</td>
                <td><StatusBadge kind="role" value={m.role} /></td>
                <td>{#if m.projectRole}<StatusBadge kind="role" value={m.projectRole} />{:else}<span class="text-slate-400">—</span>{/if}</td>
                <td><StatusBadge kind="role" value={m.projectRole ?? m.role} /></td>
                {#if canManage}<td class="text-right"><Button variant="ghost" size="sm" class="text-rose-600 hover:bg-rose-50" onclick={() => deleteMember(m.id, m.name)}>Keluarkan</Button></td>{:else}<td class="text-right"></td>{/if}
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</div>

<ContractDialog bind:open={contractOpen} projectId={project.id} contractId={contractId} contract={contracts.find((c: any) => c.id === contractId) ?? null} onClose={() => { contractOpen = false; contractId = null; }} onSuccess={async () => { contractOpen = false; contractId = null; await invalidateAll(); }} />

<MemberDialog bind:open={memberOpen} projectId={project.id} onClose={() => (memberOpen = false)} onSuccess={async () => { memberOpen = false; await invalidateAll(); }} />

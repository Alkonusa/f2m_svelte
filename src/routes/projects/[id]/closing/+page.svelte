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
  import PeriodFields from '$lib/components/ui/PeriodFields.svelte'
  import { formatCurrency, formatDate, formatDateTime, periodLabel } from '$lib/format';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { invalidateAll } from '$app/navigation';
  import { toast } from '$lib/components/ui/toast.svelte';
  import { ROLE_LABELS } from '$lib/roles';

  let { data } = $props();
  const project = $derived(data.project as Record<string, any>);
  const snapshots = $derived((data.snapshots ?? []) as Array<Record<string, any>>);
  const effectiveRole = $derived(((data as any).effectiveRole ?? (project as any).projectRole ?? (data as any).userRole) as string);
  const canSnapshot = $derived(['ADMIN', 'KEUANGAN'].includes(effectiveRole));
  const canReopen = $derived(['ADMIN', 'DIREKSI'].includes(effectiveRole));
  const closedPeriods = $derived(snapshots.map((s) => ({ year: s.periodYear, month: s.periodMonth })));
  const activity = $derived((Array.isArray(data.activity) ? data.activity : []) as Array<Record<string, any>>);
  const yearOptions = Array.from({ length: 11 }, (_, i) => new Date().getFullYear() - 5 + i);

  // state
  let formOpen = $state(false);
  let formSaving = $state(false);
  let formError = $state('');
  let form = $state({ snapshotName: '', periodMonth: '' as number | '', periodYear: '' as number | '' });
  let reopenOpen = $state(false);
  let reopenSaving = $state(false);
  let reopenError = $state('');
  let reopenForm = $state({ periodMonth: '' as number | '', periodYear: '' as number | '', reason: '' });
  let viewOpen = $state(false);
  let viewLoading = $state(false);
  let viewSnapshot = $state<any>(null);

  async function createSnapshot() {
    if (formSaving) return;
    formSaving = true; formError = '';
    try {
      await apiRequest(`/api/projects/${project.id}/cashflow`, { method: 'POST', body: JSON.stringify({ action: 'create-snapshot', payload: { snapshotName: form.snapshotName.trim(), periodYear: Number(form.periodYear), periodMonth: Number(form.periodMonth) } }) });
      toast.success('Snapshot periode berhasil dibuat.');
      formOpen = false; form = { snapshotName: '', periodMonth: '', periodYear: '' };
      await invalidateAll();
    } catch (err) { formError = 'Gagal membuat snapshot. ' + errorMessage(err); toast.error(formError); }
    finally { formSaving = false; }
  }

  async function reopenPeriod() {
    if (reopenSaving) return;
    reopenSaving = true; reopenError = '';
    try {
      await apiRequest(`/api/projects/${project.id}/cashflow`, { method: 'POST', body: JSON.stringify({ action: 'reopen-period', payload: { periodYear: Number(reopenForm.periodYear), periodMonth: Number(reopenForm.periodMonth), reason: reopenForm.reason.trim() } }) });
      toast.success('Periode dibuka kembali.');
      reopenOpen = false; reopenForm = { periodMonth: '', periodYear: '', reason: '' };
      await invalidateAll();
    } catch (err) { reopenError = 'Gagal membuka kembali periode. ' + errorMessage(err); toast.error(reopenError); }
    finally { reopenSaving = false; }
  }

  async function loadSnapshot(id: string) {
    viewLoading = true; viewOpen = true;
    try {
      const res = await apiRequest<{ snapshot: Record<string, any> }>(`/api/projects/${project.id}/cashflow/snapshots/${id}`);
      viewSnapshot = res.snapshot;
    } catch (err) { toast.error('Gagal memuat snapshot. ' + errorMessage(err)); }
    finally { viewLoading = false; }
  }
</script>

<svelte:head><title>Tutup Periode &amp; Audit — {project.name} | F2M</title></svelte:head>

<div class="space-y-5">
  <div class="xl:grid xl:grid-cols-[1fr_1.2fr] gap-5">
    <!-- A. Tutup Periode -->
    <Card title="Tutup Periode" subtitle={canSnapshot ? "Membekukan matriks cash flow, pengadaan, dan status rekonsiliasi ke arsip periode." : "Hanya ADMIN/KEUANGAN yang dapat membuat snapshot periode."}>
      {#if closedPeriods.length > 0}
        <Alert tone="info" title="Periode terkunci (Snapshot)">
          <ul class="mt-1 ml-4 list-disc space-y-0.5 text-sm">{#each closedPeriods as p (p.year + '-' + p.month)}<li>{periodLabel(p.year, p.month, 'long')} — nominal & status lunas terkunci.</li>{/each}</ul>
        </Alert>
      {/if}
      {#if canSnapshot}
        <div class="space-y-3">
          <Field label="Nama Snapshot" required htmlFor="ss-name" hint="Contoh: Tutup Buku Desember 2026."><Input id="ss-name" required bind:value={form.snapshotName} placeholder="Tutup Buku Desember 2026" /></Field>
          <PeriodFields monthLabel="Bulan Periode" yearLabel="Tahun Periode" monthId="ss-pm" yearId="ss-py" bind:month={form.periodMonth} bind:year={form.periodYear} years={yearOptions} />
          <Alert tone="info" title="Catatan">Snapshot bersifat beku (immutable) dan menyimpan hasil validasi CQ = 0 pada saat pembuatan.</Alert>
          <div class="flex justify-end"><Button loading={formSaving} onclick={createSnapshot}>Bekukan Periode</Button></div>
        </div>
      {:else}
        <EmptyState title="Akses baca" description="Hanya ADMIN/KEUANGAN yang dapat membuat snapshot periode." />
      {/if}
      {#if canReopen}
        <div class="mt-4 flex justify-between items-center">
          <p class="text-sm text-slate-600">Periode tertutup: {closedPeriods.length}</p>
          <Button variant="outline" size="sm" onclick={() => { reopenOpen = true; }}>Buka Kembali Periode</Button>
        </div>
      {/if}
    </Card>

    <!-- B. Arsip Snapshot Periode -->
    <Card title="Arsip Snapshot Periode" subtitle="Klik Lihat untuk membuka payload beku lengkap dengan status validasi.">
      {#if snapshots.length === 0}
        <EmptyState title="Belum ada snapshot" description="Snapshot dibuat saat tutup periode untuk mengunci laporan bulan berjalan." />
      {:else}
        <div class="matrix-scroll">
          <table class="w-full min-w-[620px] text-left text-sm">
            <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">Nama Snapshot</th><th scope="col" class="px-3 py-2">Periode</th><th scope="col" class="px-3 py-2">Dibuat</th><th scope="col" class="px-3 py-2">Validasi</th><th scope="col" class="px-3 py-2 text-right">Aksi</th></tr></thead>
            <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
              {#each snapshots as s (s.id)}
                <tr class="odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                  <td class="font-medium text-slate-900">{s.snapshotName}</td>
                  <td>{periodLabel(s.periodYear, s.periodMonth, 'long')}</td>
                  <td>{formatDateTime(s.createdAt)}</td>
                  <td class="flex flex-wrap gap-1.5">
                    {#if s.validation?.isBalancedCq}<Badge tone="success" dot>CQ = 0</Badge>{:else}<Badge tone="danger" dot>CQ ≠ 0</Badge>{/if}
                    {#if s.validation?.hasDeficit}<Badge tone="warning">Defisit</Badge>{/if}
                    {#if s.validation?.unbalancedCount > 0}<Badge tone="violet">{s.validation.unbalancedCount} item tidak seimbang</Badge>{/if}
                    {#if s.validation?.progressComplete === false}<Badge tone="warning">Progres belum lengkap</Badge>{/if}
                  </td>
                  <td class="text-right"><Button variant="outline" size="sm" loading={viewLoading && viewSnapshot?.id === s.id} onclick={() => loadSnapshot(s.id)}>Lihat</Button></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </Card>
  </div>

  <!-- C. Riwayat Aktivitas (Audit Trail) - hanya ADMIN -->
  {#if effectiveRole === 'ADMIN'}
    <Card title="Riwayat Aktivitas (Audit Trail)" subtitle={`${activity.length} perubahan terakhir pada proyek ini beserta nilai sebelum & sesudah.`}>
      {#if activity.length === 0}
        <EmptyState title="Belum ada aktivitas" description="Setiap mutasi data akan tercatat di sini." />
      {:else}
        <div class="matrix-scroll">
          <table class="w-full min-w-[720px] text-left text-sm">
            <thead><tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700"><th scope="col" class="px-3 py-2">Waktu</th><th scope="col" class="px-3 py-2">Aksi</th><th scope="col" class="px-3 py-2">Entitas</th><th scope="col" class="px-3 py-2">Pengguna</th><th scope="col" class="px-3 py-2">Perubahan</th></tr></thead>
            <tbody class="[&_td]:px-3 [&_td]:py-2 divide-y divide-slate-50">
              {#each activity as a (a.id)}
                <tr class="odd:bg-white even:bg-slate-50/60">
                  <td>{formatDateTime(a.createdAt)}</td>
                  <td><Badge tone={a.action === 'CREATE' ? 'success' : a.action === 'UPDATE' ? 'info' : 'danger'}>{a.action === 'CREATE' ? 'Tambah' : a.action === 'UPDATE' ? 'Ubah' : 'Hapus'}</Badge></td>
                  <td>{a.entityName} <span class="font-mono text-xs text-slate-500">{a.entityId.slice(0,8)}</span></td>
                  <td>{a.userName} <Badge tone="slate">{a.userRole}</Badge></td>
                  <td class="max-w-[320px] truncate">{a.oldValue ? `${JSON.stringify(a.oldValue).slice(0,60)} → ${JSON.stringify(a.newValue).slice(0,60)}` : '—'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </Card>
  {/if}
</div>

<!-- Modal Bekukan Periode -->
{#if canSnapshot}
  <Modal bind:open={formOpen} title="Bekukan Periode" description="Membuat snapshot periode (immutable)." size="md" busy={formSaving}>
    <form id="form-snapshot" onsubmit={createSnapshot} class="space-y-3">
      {#if formError}<Alert tone="danger" title="Gagal membuat snapshot">{formError}</Alert>{/if}
      <Field label="Nama Snapshot" required htmlFor="ss-name" hint="Contoh: Tutup Buku Desember 2026."><Input id="ss-name" required bind:value={form.snapshotName} placeholder="Tutup Buku Desember 2026" /></Field>
      <PeriodFields monthLabel="Bulan Periode" yearLabel="Tahun Periode" monthId="ss-pm" yearId="ss-py" bind:month={form.periodMonth} bind:year={form.periodYear} years={yearOptions} />
      <Alert tone="info" title="Catatan">Snapshot bersifat beku (immutable) dan menyimpan hasil validasi CQ = 0 pada saat pembuatan.</Alert>
    </form>
    {#snippet footer()}
      <Button variant="outline" disabled={formSaving} onclick={() => (formOpen = false)}>Batal</Button>
      <Button type="submit" form="form-snapshot" loading={formSaving}>Bekukan Periode</Button>
    {/snippet}
  </Modal>
{/if}

<!-- Modal Buka Kembali Periode -->
{#if canReopen}
  <Modal bind:open={reopenOpen} title="Buka Kembali Periode Tertutup" description="Tindakan darurat khusus ADMIN/DIREKSI; payload snapshot lama tetap beku; periode kembali aktif untuk transaksi." size="md" busy={reopenSaving}>
    <form id="form-reopen" onsubmit={reopenPeriod} class="space-y-3">
      {#if closedPeriods.length === 0}<Alert tone="info">Tidak ada periode yang sedang ditutup (Snapshot aktif) pada proyek ini.</Alert>{/if}
      {#if reopenError}<Alert tone="danger" title="Gagal membuka kembali periode">{reopenError}</Alert>{/if}
      <Field label="Periode Tertutup" required htmlFor="rp-period"><Select id="rp-period" required bind:value={() => String(reopenForm.periodMonth) + '-' + String(reopenForm.periodYear), (v) => { const parts = v.split('-'); reopenForm.periodMonth = parts[0] === '' ? '' : Number(parts[0]); reopenForm.periodYear = parts[1] === '' ? '' : Number(parts[1]); }}>
        {#each closedPeriods as p (p.year + '-' + p.month)}<option value={String(p.month) + '-' + String(p.year)}>{periodLabel(p.year, p.month, 'long')}</option>{/each}
      </Select></Field>
      <Field label="Alasan Pembukaan Kembali" required htmlFor="rp-reason" hint="Alasan dicatat ke Activity Log."><textarea id="rp-reason" class="h-24 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200" required bind:value={reopenForm.reason} placeholder="Contoh: Koreksi data jadwal pembayaran PO yang salah input." maxlength={500}></textarea></Field>
      <Alert tone="warning" title="Dampak pembukaan kembali">Periode akan kembali aktif untuk transaksi. Payload snapshot lama tetap beku sebagai arsip. Snapshot baru harus dibuat kembali setelah koreksi.</Alert>
    </form>
    {#snippet footer()}
      <Button variant="outline" disabled={reopenSaving} onclick={() => (reopenOpen = false)}>Batal</Button>
      <Button type="submit" form="form-reopen" variant="danger" loading={reopenSaving} disabled={closedPeriods.length === 0}>Buka Kembali Periode</Button>
    {/snippet}
  </Modal>
{/if}

<!-- Modal Snapshot Viewer -->
{#if viewOpen}
  <Modal bind:open={viewOpen} title={`Snapshot: ${viewSnapshot?.snapshotName ?? ''}`} description={`Periode ${viewSnapshot ? periodLabel(viewSnapshot.periodYear, viewSnapshot.periodMonth, 'long') : ''} • dibuat ${viewSnapshot ? formatDateTime(viewSnapshot.createdAt) : ''}`} size="xl" busy={viewLoading}>
    {#if viewLoading}
      <p class="py-6 text-center text-sm text-slate-500" role="status">Memuat payload snapshot…</p>
    {:else if viewSnapshot}
      <div class="space-y-4">
        <div class="grid gap-3 sm:grid-cols-3">
          <div class="rounded-lg bg-emerald-50 px-3 py-2"><p class="text-xs text-emerald-700">Total Cash In</p><p class="num text-sm font-semibold text-emerald-800">{formatCurrency(viewSnapshot.payload?.totals?.totalCashIn ?? '0')}</p></div>
          <div class="rounded-lg bg-rose-50 px-3 py-2"><p class="text-xs text-rose-700">Total Cash Out</p><p class="num text-sm font-semibold text-rose-800">{formatCurrency(viewSnapshot.payload?.totals?.totalCashOut ?? '0')}</p></div>
          <div class="rounded-lg bg-emerald-50 px-3 py-2"><p class="text-xs text-emerald-700">Cash In Realisasi</p><p class="num text-sm font-semibold text-emerald-800">{formatCurrency(viewSnapshot.payload?.totals?.totalCashInRealized ?? '0')}</p></div>
        </div>
        <div class="grid gap-4 xl:grid-cols-2">
          <div class="rounded-lg border border-slate-200 p-4"><h3 class="text-sm font-semibold text-slate-900">Grafik Cash Flow Snapshot</h3><p class="text-xs text-slate-500">Data beku tidak berubah walau live berubah.</p></div>
          <div class="rounded-lg border border-slate-200 p-4"><h3 class="text-sm font-semibold text-slate-900">Grafik Progres Snapshot</h3><p class="text-xs text-slate-500">Data beku tidak berubah walau live berubah.</p></div>
        </div>
        <div class="flex flex-wrap gap-2">
          <Badge tone={viewSnapshot.validation?.isBalancedCq ? 'success' : 'danger'} dot>{viewSnapshot.validation?.isBalancedCq ? 'Rekonsiliasi CQ = 0' : 'Rekonsiliasi CQ ≠ 0'}</Badge>
          <Badge tone={viewSnapshot.validation?.progressComplete ? 'success' : 'warning'}>{viewSnapshot.validation?.progressComplete ? 'Progres lengkap' : 'Progres belum lengkap'}</Badge>
          <Badge tone={viewSnapshot.validation?.hasDeficit ? 'danger' : 'success'}>{viewSnapshot.validation?.hasDeficit ? 'Ada defisit' : 'Tidak ada defisit'}</Badge>
          <Badge tone="violet">{viewSnapshot.validation?.unbalancedCount ?? 0} item tidak seimbang</Badge>
        </div>
        {#if viewSnapshot.validation?.warnings?.length}
          <Alert tone="warning" title="Peringatan saat snapshot"><ul class="mt-1 ml-4 list-disc space-y-0.5 text-sm">{#each viewSnapshot.validation.warnings as w (w)}<li>{w}</li>{/each}</ul></Alert>
        {/if}
        <details class="rounded-lg border border-slate-200 bg-slate-50 p-3"><summary class="text-sm font-medium text-slate-900 cursor-pointer">Payload beku lengkap (JSON)</summary><pre class="mt-2 overflow-auto max-h-[360px] text-xs text-slate-700">{JSON.stringify(viewSnapshot.payload, null, 2)}</pre></details>
      </div>
    {/if}
    {#snippet footer()}<Button onclick={() => (viewOpen = false)}>Tutup</Button>{/snippet}
  </Modal>
{/if}

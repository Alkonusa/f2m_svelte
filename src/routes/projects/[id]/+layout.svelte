<script lang="ts">
  import { page } from '$app/state';
  import Button from '$lib/components/ui/Button.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import { roleLabel, ROLE_BADGE_CLASS, type Role } from '$lib/roles';
  import { formatCurrency, periodLabel } from '$lib/format';
  import type { AuthUser } from '$lib/server/auth/authenticate';
  import { Lightbulb as LightbulbIcon } from '@lucide/svelte';
  import { Download as DownloadIcon } from '@lucide/svelte';
  import { ArrowLeft as ArrowLeftIcon } from '@lucide/svelte';
  import { TriangleAlert as TriangleAlertIcon } from '@lucide/svelte';

  let { data, children } = $props();
  const project = $derived(data.project as Record<string, any>);
  const user = $derived(data.user as AuthUser);
  const userRole = $derived(data.userRole as string);
  const effectiveRole = $derived(project.projectRole ?? user.role);
  const canManageProject = $derived(effectiveRole === 'ADMIN');
  const canManageProcurement = $derived(['ADMIN', 'PURCHASING'].includes(effectiveRole));
  const canManageFinance = $derived(['ADMIN', 'KEUANGAN'].includes(effectiveRole));
  const canEditMos = $derived(['ADMIN', 'PIC_PROYEK', 'PM_PROYEK'].includes(effectiveRole));
  const canManageBilling = $derived(['ADMIN', 'KEUANGAN'].includes(effectiveRole));
  const isDireksi = $derived(user.role === 'DIREKSI');
  async function exportExcel() {
    try {
      const res = await fetch(`/api/projects/${project.id}/export`, { credentials: 'include' });
      if (!res.ok) throw new Error(await res.text().catch(() => 'Gagal mengekspor Excel.'));
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = `laporan-${project.code ?? project.id}.xlsx`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { alert('Gagal mengekspor Excel. ' + (e instanceof Error ? e.message : '')); }
  }

  const isClosed = (arr: string[]) => (Array.isArray(arr) && arr.length > 0);
  const closedPeriods = $derived((project.closedPeriods ?? []) as Array<{periodYear: number; periodMonth: number}>);
  const hasDeficit = $derived(project.hasDeficitAlert === true);
  const isBalanced = $derived(project.isBalancedCq === true);

  const tabConfig = [
    { id: 'master', label: 'Master Kontrak & Lead-Time', caption: 'Kontrak, lead-time, anggota', step: 1, allowed: () => true },
    { id: 'procurement', label: 'Schedule MOS & Pengadaan', caption: 'Divisi A–E, termin PO, milestone', step: 2, allowed: () => true },
    { id: 'cashflow', label: 'Matriks Cash Flow & Progres', caption: 'Cash in, cash out, likuiditas', step: 3, allowed: () => true },
    { id: 'closing', label: 'Tutup Periode & Audit', caption: 'Snapshot periode, riwayat', step: 4, allowed: () => true },
    { id: 'billing', label: 'Penagihan & Cash In', caption: 'Matriks tagihan, unbilled, outstanding', step: 5, allowed: () => canManageBilling || isDireksi },
  ] as const;

  const seg = $derived(page.url.pathname.split('/').filter(Boolean).pop() ?? 'master');
  const activeTab = $derived(['master','procurement','cashflow','closing','billing'].includes(seg) ? seg : 'master');
  const base = `/projects/${page.params.id}`;

  function tabHref(tabId: string) { return `${base}/${tabId}`; }
</script>

<svelte:head><title>Workspace {project.name} | F2M</title></svelte:head>

<div class="space-y-5">
  <!-- Header workspace -->
  <div class="space-y-3">
    <a href="/" class="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600"><ArrowLeftIcon class="size-4" /> Portfolio Eksekutif</a>

    <div class="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold text-slate-900">{project.name}<StatusBadge kind="project" value={project.status} /></h1>
        <p class="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <span class="font-mono">{project.code}</span>
          {#if project.location}<span>·</span><span>{project.location}</span>{/if}
          {#if project.ownerName}<span>·</span><span>Owner: {project.ownerName}</span>{/if}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" title="Ekspor Excel: Ringkasan & Kontrak, Schedule MOS & Pengadaan, Matriks Cash Flow" ariaLabel="Export Excel" onclick={exportExcel}><DownloadIcon class="size-4" /> Export Excel</Button>
        <span class="rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset {ROLE_BADGE_CLASS[effectiveRole as Role] ?? ''}" title="Peran efektif Anda pada proyek ini">Peran: {effectiveRole}</span>
        {#if isBalanced}<Badge tone="success" dot>CQ = 0</Badge>{:else if project.isBalancedCq === false}<Badge tone="danger" dot>CQ ≠ 0</Badge>{/if}
        {#if hasDeficit}<Badge tone="danger"><TriangleAlertIcon class="size-4" /> Defisit kas</Badge>{/if}
      </div>
    </div>

    <!-- ProjectDirectionSummary placeholder (dipindah ke halaman ringkasan) -->
  </div>

  <!-- Tab bar -->
  <div role="tablist" aria-label="Tab workspace proyek" class="flex gap-1 overflow-x-auto border-b border-slate-200">
    {#each tabConfig as t}
      {#if t.allowed()}
        <a role="tab" aria-selected={activeTab === t.id} href={tabHref(t.id)}
          class="flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-indigo-600
            {activeTab === t.id
              ? 'border-indigo-600 bg-white text-indigo-900'
              : 'border-transparent text-slate-600 hover:bg-slate-50 hover:text-slate-900'}">
          <span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold {activeTab === t.id ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'}">{t.step}</span>
          <span>{t.label}</span>
        </a>
      {/if}
    {/each}
  </div>

  <!-- Helper banner per tab -->
  <div class="space-y-0" aria-live="polite">
    {#if activeTab === 'master'}
      <section class="flex gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-4" aria-label="Langkah 1 — Lengkapi master proyek">
        <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold bg-indigo-600 text-white"><LightbulbIcon class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-semibold text-slate-900">Langkah 1 — Lengkapi master proyek</h2>
          <p class="mt-0.5 text-sm text-slate-600">Mulai dari identitas proyek, lead-time, kontrak, lalu tugaskan anggota. Semua tab lain mengikuti data di sini.</p>
          <ol class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">1</span>Periksa nama, status, periode, dan tanggal mulai.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">2</span>Sesuaikan lead-time (DP &amp; retensi) bila perlu.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">3</span>Tambahkan kontrak/addendum lalu atur anggota.</li>
          </ol>
        </div>
      </section>
    {:else if activeTab === 'procurement'}
      <section class="flex gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-4" aria-label="Langkah 2 — Susun Schedule MOS & pengadaan">
        <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold bg-indigo-600 text-white"><LightbulbIcon class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-semibold text-slate-900">Langkah 2 — Susun Schedule MOS &amp; pengadaan</h2>
          <p class="mt-0.5 text-sm text-slate-600">Satu item anggaran (PB) boleh dipecah menjadi beberapa PO. Nilai PB tetap dihitung satu kali agar tidak terjadi double-counting.</p>
          <ol class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">1</span>Buat item anggaran divisi A–E.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">2</span>Tambah PO &amp; atur termin.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">3</span>Isi target MOS agar 5 milestone &amp; jadwal bayar terbentuk.</li>
          </ol>
        </div>
      </section>
    {:else if activeTab === 'cashflow'}
      <section class="flex gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-4" aria-label="Langkah 3 — Isi progres & verifikasi pembayaran">
        <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold bg-indigo-600 text-white"><LightbulbIcon class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-semibold text-slate-900">Langkah 3 — Isi progres &amp; verifikasi pembayaran</h2>
          <p class="mt-0.5 text-sm text-slate-600">Cash In dihitung dari kenaikan progres kumulatif; Cash Out berasal dari termin PO berstatus Lunas. Simpan progres rencana (ADMIN/KEUANGAN) dan verifikasi bayar (KEUANGAN).</p>
          <ol class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">1</span>Isi rencana progres kumulatif per kontrak (0–100).</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">2</span>Verifikasi termin PO: bayar, serahkan giro, cairkan giro.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">3</span>Periksa peringatan defisit &amp; rekonsiliasi CQ = 0.</li>
          </ol>
        </div>
      </section>
    {:else if activeTab === 'closing'}
      <section class="flex gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-4" aria-label="Langkah 4 — Tutup periode & audit">
        <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold bg-indigo-600 text-white"><LightbulbIcon class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-semibold text-slate-900">Langkah 4 — Tutup periode &amp; audit</h2>
          <p class="mt-0.5 text-sm text-slate-600">Membekukan matriks cash flow, pengadaan, dan status rekonsiliasi ke arsip periode (ADMIN/KEUANGAN). Snapshot bersifat immutable.</p>
          <ol class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">1</span>Pilih periode dan beri nama snapshot.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">2</span>Bekukan periode; verifikasi CQ = 0.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">3</span>Lihat payload beku &amp; riwayat aktivitas.</li>
          </ol>
        </div>
      </section>
    {:else if activeTab === 'billing'}
      <section class="flex gap-3 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-4" aria-label="Langkah 5 — Penagihan & cash in">
        <span aria-hidden="true" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold bg-indigo-600 text-white"><LightbulbIcon class="size-4" /></span>
        <div class="min-w-0 flex-1">
          <h2 class="text-sm font-semibold text-slate-900">Langkah 5 — Penagihan &amp; Cash In</h2>
          <p class="mt-0.5 text-sm text-slate-600">Ajukan tagihan dari kontrak aktif. Catat pembayaran untuk mengubah status menjadi LUNAS. Pantau unbilled &amp; outstanding kumulatif.</p>
          <ol class="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">1</span>Ajukan tagihan kontrak (no. invoice, periode, jatuh tempo).</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">2</span>Catat pembayaran saat uang cair.</li>
            <li class="flex gap-2 text-sm text-slate-700"><span aria-hidden="true" class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-indigo-700 ring-1 ring-indigo-200">3</span>Periksa grafik perbandingan &amp; matriks kumulatif.</li>
          </ol>
        </div>
      </section>
    {/if}
  </div>

  {@render children()}
</div>

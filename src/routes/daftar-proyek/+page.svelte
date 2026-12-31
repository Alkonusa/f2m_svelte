<script lang="ts">
  import { goto } from '$app/navigation';
  import Card from '$lib/components/ui/Card.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import EmptyState from '$lib/components/ui/EmptyState.svelte';
  import StatusBadge from '$lib/components/ui/StatusBadges.svelte';
  import NewProjectDialog from '$lib/components/dialogs/NewProjectDialog.svelte';
  import { formatCurrency } from '$lib/format';
  import { invalidateAll } from '$app/navigation';

  let { data } = $props();
  const projects = $derived(data.projects as Array<Record<string, any>>);
  const isAdmin = $derived(data.userRole === 'ADMIN');
  let newOpen = $state(false);
  const neg = (v: string | undefined | null) => Number(v ?? 0) < 0;
</script>

<svelte:head><title>Daftar Proyek | F2M</title></svelte:head>

<div class="space-y-5">
  <div>
    <h1 class="text-2xl font-semibold tracking-tight text-slate-900">Daftar Proyek</h1>
    <p class="mt-1 text-sm text-slate-600">Proyek yang dapat Anda akses. Buka workspace untuk melihat rincian kontrak, pengadaan, cash flow, dan tutup periode.</p>
  </div>

  <Card title="Daftar Proyek" subtitle="Klik Buka Workspace untuk membuka detail proyek.">
    {#snippet actions()}
      <span class="flex items-center gap-2">
        <Badge tone="indigo" dot>{projects.length} proyek</Badge>
        {#if isAdmin}<Button size="sm" onclick={() => (newOpen = true)}>＋ Tambah Proyek Baru</Button>{/if}
      </span>
    {/snippet}
    {#if projects.length === 0}
      {#if isAdmin}
        <EmptyState title="Belum ada proyek" description="Mulai dengan membuat proyek baru. Lima divisi standar A–E akan dibuat otomatis.">
          {#snippet action()}<Button onclick={() => (newOpen = true)}>Tambah Proyek Baru</Button>{/snippet}
        </EmptyState>
      {:else}
        <EmptyState title="Belum ada proyek" description="Anda belum ditugaskan pada proyek mana pun. Hubungi administrator." />
      {/if}
    {:else}
      <div class="matrix-scroll">
        <table class="w-full min-w-[1320px] text-left text-sm">
          <caption class="sr-only">Daftar proyek yang dapat diakses</caption>
          <thead>
            <tr class="border-b border-slate-200 bg-slate-100 text-xs font-bold uppercase tracking-wide text-slate-700">
              <th scope="col" class="px-3 py-2">Proyek</th>
              <th scope="col" class="px-3 py-2 text-right">Nilai Kontrak</th>
              <th scope="col" class="px-3 py-2 text-right">Anggaran PB</th>
              <th scope="col" class="px-3 py-2 text-right">Komitmen PO</th>
              <th scope="col" class="px-3 py-2 text-right">Cash In</th>
              <th scope="col" class="px-3 py-2 text-right">Cash Out</th>
              <th scope="col" class="px-3 py-2 text-right">Saldo Proyeksi</th>
              <th scope="col" class="px-3 py-2">Kesehatan</th>
              <th scope="col" class="px-3 py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {#each projects as p (p.id)}
              {@const s = p.summary}
              <tr class="border-b border-slate-50 odd:bg-white even:bg-slate-50/60 hover:bg-indigo-50/40">
                <td class="px-3 py-3">
                  <a href={`/projects/${p.id}`} class="font-semibold text-slate-900 hover:text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600">{p.name}</a>
                  <span class="mt-0.5 flex flex-wrap items-center gap-2">
                    <span class="font-mono text-xs text-slate-500">{p.code}</span>
                    <StatusBadge kind="project" value={p.status} />
                    <span class="text-xs text-slate-500">{s?.budgetItemCount ?? p.budgetItemCount} item PB • {s?.poCount ?? 0} PO</span>
                  </span>
                </td>
                <td class="num px-3 py-3 text-right">{formatCurrency(s?.contractValue ?? p.contractValue)}</td>
                <td class="num px-3 py-3 text-right">{formatCurrency(s?.totalPbBudgetValue ?? '0')}</td>
                <td class="num px-3 py-3 text-right">{formatCurrency(s?.totalPoValue ?? '0')}</td>
                <td class="num px-3 py-3 text-right text-emerald-700">{formatCurrency(s?.totalCashIn ?? '0')}</td>
                <td class="num px-3 py-3 text-right text-rose-700">{formatCurrency(s?.totalCashOut ?? '0')}</td>
                <td class="num px-3 py-3 text-right">
                  <span class="font-bold {neg(s?.closingCashBalance) ? 'text-rose-700' : 'text-slate-900'}">{formatCurrency(s?.closingCashBalance ?? '0')}</span>
                  <span class="block text-xs text-slate-500">Realisasi {formatCurrency(s?.closingCashBalanceRealized ?? '0')}</span>
                </td>
                <td class="px-3 py-3">
                  <span class="flex flex-wrap gap-1.5">
                    {#if s?.isBalancedCq}<Badge tone="success" dot>CQ = 0</Badge>{:else if s}<Badge tone="danger" dot>CQ ≠ 0</Badge>{/if}
                    {#if s?.hasDeficitAlert}<Badge tone="warning">⚠ Defisit</Badge>{/if}
                  </span>
                </td>
                <td class="px-3 py-3 text-right">
                  <a href={`/projects/${p.id}`}><Button variant="outline" size="sm">Buka Workspace →</Button></a>
                </td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}
  </Card>
</div>

<NewProjectDialog bind:open={newOpen} onCreated={async (id) => { await invalidateAll(); goto(`/projects/${id}`); }} />

<script lang="ts">
  import Badge from './Badge.svelte';
  import { PROJECT_STATUS_LABELS, PROJECT_STATUS_CLASS, ROLE_BADGE_CLASS } from '$lib/roles';
  let { kind, value }: { kind: 'project' | 'role' | 'po' | 'term' | 'billing'; value: string } = $props();

  const PO_LABELS: Record<string, string> = { FORECAST: 'Forecast', RESMI: 'PO Resmi', LUNAS: 'Lunas', OVERDUE: 'Overdue', JATUH_TEMPO: 'Jatuh Tempo', SEBAGIAN: 'Dibayar Sebagian', BELUM_DIBAYAR: 'Belum Dibayar', BELUM_BAYAR: 'Belum Bayar', GIRO_BEREDAR: 'Giro Beredar' };
  const BILLING_LABELS: Record<string, string> = { DRAFT: 'Draft', DIAJUKAN: 'Diajukan', LUNAS: 'Lunas', OVERDUE: 'Overdue' };

  const config = $derived.by(() => {
    if (kind === 'project') return { label: PROJECT_STATUS_LABELS[value] ?? value, cls: PROJECT_STATUS_CLASS[value] ?? '', dot: ['AKTIF'].includes(value) };
    if (kind === 'role') return { label: value, cls: ROLE_BADGE_CLASS[value as keyof typeof ROLE_BADGE_CLASS] ?? '', dot: false };
    if (kind === 'po') {
      const tone = value === 'FORECAST' ? 'info' : value === 'LUNAS' ? 'success' : value === 'OVERDUE' ? 'danger' : value === 'GIRO_BEREDAR' ? 'violet' : value === 'JATUH_TEMPO' || value === 'SEBAGIAN' ? 'warning' : 'slate';
      return { label: PO_LABELS[value] ?? value, cls: '', tone, dot: true };
    }
    if (kind === 'term') {
      const tone = value === 'LUNAS' ? 'success' : value === 'OVERDUE' ? 'danger' : value === 'GIRO_BEREDAR' ? 'violet' : 'slate';
      return { label: PO_LABELS[value] ?? value, cls: '', tone, dot: value === 'LUNAS' || value === 'GIRO_BEREDAR' };
    }
    const tone = value === 'LUNAS' ? 'success' : value === 'OVERDUE' ? 'danger' : value === 'DIAJUKAN' ? 'warning' : 'slate';
    return { label: BILLING_LABELS[value] ?? value, cls: '', tone, dot: value === 'LUNAS' };
  });
</script>

{#if config.cls}
  <span class="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset {config.cls}">
    {#if config.dot}<span aria-hidden="true" class="h-1.5 w-1.5 rounded-full bg-current"></span>{/if}{config.label}
  </span>
{:else}
  <Badge tone={config.tone ?? 'slate'} dot={config.dot}>{config.label}</Badge>
{/if}

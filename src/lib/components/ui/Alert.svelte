<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Alert as ShadcnAlert, AlertTitle } from './shadcn/alert';

  let { tone = 'info', title, children }: { tone?: 'info' | 'success' | 'warning' | 'danger'; title?: string; children?: Snippet } = $props();
  const variants = { info: 'info', success: 'success', warning: 'warning', danger: 'destructive' } as const;
</script>
<ShadcnAlert variant={variants[tone]} class="grid-cols-1">
  {#if title}<AlertTitle>{title}</AlertTitle>{/if}
  <div class="text-sm leading-relaxed">{@render children?.()}</div>
</ShadcnAlert>

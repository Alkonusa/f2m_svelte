<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from './shadcn/card';

  let { title, subtitle, actions, children, class: cls = '' }: { title?: string; subtitle?: string; actions?: Snippet; children?: Snippet; class?: string } = $props();
</script>
<Card class={cls}>
  {#if title || subtitle || actions}
    <CardHeader class="border-b border-slate-100 pb-4">
      <div class="min-w-0">
        {#if title}<CardTitle>{title}</CardTitle>{/if}
        {#if subtitle}<CardDescription class="mt-1.5">{subtitle}</CardDescription>{/if}
      </div>
      {#if actions}<CardAction>{@render actions()}</CardAction>{/if}
    </CardHeader>
  {/if}
  <CardContent>
    {@render children?.()}
  </CardContent>
</Card>

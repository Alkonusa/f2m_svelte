<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Sonner } from './shadcn/sonner';

  let { children }: { children?: Snippet } = $props();
</script>

{@render children?.()}
<Sonner position="bottom-right" richColors closeButton />

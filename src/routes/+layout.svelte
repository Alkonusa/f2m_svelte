<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import ToastProvider from '$lib/components/ui/ToastProvider.svelte';
  import AppShell from '$lib/components/layout/AppShell.svelte';
  let { data, children } = $props();
  const isLogin = $derived(page.url.pathname === '/login');
</script>

<ToastProvider>
  {#if data.user && !isLogin}
    <AppShell user={data.user}>{@render children()}</AppShell>
  {:else}
    {@render children()}
  {/if}
</ToastProvider>

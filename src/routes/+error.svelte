<script lang="ts">
  import { page } from '$app/state';
  import Alert from '$lib/components/ui/Alert.svelte';
  import Button from '$lib/components/ui/Button.svelte';
</script>

<main class="mx-auto max-w-lg space-y-4 py-16">
  <Alert tone="danger" title="Terjadi kesalahan ({page.status})">{page.error?.message ?? 'Halaman tidak ditemukan.'}</Alert>
  <div class="flex gap-2"><a href="/"><Button variant="outline">Kembali ke Dashboard</Button></a><Button variant="primary" onclick={() => history.back()}>Kembali</Button></div>
</main>

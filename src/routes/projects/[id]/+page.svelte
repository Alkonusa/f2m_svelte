<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  onMount(() => { window.location.replace(`/projects/${page.params.id}/master`); });
</script>
<svelte:head><title>Workspace Proyek | F2M</title></svelte:head>
<p class="py-10 text-center text-sm text-slate-600" role="status">Membuka workspace proyek… <a class="text-indigo-600 underline" href={`/projects/${page.params.id}/master`}>Klik di sini bila tidak berpindah otomatis.</a></p>

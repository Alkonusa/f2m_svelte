<script lang="ts">
  import { enhance } from '$app/forms';
  import Alert from '$lib/components/ui/Alert.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Badge from '$lib/components/ui/Badge.svelte';
  import { DEMO_ACCOUNTS } from '$lib/demo-accounts';
  import { ROLE_LABELS, ROLE_DESCRIPTIONS, type Role } from '$lib/roles';
  let { data, form } = $props();
  let username = $state(form?.username ?? '');
  let password = $state('');
  let submitting = $state(false);
  let showPassword = $state(false);
  let showForgot = $state(false);
</script>

<svelte:head><title>Masuk | F2M Schedule MOS &amp; Cash Flow</title></svelte:head>

<main class="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
  <div aria-hidden="true" class="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-300/35 blur-3xl" style="animation: f2m-morph 24s ease-in-out infinite"></div>
  <div aria-hidden="true" class="absolute -bottom-40 -right-24 h-96 w-96 rounded-full bg-emerald-300/30 blur-3xl" style="animation: f2m-morph 28s ease-in-out infinite reverse"></div>
  <div aria-hidden="true" class="absolute left-1/2 top-1/3 h-80 w-80 -translate-x-1/2 rounded-full bg-sky-300/30 blur-3xl" style="animation: f2m-morph 22s ease-in-out infinite"></div>

  <div class="relative w-full max-w-sm">
    <div class="mb-5 flex flex-col items-center text-center">
      <span aria-hidden="true" class="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-sm font-bold text-white shadow-lg">F2M</span>
      <p class="mt-3 text-base font-semibold text-slate-900">Schedule MOS &amp; Cash Flow</p>
      <p class="text-xs text-slate-500">Project Cash Flow Management</p>
    </div>

    <section aria-label="Form masuk" class="rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-[0_24px_60px_-24px_rgb(15_23_42/0.35)] ring-1 ring-white/60 backdrop-blur-xl sm:p-8">
      <h1 class="text-xl font-semibold tracking-tight text-slate-900">Masuk</h1>
      <p class="mt-1 text-sm text-slate-600">Gunakan akun terdaftar untuk mengakses dashboard proyek Anda.</p>

      {#if form?.error}<div class="mt-4"><Alert tone="danger" title="Gagal masuk">{form.error}</Alert></div>{/if}
      {#if showForgot}
        <div class="mt-4"><Alert tone="info" title="Lupa Password?">Reset password hanya dapat dilakukan oleh Administrator. Minta password sementara kepada admin, lalu ganti melalui menu <strong>Ganti Password</strong> setelah berhasil masuk.</Alert></div>
      {/if}

      <form method="POST" action="?/login" use:enhance={() => { submitting = true; return async ({ update }) => { submitting = false; await update(); }; }} class="mt-6 space-y-4">
        <Input label="Username" name="username" autocomplete="username" required bind:value={username} placeholder="mis. admin" />
        <div>
          <Input label="Password" name="password" type={showPassword ? 'text' : 'password'} autocomplete="current-password" required bind:value={password} placeholder="••••••••" />
          <div class="mt-1 flex items-center justify-between">
            <button type="button" aria-pressed={showPassword} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'} onclick={() => (showPassword = !showPassword)}
              class="rounded text-xs font-medium text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600">{showPassword ? 'Sembunyikan' : 'Tampilkan'} password</button>
            <button type="button" onclick={() => (showForgot = !showForgot)} aria-expanded={showForgot}
              class="rounded text-xs font-medium text-indigo-700 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-600">Lupa Password?</button>
          </div>
        </div>
        <Button type="submit" size="lg" loading={submitting} class="w-full">Masuk ke Workspace</Button>
      </form>

      {#if data.showDemo}
        <div class="mt-6 border-t border-slate-100 pt-4">
          <div class="flex items-center gap-2">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-600">Masuk Cepat Akun Demo</p>
            <Badge tone="amber">mode development</Badge>
          </div>
          <div class="mt-3 grid gap-2">
            {#each DEMO_ACCOUNTS as acct (acct.role)}
              <form method="POST" action="?/demo">
                <input type="hidden" name="role" value={acct.role} />
                <button type="submit" class="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-left shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600">
                  <span>
                    <span class="block text-sm font-medium text-slate-900">{ROLE_LABELS[acct.role as Role]}</span>
                    <span class="block text-xs text-slate-500">{ROLE_DESCRIPTIONS[acct.role as Role]}</span>
                  </span>
                  <span aria-hidden="true" class="text-indigo-600">→</span>
                </button>
              </form>
            {/each}
          </div>
          <p class="mt-3 text-xs text-slate-500">Klik salah satu role untuk langsung masuk sebagai akun demo. Kredensial tidak pernah dikirim melalui URL.</p>
        </div>
      {/if}
    </section>
    <p class="mt-4 text-center text-xs text-slate-500">Sesi berlaku {data.sessionTtlHours} jam dan berakhir otomatis. Hubungi admin bila akses bermasalah.</p>
  </div>
</main>

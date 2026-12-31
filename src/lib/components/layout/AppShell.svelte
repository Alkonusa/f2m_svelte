<script lang="ts">
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { goto } from '$app/navigation';
  import { visibleNavigationFor, isNavItemActive } from '$lib/app-navigation';
  import { roleLabel, ROLE_BADGE_CLASS, type Role } from '$lib/roles';
  import { apiRequest, errorMessage, fieldErrorMessage } from '$lib/api';
  import { toast } from '$lib/components/ui/toast.svelte';
  import Button from '$lib/components/ui/Button.svelte';
  import Modal from '$lib/components/ui/Modal.svelte';
  import Field from '$lib/components/ui/Field.svelte';
  import Input from '$lib/components/ui/Input.svelte';
  import Alert from '$lib/components/ui/Alert.svelte';
  import { Sheet, SheetContent, SheetHeader, SheetTitle } from '$lib/components/ui/shadcn/sheet';
  import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '$lib/components/ui/shadcn/dropdown-menu';
  import { Popover, PopoverContent, PopoverTrigger } from '$lib/components/ui/shadcn/popover';
  import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '$lib/components/ui/shadcn/tooltip';
  import { formatCurrency, formatDate } from '$lib/format';
  import type { AuthUser } from '$lib/server/auth/authenticate';
  import { Menu as MenuIcon } from '@lucide/svelte';
  import { Bell as BellIcon } from '@lucide/svelte';
  import { ChevronDown as ChevronDownIcon } from '@lucide/svelte';
  import { ChevronsLeft as ChevronsLeftIcon } from '@lucide/svelte';
  import { ChevronsRight as ChevronsRightIcon } from '@lucide/svelte';
  import { KeyRound as KeyRoundIcon } from '@lucide/svelte';
  import { LogOut as LogOutIcon } from '@lucide/svelte';
  import { LayoutDashboard as LayoutDashboardIcon } from '@lucide/svelte';
  import { FolderKanban as FolderKanbanIcon } from '@lucide/svelte';
  import { Users as UsersIcon } from '@lucide/svelte';
  import { ScrollText as ScrollTextIcon } from '@lucide/svelte';
  import { ReceiptText as ReceiptTextIcon } from '@lucide/svelte';
  import { ShoppingCart as ShoppingCartIcon } from '@lucide/svelte';
  import { cn } from '$lib/cn';

  interface Notif { id: string; title: string; message: string; projectId: string; projectName: string; kind: string; poNumber: string | null; termLabel: string | null; invoiceNumber: string | null; daysOverdue: number; dueDate: string; amount: string; isRead: boolean; billingId: string | null; recipientName: string; }

  let { user, children }: { user: AuthUser; children?: Snippet } = $props();
  let mobileOpen = $state(false);
  let collapsed = $state(typeof localStorage !== 'undefined' && localStorage.getItem('f2m.sidebar.collapsed') === '1');
  let notifOpen = $state(false);
  let notifications = $state<Notif[]>([]);
  let unreadCount = $state(0);
  let notifLoading = $state(false);
  let notifError = $state('');
  let pwOpen = $state(false);
  let pwLoading = $state(false);
  let pwError = $state('');
  let pwSuccess = $state('');
  let currentPw = $state(''); let newPw = $state(''); let confirmPw = $state('');

  const NAV_ICONS: Record<string, typeof LayoutDashboardIcon> = {
    '/': LayoutDashboardIcon,
    '/daftar-proyek': FolderKanbanIcon,
    '/admin/users': UsersIcon,
    '/admin/activity-logs': ScrollTextIcon,
    '/finance/po': ShoppingCartIcon,
    '/finance/tagihan': ReceiptTextIcon,
  };

  const groups = $derived(visibleNavigationFor(user.role));
  const showBell = $derived(['ADMIN', 'KEUANGAN', 'PIC_PROYEK'].includes(user.role));
  const canMarkAll = $derived(['KEUANGAN', 'PIC_PROYEK'].includes(user.role));
  const initials = $derived(user.name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?');
  const year = new Date().getFullYear();

  function toggleCollapse() {
    collapsed = !collapsed;
    localStorage.setItem('f2m.sidebar.collapsed', collapsed ? '1' : '0');
  }

  async function loadNotifications() {
    notifLoading = true; notifError = '';
    try {
      const res = await apiRequest<{ notifications: Notif[]; unreadCount: number }>('/api/notifications');
      notifications = res.notifications ?? [];
      unreadCount = res.unreadCount ?? notifications.filter((n) => !n.isRead).length;
    } catch (e) { notifError = errorMessage(e); }
    finally { notifLoading = false; }
  }

  async function markRead(n: Notif) {
    if (!n.isRead && canMarkAll) {
      try {
        await apiRequest(`/api/notifications/${n.id}/read`, { method: 'PATCH' });
        notifications = notifications.map((x) => (x.id === n.id ? { ...x, isRead: true } : x));
        unreadCount = Math.max(0, unreadCount - 1);
      } catch { /* navigasi tetap dilakukan */ }
    }
    notifOpen = false;
    await goto(n.billingId ? `/projects/${n.projectId}?tab=billing` : `/projects/${n.projectId}`);
  }

  async function markAllRead() {
    try {
      await apiRequest('/api/notifications/read-all', { method: 'POST' });
      notifications = notifications.map((x) => ({ ...x, isRead: true }));
      unreadCount = 0;
    } catch (e) { toast.error(errorMessage(e)); }
  }

  async function logout() {
    try { await apiRequest('/api/auth/logout', { method: 'POST' }); }
    catch { toast.warning('Sesi lokal diakhiri. Anda dapat masuk kembali bila diperlukan.'); }
    await goto('/login');
  }

  function openPasswordDialog() {
    pwOpen = true; pwError = ''; pwSuccess = '';
  }

  async function savePassword(e: SubmitEvent) {
    e.preventDefault();
    if (pwLoading) return;
    pwError = ''; pwSuccess = '';
    if (newPw !== confirmPw) { pwError = 'Konfirmasi password baru tidak sama dengan password baru.'; return; }
    pwLoading = true;
    try {
      await apiRequest('/api/auth/password', { method: 'PATCH', body: JSON.stringify({ currentPassword: currentPw, newPassword: newPw }) });
      pwSuccess = 'Password berhasil diubah.';
      currentPw = ''; newPw = ''; confirmPw = '';
      toast.success('Password berhasil diubah.');
    } catch (err) {
      pwError = fieldErrorMessage(err, 'newPassword') ?? errorMessage(err);
      toast.error(pwError);
    } finally { pwLoading = false; }
  }

  $effect(() => {
    page.url.pathname;
    mobileOpen = false;
    if (user.role === 'KEUANGAN' && typeof sessionStorage !== 'undefined' && !sessionStorage.getItem('f2m.notifSynced')) {
      sessionStorage.setItem('f2m.notifSynced', '1');
      void apiRequest('/api/notifications/sync', { method: 'POST' }).catch(() => {});
    }
    if (showBell) void loadNotifications();
  });

  function onNotifOpenChange(next: boolean) {
    if (next) void loadNotifications();
  }
</script>

<a href="#konten-utama" class="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">Lewati ke konten utama</a>

<div class="flex min-h-screen flex-col bg-slate-50">
  <header class="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
    <div class="mx-auto flex h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" class="md:hidden" aria-label="Menu Navigasi" aria-haspopup="dialog" onclick={() => (mobileOpen = true)}>
        <MenuIcon class="size-5" />
      </Button>
      <a href="/" class="flex items-center gap-3 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600">
        <span aria-hidden="true" class="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-indigo-800 text-xs font-bold text-white shadow-sm">F2M</span>
        <span class="leading-tight">
          <span class="block text-sm font-semibold text-slate-900">Schedule MOS &amp; Cash Flow</span>
          <span class="hidden text-xs text-slate-500 sm:block">Project Cash Flow Management</span>
        </span>
      </a>
      <div class="ml-auto flex items-center gap-2 sm:gap-3">
        <span class="hidden text-right leading-tight lg:block">
          <span class="block text-sm font-medium text-slate-900">{user.name}</span>
          <span class="block text-xs text-slate-500">@{user.username}</span>
        </span>
        {#if showBell}
          <Popover bind:open={notifOpen} onOpenChange={onNotifOpenChange}>
            <PopoverTrigger
              aria-label={unreadCount > 0 ? `Notifikasi, ${unreadCount} belum dibaca` : 'Notifikasi'}
              class="relative rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-600 data-[state=open]:bg-slate-100"
            >
              <BellIcon class="size-5" aria-hidden="true" />
              {#if unreadCount > 0}<span aria-hidden="true" class="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">{unreadCount > 99 ? '99+' : unreadCount}</span>{/if}
            </PopoverTrigger>
            <PopoverContent align="end" class="w-[22rem] max-w-[calc(100vw-2rem)] overflow-hidden">
              <div class="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
                <div>
                  <p class="text-sm font-semibold text-slate-900">Notifikasi Jatuh Tempo</p>
                  <p class="text-xs text-slate-500">{user.role === 'ADMIN' ? 'Monitoring seluruh divisi keuangan' : 'Pengingat 2 mingguan'}</p>
                </div>
                {#if unreadCount > 0}<span class="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-semibold text-rose-700 ring-1 ring-rose-200">{unreadCount} baru</span>
                {:else}<span class="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">Aman</span>{/if}
              </div>
              {#if canMarkAll}
                <div class="border-b border-slate-100 px-4 py-2 text-right">
                  <Button variant="ghost" size="sm" disabled={unreadCount === 0} onclick={markAllRead}>Tandai Semua Dibaca</Button>
                </div>
              {/if}
              <div class="max-h-80 overflow-y-auto">
                {#if notifLoading}<p class="px-4 py-6 text-sm text-slate-500" role="status">Memuat notifikasi…</p>
                {:else if notifError}
                  <div class="px-4 py-4"><Alert tone="danger" title="Gagal memuat notifikasi">{notifError}</Alert>
                  <div class="mt-2 text-right"><Button variant="outline" size="sm" onclick={loadNotifications}>Coba Lagi</Button></div></div>
                {:else if notifications.length === 0}
                  <p class="px-4 py-6 text-center text-sm text-slate-600">Belum ada pengingat jatuh tempo.<br /><span class="text-xs">Tidak ada termin PO atau tagihan yang melewati tempo.</span></p>
                {:else}
                  {#each notifications as n (n.id)}
                    <button type="button" onclick={() => markRead(n)} class="block w-full border-b border-slate-50 px-4 py-3 text-left transition hover:bg-slate-50">
                      <span class="flex items-center gap-2">
                        <span aria-hidden="true" class="h-2 w-2 shrink-0 rounded-full {n.isRead ? 'bg-slate-300' : 'bg-rose-600'}"></span>
                        <span class="text-sm font-medium text-slate-900">{n.title}</span>
                      </span>
                      <span class="mt-0.5 block pl-4 text-xs text-slate-600">{n.projectName} · {n.invoiceNumber ?? n.poNumber ?? n.termLabel ?? ''}</span>
                      <span class="block pl-4 text-xs font-medium text-rose-700">Lewat {n.daysOverdue} hari · jatuh tempo {formatDate(n.dueDate)} · {formatCurrency(n.amount)}</span>
                      {#if user.role === 'ADMIN'}<span class="block pl-4 text-xs text-slate-500">Ditujukan ke: {n.recipientName} ({n.isRead ? 'sudah dibaca' : 'belum dibaca'})</span>{/if}
                    </button>
                  {/each}
                {/if}
              </div>
            </PopoverContent>
          </Popover>
        {/if}
        <span title={roleLabel(user.role)} class="hidden rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset sm:inline-flex {ROLE_BADGE_CLASS[user.role as Role]}">{user.role}</span>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Menu akun"
            class="flex items-center gap-1.5 rounded-full p-0.5 transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <span aria-hidden="true" class="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">{initials}</span>
            <ChevronDownIcon class="size-4 text-slate-500" aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" class="w-56">
            <DropdownMenuLabel class="py-2">
              <span class="block text-sm font-semibold text-slate-900">{user.name}</span>
              <span class="block text-xs font-normal text-slate-500">@{user.username} · {roleLabel(user.role)}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator class="-mx-1 my-1 h-px bg-slate-100" />
            <DropdownMenuItem onSelect={openPasswordDialog} class="cursor-pointer">
              <KeyRoundIcon aria-hidden="true" /> Ganti Password
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => void logout()} class="cursor-pointer text-rose-600 data-[highlighted]:bg-rose-50 data-[highlighted]:text-rose-700">
              <LogOutIcon aria-hidden="true" /> Keluar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>

  <div class="mx-auto flex w-full max-w-[1440px] flex-1">
    <!-- Sidebar desktop -->
    <aside aria-label="Navigasi aplikasi" class="sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 flex-col border-r border-slate-200 bg-white transition-all md:flex {collapsed ? 'w-16' : 'w-60'}">
      <nav id="sidebar-nav" class="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Menu utama">
        {#each groups as group (group.id)}
          <div>
            {#if !collapsed}<p class="px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{group.label}</p>{/if}
            <ul class="mt-2 space-y-1">
              {#each group.items as item (item.href)}
                {@const Icon = NAV_ICONS[item.href] ?? LayoutDashboardIcon}
                {@const active = isNavItemActive(item.href, page.url.pathname)}
                <li>
                  <a href={item.href} title={collapsed ? item.label : undefined} aria-current={active ? 'page' : undefined}
                    class={cn(
                      'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition focus-visible:outline-2 focus-visible:outline-indigo-600',
                      collapsed && 'justify-center px-0',
                      active ? 'bg-indigo-600 font-semibold text-white shadow-sm' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                    )}>
                    <Icon class="size-4 shrink-0" aria-hidden="true" />
                    {#if !collapsed}<span class="truncate">{item.label}</span>{/if}
                  </a>
                </li>
              {/each}
            </ul>
          </div>
        {/each}
      </nav>
      <div class="border-t border-slate-100 p-3">
        <TooltipProvider>
          <Tooltip disabled={!collapsed}>
            <TooltipTrigger
              onclick={toggleCollapse}
              aria-label={collapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
              aria-expanded={!collapsed}
              class="inline-flex h-8 w-full items-center justify-start gap-2 rounded-md px-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-indigo-200"
            >
              {#if collapsed}<ChevronsRightIcon class="size-4" aria-hidden="true" />{:else}<ChevronsLeftIcon class="size-4" aria-hidden="true" /> Ciutkan{/if}
            </TooltipTrigger>
            <TooltipContent side="right">Perluas sidebar</TooltipContent>
          </Tooltip>
        </TooltipProvider>
      </div>
    </aside>

    <!-- Drawer mobile (shadcn Sheet) -->
    <Sheet bind:open={mobileOpen}>
      <SheetContent side="left" class="w-72 max-w-[85%] gap-0 p-0 md:hidden" aria-label="Navigasi aplikasi">
        <SheetHeader class="border-b border-slate-100 px-4 py-4">
          <SheetTitle>Navigasi Aplikasi</SheetTitle>
        </SheetHeader>
        <nav class="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Menu utama mobile">
          {#each groups as group (group.id)}
            <div>
              <p class="px-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{group.label}</p>
              <ul class="mt-2 space-y-1">
                {#each group.items as item (item.href)}
                  {@const Icon = NAV_ICONS[item.href] ?? LayoutDashboardIcon}
                  {@const active = isNavItemActive(item.href, page.url.pathname)}
                  <li>
                    <a href={item.href} aria-current={active ? 'page' : undefined}
                      class={cn(
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition',
                        active ? 'bg-indigo-600 font-semibold text-white' : 'text-slate-600 hover:bg-slate-50'
                      )}>
                      <Icon class="size-4 shrink-0" aria-hidden="true" />
                      {item.label}
                    </a>
                  </li>
                {/each}
              </ul>
            </div>
          {/each}
        </nav>
        <div class="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">{user.name} · {roleLabel(user.role)}</div>
      </SheetContent>
    </Sheet>

    <main id="konten-utama" tabindex="-1" class="min-w-0 flex-1 px-4 py-5 focus:outline-none sm:px-6 lg:px-8">
      {@render children?.()}
    </main>
  </div>

  <footer class="border-t border-slate-200 bg-white">
    <div class="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs text-slate-500 sm:px-6 lg:px-8">
      <span>© {year} F2M — Project Cash Flow Management</span>
      <span>Seluruh nominal dihitung dengan presisi desimal (CQ = 0).</span>
    </div>
  </footer>
</div>

<Modal bind:open={pwOpen} title="Ganti Password" description="Verifikasi password saat ini, lalu tentukan password baru." size="md" busy={pwLoading}>
  <form id="form-ganti-password" onsubmit={savePassword} class="space-y-4">
    {#if pwError}<Alert tone="danger" title="Gagal mengganti password">{pwError}</Alert>{/if}
    {#if pwSuccess}<Alert tone="success">{pwSuccess}</Alert>{/if}
    <Field label="Password Saat Ini" required htmlFor="pw-current">
      <Input id="pw-current" type="password" autocomplete="current-password" required bind:value={currentPw} placeholder="••••••••" />
    </Field>
    <Field label="Password Baru" required htmlFor="pw-new" hint="Minimal 8 karakter dan berbeda dari password saat ini.">
      <Input id="pw-new" type="password" autocomplete="new-password" required bind:value={newPw} placeholder="••••••••" />
    </Field>
    <Field label="Konfirmasi Password Baru" required htmlFor="pw-confirm" error={newPw && confirmPw && newPw !== confirmPw ? 'Konfirmasi password tidak sama.' : undefined}>
      <Input id="pw-confirm" type="password" autocomplete="new-password" required bind:value={confirmPw} placeholder="••••••••" />
    </Field>
  </form>
  {#snippet footer()}
    <Button variant="outline" disabled={pwLoading} onclick={() => (pwOpen = false)}>Batal</Button>
    <Button type="submit" form="form-ganti-password" loading={pwLoading}>Simpan Password</Button>
  {/snippet}
</Modal>

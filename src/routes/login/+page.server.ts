import { fail, redirect } from '@sveltejs/kit';
import { dev } from '$app/env';
import { login } from '$lib/server/auth/authenticate';
import { resolveSessionTtlSeconds } from '$lib/server/auth/token';
import { loginSchema } from '$lib/server/validation';
import { resolveSafeNextPath } from '$lib/navigation';
import { findDemoAccountByRole, resolveDemoPassword } from '$lib/demo-accounts';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => ({
  next: resolveSafeNextPath(url.searchParams.get('next')),
  showDemo: dev,
  sessionTtlHours: Math.round(resolveSessionTtlSeconds() / 3600),
});

export const actions: Actions = {
  login: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const raw = { username: String(form.get('username') ?? ''), password: String(form.get('password') ?? '') };
    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) return fail(422, { username: raw.username, error: 'Username atau password salah.' });
    try {
      await login(parsed.data, cookies);
    } catch (err) {
      return fail(401, { username: raw.username, error: err instanceof Error ? err.message : 'Username atau password salah.' });
    }
    redirect(303, resolveSafeNextPath(url.searchParams.get('next')));
  },
  demo: async ({ request, cookies, url }) => {
    const password = resolveDemoPassword();
    if (password === null) return fail(403, { error: 'Masuk cepat hanya tersedia pada mode development.' });
    const form = await request.formData();
    const role = String(form.get('role') ?? '');
    const account = findDemoAccountByRole(role);
    if (!account) return fail(400, { error: 'Akun demo tidak dikenal.' });
    try {
      await login({ username: account.username, password }, cookies);
    } catch {
      return fail(401, { error: 'Gagal masuk dengan akun demo. Pastikan seed sudah dijalankan.' });
    }
    redirect(303, resolveSafeNextPath(url.searchParams.get('next')));
  },
};

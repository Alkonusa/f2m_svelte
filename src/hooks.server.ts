import type { Handle, HandleServerError } from '@sveltejs/kit/hooks';
import { redirect, json } from '@sveltejs/kit';
import { SESSION_COOKIE, verifySessionToken } from '$lib/server/auth/token';
import { db } from '$lib/server/db';

const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/auth/logout', '/api/cron/overdue-reminders']);
const PUBLIC_PREFIXES = ['/favicon', '/_app/', '/assets/'];

export const handle: Handle = async ({ event, resolve }) => {
  const { pathname } = event.url;
  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) return resolve(event);

  const token = event.cookies.get(SESSION_COOKIE);
  let user: App.Locals['user'] = null;
  if (token) {
    const payload = verifySessionToken(token);
    if (payload) {
      const row = await db.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, username: true, email: true, name: true, role: true, isActive: true, tokenVersion: true },
      });
      const tokenVersionValid = (payload.tv ?? 0) === (row?.tokenVersion ?? 0);
      if (row?.isActive && tokenVersionValid) user = { id: row.id, username: row.username, email: row.email, name: row.name, role: row.role };
    }
  }
  event.locals.user = user;
  const isPublic = PUBLIC_PATHS.has(pathname);
  const isApi = pathname.startsWith('/api/');
  if (!user && !isPublic) {
    if (isApi) return json({ error: { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau telah kedaluwarsa.' } }, { status: 401 });
    redirect(303, `/login?next=${encodeURIComponent(pathname + event.url.search)}`);
  }
  if (user && pathname === '/login') redirect(303, '/');
  const response = await resolve(event);
  if (isApi) response.headers.set('cache-control', 'no-store');
  return response;
};

export const handleError: HandleServerError = ({ error }) => {
  console.error('[svelte-server-error]', error);
  return { message: 'Terjadi kesalahan pada server.' };
};

import type { Cookies } from '@sveltejs/kit';
import { SESSION_COOKIE, resolveSessionTtlSeconds, signSessionToken } from './token';

export function setSessionCookie(cookies: Cookies, user: { id: string; role: string; tokenVersion?: number }): { token: string; expiresAt: Date } {
  const ttlSeconds = resolveSessionTtlSeconds();
  const { token, expiresAt } = signSessionToken(user, { ttlSeconds });
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: ttlSeconds,
  });
  return { token, expiresAt };
}

export function clearSessionCookie(cookies: Cookies): void {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}

import { createHmac, timingSafeEqual } from 'node:crypto';
import { AUTH_SECRET, AUTH_SESSION_TTL_HOURS } from '$app/env/private';

export const SESSION_COOKIE = 'f2m_session';

export interface SessionPayload { sub: string; role: string; iat: number; exp: number; tv?: number; }

function getSecret(): string {
  const secret = AUTH_SECRET ?? '';
  if (secret.length < 16) throw new Error('AUTH_SECRET wajib diisi minimal 16 karakter.');
  return secret;
}

export function resolveSessionTtlSeconds(): number {
  const raw = Number.parseInt(AUTH_SESSION_TTL_HOURS ?? '8', 10);
  const hours = Number.isFinite(raw) && raw >= 1 && raw <= 720 ? raw : 8;
  return hours * 3600;
}

function sign(data: string): string {
  return createHmac('sha256', getSecret()).update(data).digest('base64url');
}

export function signSessionToken(user: { id: string; role: string; tokenVersion?: number }, options?: { ttlSeconds?: number }): { token: string; expiresAt: Date } {
  const now = Math.floor(Date.now() / 1000);
  const ttl = options?.ttlSeconds ?? resolveSessionTtlSeconds();
  const payload: SessionPayload = { sub: user.id, role: user.role, iat: now, exp: now + ttl, tv: user.tokenVersion ?? 0 };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  return { token: `${body}.${sign(body)}`, expiresAt: new Date((now + ttl) * 1000) };
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = Buffer.from(sign(body));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

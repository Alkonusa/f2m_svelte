import type { Cookies } from '@sveltejs/kit';
import type { SystemRole } from '@prisma/client';
import { db } from '../db';
import { UnauthorizedError } from '../errors';
import { verifyPassword } from './password';
import { clearSessionCookie, setSessionCookie } from './session';

export const GENERIC_LOGIN_ERROR = 'Username atau password salah.';
const DUMMY_PASSWORD_HASH = '$2b$10$lyLNVoGF/IG.TfRDxvQ6kOsLjXD29J2waOotxVvxtG/jaOC5tQMzy';

export interface LoginInput { username: string; password: string; }
export interface AuthUser { id: string; username: string; email: string | null; name: string; role: SystemRole; }

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export async function login(input: LoginInput, cookies: Cookies): Promise<{ user: AuthUser; expiresAt: Date }> {
  const username = normalizeUsername(input.username);
  const user = await db.user.findUnique({
    where: { username },
    select: { id: true, username: true, email: true, name: true, role: true, isActive: true, passwordHash: true, tokenVersion: true },
  });
  if (!user) {
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw new UnauthorizedError(GENERIC_LOGIN_ERROR);
  }
  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) throw new UnauthorizedError(GENERIC_LOGIN_ERROR);
  if (!user.isActive) throw new UnauthorizedError('Akun Anda tidak aktif. Hubungi administrator.');
  const { expiresAt } = setSessionCookie(cookies, { id: user.id, role: user.role, tokenVersion: user.tokenVersion });
  return { user: { id: user.id, username: user.username, email: user.email, name: user.name, role: user.role }, expiresAt };
}

export function logout(cookies: Cookies): void {
  clearSessionCookie(cookies);
}

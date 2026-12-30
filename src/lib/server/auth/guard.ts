import { ForbiddenError, UnauthorizedError } from '../errors';
import type { AuthUser } from './authenticate';

export function requireUser(locals: App.Locals): AuthUser {
  if (!locals.user) throw new UnauthorizedError('Sesi tidak valid atau telah kedaluwarsa.');
  return locals.user;
}

export function requireRole(user: AuthUser, roles: readonly string[]): void {
  if (!roles.includes(user.role)) throw new ForbiddenError('Anda tidak memiliki akses untuk aksi ini.');
}

export function requireRoleUser(locals: App.Locals, role: string): AuthUser {
  const user = requireUser(locals);
  requireRole(user, [role]);
  return user;
}

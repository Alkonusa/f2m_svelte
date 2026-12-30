import { error } from '@sveltejs/kit';
import { requireUser, requireRole } from '$lib/server/auth/guard';
import { listAllUsers } from '$lib/server/services';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const user = requireUser(locals);
  requireRole(user, ['ADMIN']);
  const users = await listAllUsers(user.id);
  return { title: 'Kelola Pengguna', users: JSON.parse(JSON.stringify(users)) as unknown };
};

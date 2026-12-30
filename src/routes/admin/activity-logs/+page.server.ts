import { requireUser, requireRole } from '$lib/server/auth/guard';
import { listActivityLogs } from '$lib/server/services';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = requireUser(locals);
  requireRole(user, ['ADMIN']);
  const result = await listActivityLogs(user.id, {
    page: Number(url.searchParams.get('page') ?? 1),
    pageSize: Number(url.searchParams.get('pageSize') ?? 50),
  });
  return { title: 'Activity Log', result: JSON.parse(JSON.stringify(result)) as unknown };
};

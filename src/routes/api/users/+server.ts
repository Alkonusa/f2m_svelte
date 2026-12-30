import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { listAssignableUsers } from '$lib/server/services';

/** GET /api/users — daftar pengguna aktif untuk keanggotaan proyek (ADMIN). */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;

    return Response.json({ users: await listAssignableUsers(user.id) });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/users', method: 'GET', userId });
  }
}

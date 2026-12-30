import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { listNotifications } from '$lib/server/services';


/** GET /api/notifications — daftar notifikasi + jumlah belum dibaca untuk lonceng header. */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;

    const result = await listNotifications(user.id, user.role);

    return Response.json(result);
  } catch (error) {
    return toErrorResponse(error, {
      route: '/api/notifications',
      method: 'GET',
      userId,
    });
  }
}

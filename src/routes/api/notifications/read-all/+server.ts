import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { markAllNotificationsRead } from '$lib/server/services';


/** POST /api/notifications/read-all — tandai seluruh notifikasi milik user sebagai dibaca. */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;

    const result = await markAllNotificationsRead(user.id);

    return Response.json(result);
  } catch (error) {
    return toErrorResponse(error, {
      route: '/api/notifications/read-all',
      method: 'POST',
      userId,
    });
  }
}

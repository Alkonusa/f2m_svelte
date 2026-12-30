import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { markNotificationRead } from '$lib/server/services';


/** PATCH /api/notifications/[id]/read — tandai satu notifikasi milik user sebagai dibaca. */
export async function PATCH(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id } = await params;

    const result = await markNotificationRead(user.id, id);

    return Response.json({ notification: result });
  } catch (error) {
    return toErrorResponse(error, {
      route: '/api/notifications/[id]/read',
      method: 'PATCH',
      userId,
    });
  }
}

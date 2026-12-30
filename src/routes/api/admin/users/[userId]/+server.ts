import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { updateUser } from '$lib/server/services';
import type { UserUpdateInput } from '$lib/server/validation';

/** PATCH /api/admin/users/[userId] — ubah data, role, status, atau password (ADMIN). */
export async function PATCH(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { userId: targetUserId } = await params;
    const body: unknown = await request.json().catch(() => null);
    const updated = await updateUser(user.id, targetUserId, body as UserUpdateInput);

    return Response.json({ user: updated }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/admin/users/[userId]', method: 'PATCH', userId });
  }
}

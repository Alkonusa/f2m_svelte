import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { resetUserPassword } from '$lib/server/services';

/**
 * POST /api/admin/users/[userId]/reset-password
 * Reset password 1-klik menjadi password sementara (khusus ADMIN).
 * Password sementara dikembalikan sekali pada respons agar dapat disalin Admin.
 */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { userId: targetUserId } = await params;
    const result = await resetUserPassword(user.id, targetUserId);

    return Response.json(result, { status: 200 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/admin/users/[userId]/reset-password', method: 'POST', userId });
  }
}

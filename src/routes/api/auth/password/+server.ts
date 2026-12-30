import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { changeOwnPassword } from '$lib/server/services';
import type { ChangePasswordInput } from '$lib/server/validation';

/**
 * PATCH /api/auth/password — ganti password akun yang sedang login.
 * Payload: { currentPassword, newPassword }.
 */
export async function PATCH(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const body: unknown = await request.json().catch(() => null);
    await changeOwnPassword(user.id, body as ChangePasswordInput);

    return Response.json({ message: 'Password berhasil diubah.' }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/auth/password', method: 'PATCH', userId });
  }
}

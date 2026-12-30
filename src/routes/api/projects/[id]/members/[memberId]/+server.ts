import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { removeProjectMember } from '$lib/server/services';

/** DELETE /api/projects/[id]/members/[memberId] — keluarkan anggota proyek (ADMIN). */
export async function DELETE(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id, memberId } = await params;

    await removeProjectMember(user.id, id, memberId);

    return new Response(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/members/[memberId]', method: 'DELETE', userId });
  }
}

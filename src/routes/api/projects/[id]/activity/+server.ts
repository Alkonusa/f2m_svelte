import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { listProjectActivity } from '$lib/server/services';

/** GET /api/projects/[id]/activity — riwayat perubahan (ActivityLog) proyek. */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id } = await params;
    const limitParam = new URL(request.url).searchParams.get('limit');
    const limit = limitParam === null ? 60 : Number.parseInt(limitParam, 10);

    const logs = await listProjectActivity(user.id, id, Number.isFinite(limit) ? limit : 60);

    return Response.json({ logs });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/activity', method: 'GET', userId });
  }
}

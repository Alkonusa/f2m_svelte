import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { getPeriodSnapshot } from '$lib/server/services';

/** GET /api/projects/[id]/cashflow/snapshots/[snapshotId] — data beku snapshot. */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id, snapshotId } = await params;

    return Response.json({ snapshot: await getPeriodSnapshot(user.id, id, snapshotId) });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/cashflow/snapshots/[snapshotId]', method: 'GET', userId });
  }
}

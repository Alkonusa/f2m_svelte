import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { syncRemindersForUser } from '$lib/server/services';


/**
 * POST /api/notifications/sync — fallback tanpa cron eksternal.
 * Dipanggil lonceng notifikasi maksimal sekali per hari per sesi saat user
 * KEUANGAN membuka aplikasi. Hanya memindai proyek milik user tersebut.
 */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireRoleUser(event.locals, 'KEUANGAN');
    userId = user.id;

    const result = await syncRemindersForUser(user.id);

    return Response.json({
      ok: true,
      checkedAt: result.checkedAt,
      remindersCreated: result.remindersCreated,
      remindersSkipped: result.remindersSkipped,
      projectIds: result.projectIds,
    });
  } catch (error) {
    return toErrorResponse(error, {
      route: '/api/notifications/sync',
      method: 'POST',
      userId,
    });
  }
}

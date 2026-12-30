import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';

export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = event.locals.user;

    if (!user) {
      return Response.json(
        {
          error: {
            code: 'UNAUTHORIZED',
            message: 'Sesi tidak valid atau sudah berakhir. Silakan login kembali.',
          },
        },
        { status: 401 },
      );
    }

    return Response.json({ user }, { status: 200 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/auth/me', method: 'GET', userId });
  }
}

import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { createUser, listAllUsers } from '$lib/server/services';
import type { UserCreateInput } from '$lib/server/validation';

/**
 * GET  /api/admin/users — daftar seluruh pengguna + proyek yang diikuti.
 * POST /api/admin/users — tambah anggota baru (khusus ADMIN).
 */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;

    return Response.json({ users: await listAllUsers(user.id) });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/admin/users', method: 'GET', userId });
  }
}

export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const body: unknown = await request.json().catch(() => null);
    // Payload divalidasi ulang oleh skema zod di dalam service.
    const created = await createUser(user.id, body as UserCreateInput);

    return Response.json({ user: created }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/admin/users', method: 'POST', userId });
  }
}

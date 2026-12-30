import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { upsertContract } from '$lib/server/services';
import type { ContractUpsertInput } from '$lib/server/validation';

/** POST /api/projects/[id]/contracts — tambah kontrak utama/addendum (ADMIN). */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id } = await params;
    const body: unknown = await request.json().catch(() => null);
    const result = await upsertContract(user.id, id, body as ContractUpsertInput);

    return Response.json(result, { status: result.created ? 201 : 200 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/contracts', method: 'POST', userId });
  }
}

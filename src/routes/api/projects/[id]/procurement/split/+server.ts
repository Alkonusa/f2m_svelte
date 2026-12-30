import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { upsertSplitPurchaseOrder } from '$lib/server/services';
import type { SplitPurchaseOrderInput } from '$lib/server/validation';

/**
 * POST /api/projects/[id]/procurement/split — Split PO atomik.
 * Satu item anggaran (pbBudgetValue) dipecah menjadi beberapa PO sekaligus.
 */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id } = await params;
    const body: unknown = await request.json().catch(() => null);
    const result = await upsertSplitPurchaseOrder(user.id, id, body as SplitPurchaseOrderInput);

    return Response.json(result, { status: 201 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement/split', method: 'POST', userId });
  }
}

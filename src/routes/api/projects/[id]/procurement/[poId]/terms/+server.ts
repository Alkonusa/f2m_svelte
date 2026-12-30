import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import {
  listPurchaseOrderPaymentTerms,
  replacePoPaymentTerms,
} from '$lib/server/services';

/**
 * GET /api/projects/[id]/procurement/[poId]/terms — daftar termin pembayaran PO.
 */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;

  try {
    const user = requireUser(event.locals);
    userId = user.id;

    const { id, poId } = await params;
    const terms = await listPurchaseOrderPaymentTerms(user.id, id, poId);

    return Response.json({ terms });
  } catch (error) {
    return toErrorResponse(error, {
      route: '/api/projects/[id]/procurement/[poId]/terms',
      method: 'GET',
      userId,
    });
  }
}

/**
 * PUT /api/projects/[id]/procurement/[poId]/terms — ganti seluruh termin PO
 * (khusus ADMIN/PURCHASING). Nominal direkonsiliasi CQ = 0 terhadap nilai PO.
 */
export async function PUT(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;

  try {
    const user = requireUser(event.locals);
    userId = user.id;

    const { id, poId } = await params;
    const body = (await request.json().catch(() => null)) as unknown;
    const terms = await replacePoPaymentTerms(user.id, id, poId, body);

    return Response.json({ terms });
  } catch (error) {
    return toErrorResponse(error, {
      route: '/api/projects/[id]/procurement/[poId]/terms',
      method: 'PUT',
      userId,
    });
  }
}

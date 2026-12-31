import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { deletePurchaseOrderItem, updatePurchaseOrderWithTerms, upsertPurchaseOrderItem } from '$lib/server/services';
import type { PurchaseOrderUpsertInput } from '$lib/server/validation';

/** PATCH /api/projects/[id]/procurement/[poId] — ubah PO + regenerasi jadwal. */
export async function PATCH(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id, poId } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const result = await upsertPurchaseOrderItem(user.id, id, {
      ...(body ?? {}),
      id: poId,
    } as PurchaseOrderUpsertInput);

    return Response.json(result);
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement/[poId]', method: 'PATCH', userId });
  }
}

/** PUT /api/projects/[id]/procurement/[poId] — update PO + termin atomik (satu transaksi). */
export async function PUT(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id, poId } = await params;
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const result = await updatePurchaseOrderWithTerms(user.id, id, poId, body ?? {});

    return Response.json(result);
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement/[poId]', method: 'PUT', userId });
  }
}

/** DELETE /api/projects/[id]/procurement/[poId] — hapus satu item PO. */
export async function DELETE(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id, poId } = await params;

    await deletePurchaseOrderItem(user.id, id, poId);

    return new Response(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement/[poId]', method: 'DELETE', userId });
  }
}

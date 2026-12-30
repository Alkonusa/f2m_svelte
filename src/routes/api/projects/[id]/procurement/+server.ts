import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { ValidationError, toErrorResponse } from '$lib/server/errors';
import {
  createBudgetItem,
  listProcurementMatrix,
  upsertPurchaseOrderItem,
} from '$lib/server/services';
import type { BudgetItemCreateInput, PurchaseOrderUpsertInput } from '$lib/server/validation';

/** GET /api/projects/[id]/procurement — matriks PB vs PO (Split PO dihitung sekali). */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id } = await params;

    return Response.json({ procurement: await listProcurementMatrix(user.id, id) });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement', method: 'GET', userId });
  }
}

/**
 * POST /api/projects/[id]/procurement — membuat entitas pengadaan.
 * Body: `{ entity: 'budgetItem' | 'purchaseOrder', payload: {...} }`.
 */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id } = await params;
    const body = (await request.json().catch(() => null)) as
      | { entity?: string; payload?: unknown }
      | null;

    if (!body || typeof body !== 'object') {
      throw new ValidationError('Payload pengadaan wajib diisi.');
    }

    if (body.entity === 'budgetItem') {
      const budgetItem = await createBudgetItem(
        user.id,
        id,
        body.payload as BudgetItemCreateInput,
      );

      return Response.json({ budgetItem }, { status: 201 });
    }

    if (body.entity === 'purchaseOrder') {
      const result = await upsertPurchaseOrderItem(
        user.id,
        id,
        body.payload as PurchaseOrderUpsertInput,
      );

      return Response.json(result, { status: 201 });
    }

    throw new ValidationError('Entitas pengadaan tidak dikenal. Gunakan budgetItem atau purchaseOrder.');
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement', method: 'POST', userId });
  }
}

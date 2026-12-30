import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { deleteBudgetItem, updateBudgetItem } from '$lib/server/services';
import type { BudgetItemUpdateInput } from '$lib/server/validation';

/** PATCH /api/projects/[id]/procurement/budget/[budgetItemId] — ubah item anggaran. */
export async function PATCH(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id, budgetItemId } = await params;
    const body: unknown = await request.json().catch(() => null);
    const budgetItem = await updateBudgetItem(
      user.id,
      id,
      budgetItemId,
      body as BudgetItemUpdateInput,
    );

    return Response.json({ budgetItem });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement/budget/[budgetItemId]', method: 'PATCH', userId });
  }
}

/** DELETE /api/projects/[id]/procurement/budget/[budgetItemId]?cascade=true */
export async function DELETE(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id, budgetItemId } = await params;
    const cascade = new URL(request.url).searchParams.get('cascade') === 'true';

    await deleteBudgetItem(user.id, id, budgetItemId, { cascade });

    return new Response(null, { status: 204 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects/[id]/procurement/budget/[budgetItemId]', method: 'DELETE', userId });
  }
}

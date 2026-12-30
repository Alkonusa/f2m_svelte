import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { transitionPaymentTerm } from '$lib/server/services';

/**
 * PATCH /api/finance/po/terms/[termId] — aksi pembayaran termin PO lintas proyek.
 *
 * Body (`paymentTermActionSchema`):
 * - `{ action: 'bayar', paidDate?, paymentMethod?, notes? }`
 * - `{ action: 'serahkan-giro', giroNumber, giroDueDate, notes? }`
 * - `{ action: 'cairkan-giro', paidDate?, notes? }`
 * - `{ action: 'batalkan' }`
 *
 * Hanya ADMIN & KEUANGAN; periode tertutup (Snapshot) ditolak 409.
 */
export async function PATCH(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;

  try {
    const user = requireUser(event.locals);
    userId = user.id;

    const { termId } = await params;
    const body = (await request.json().catch(() => null)) as unknown;
    const term = await transitionPaymentTerm(user.id, termId, body);

    return Response.json({ term });
  } catch (error) {
    return toErrorResponse(error, {
      route: '/api/finance/po/terms/[termId]',
      method: 'PATCH',
      userId,
    });
  }
}

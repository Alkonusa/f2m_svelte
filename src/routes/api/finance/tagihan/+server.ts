import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { listFinanceBillings } from '$lib/server/services';

const QUERY_KEYS = [
  'projectId',
  'status',
  'dateFrom',
  'dateTo',
  'q',
  'page',
  'pageSize',
] as const;

/**
 * GET /api/finance/tagihan — daftar tagihan kontrak lintas proyek beserta KPI.
 *
 * Hanya ADMIN, DIREKSI, KEUANGAN, dan PIC_PROYEK yang boleh mengakses; role
 * non-global dibatasi pada proyek tempat ia terdaftar sebagai anggota.
 */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;

  try {
    const user = requireUser(event.locals);
    userId = user.id;

    const params = new URL(request.url).searchParams;
    const input: Record<string, string> = {};

    for (const key of QUERY_KEYS) {
      const value = params.get(key);

      if (value !== null && value.trim() !== '') {
        input[key] = value.trim();
      }
    }

    return Response.json(await listFinanceBillings(user.id, input));
  } catch (error) {
    return toErrorResponse(error, { route: '/api/finance/tagihan', method: 'GET', userId });
  }
}

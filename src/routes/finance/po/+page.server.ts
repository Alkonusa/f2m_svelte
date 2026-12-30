import { error, redirect } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guard';
import { listFinancePurchaseOrders } from '$lib/server/services';
import { FINANCE_PO_ROLES } from '$lib/roles';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = requireUser(locals);
  if (!FINANCE_PO_ROLES.includes(user.role as (typeof FINANCE_PO_ROLES)[number])) error(403, 'Akses ditolak. Halaman Semua PO hanya untuk ADMIN, DIREKSI, KEUANGAN, dan PURCHASING.');
  const q = Object.fromEntries(url.searchParams);
  const filters: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(q)) { if (v !== '') filters[k] = (k === 'page' || k === 'pageSize') ? Number(v) : v; }
  const data = await listFinancePurchaseOrders(user.id, filters);
  return { title: 'Semua PO', data: JSON.parse(JSON.stringify(data)) as unknown };
};

import { error } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guard';
import { listFinanceBillings } from '$lib/server/services';
import { FINANCE_BILLING_ROLES } from '$lib/roles';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url }) => {
  const user = requireUser(locals);
  if (!FINANCE_BILLING_ROLES.includes(user.role as (typeof FINANCE_BILLING_ROLES)[number])) error(403, 'Akses ditolak untuk halaman Semua Tagihan.');
  const q = Object.fromEntries(url.searchParams);
  const filters: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(q)) { if (v !== '') filters[k] = (k === 'page' || k === 'pageSize') ? Number(v) : v; }
  const data = await listFinanceBillings(user.id, filters);
  return { title: 'Semua Tagihan', data: JSON.parse(JSON.stringify(data)) as unknown };
};

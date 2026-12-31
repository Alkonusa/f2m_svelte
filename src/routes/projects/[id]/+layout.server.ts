import { error } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guard';
import { authorizeProjectAccess } from '$lib/server/rbac';
import { getProjectDetail } from '$lib/server/services';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, params }) => {
  const user = requireUser(locals);
  try {
    const [project, access] = await Promise.all([
      getProjectDetail(user.id, params.id),
      authorizeProjectAccess(user.id, params.id, undefined, { mode: 'read' }),
    ]);
    return { title: 'Detail Proyek', project: JSON.parse(JSON.stringify(project)) as unknown, userRole: user.role, effectiveRole: access.effectiveRole };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Proyek tidak ditemukan.';
    error(msg.includes('tidak ditemukan') || msg.includes('NotFound') ? 404 : 403, msg);
  }
};

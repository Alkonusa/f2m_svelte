import { error } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guard';
import { getProjectDetail } from '$lib/server/services';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = async ({ locals, params }) => {
  const user = requireUser(locals);
  try {
    const project = await getProjectDetail(user.id, params.id);
    return { title: 'Detail Proyek', project: JSON.parse(JSON.stringify(project)) as unknown, userRole: user.role, effectiveRole: (project as any).projectRole ?? user.role };
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Proyek tidak ditemukan.';
    error(msg.includes('tidak ditemukan') || msg.includes('NotFound') ? 404 : 403, msg);
  }
};

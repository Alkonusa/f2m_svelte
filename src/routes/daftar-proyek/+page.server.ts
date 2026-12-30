import { error } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guard';
import { getPortfolioSummary, listProjects } from '$lib/server/services';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const user = requireUser(locals);
  try {
    const [projects, portfolio] = await Promise.all([listProjects(user.id), getPortfolioSummary(user.id)]);
    const byId = new Map(portfolio.projects.map((p) => [p.projectId, p]));
    const enriched = projects.map((p) => ({ ...p, summary: byId.get(p.id) ?? null }));
    return { title: 'Daftar Proyek', userRole: user.role, projects: JSON.parse(JSON.stringify(enriched)) as unknown };
  } catch (e) {
    error(500, e instanceof Error ? e.message : 'Gagal memuat daftar proyek.');
  }
};

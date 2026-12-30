import { error } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guard';
import { getPortfolioSummary, listProjects } from '$lib/server/services';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals }) => {
  const user = requireUser(locals);
  try {
    const [portfolio, projects] = await Promise.all([getPortfolioSummary(user.id), listProjects(user.id)]);
    return { title: 'Portfolio Dashboard', portfolio: JSON.parse(JSON.stringify(portfolio)) as unknown, projects: JSON.parse(JSON.stringify(projects)) as unknown };
  } catch (e) {
    error(500, e instanceof Error ? e.message : 'Gagal memuat dashboard.');
  }
};

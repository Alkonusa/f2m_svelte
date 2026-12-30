import type { RequestEvent } from '@sveltejs/kit';
import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { createProject, listProjects } from '$lib/server/services';
import type { ProjectCreateInput } from '$lib/server/validation';

/** GET /api/projects — daftar proyek sesuai hak akses pengguna. */
export async function GET(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const projects = await listProjects(user.id);

    return Response.json({ projects });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects', method: 'GET', userId });
  }
}

/** POST /api/projects — membuat proyek baru (ADMIN). */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const body: unknown = await request.json().catch(() => null);
    // Payload divalidasi ulang oleh skema zod di dalam service.
    const project = await createProject(user.id, body as ProjectCreateInput);

    return Response.json({ project }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/projects', method: 'POST', userId });
  }
}

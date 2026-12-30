import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { logout } from '$lib/server/auth/authenticate';
import { toErrorResponse } from '$lib/server/errors';

export const POST: RequestHandler = async ({ cookies, locals }) => {
  try {
    logout(cookies);
    return json({ ok: true });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/auth/logout', method: 'POST', userId: locals.user?.id });
  }
};

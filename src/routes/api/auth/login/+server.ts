import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { login } from '$lib/server/auth/authenticate';
import { toErrorResponse } from '$lib/server/errors';
import { loginSchema } from '$lib/server/validation';

export const POST: RequestHandler = async ({ request, cookies }) => {
  try {
    const body = await request.json().catch(async () => {
      const form = await request.clone().formData().catch(() => null);
      if (!form) return null;
      return Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === 'string'));
    });
    const parsed = loginSchema.parse(body);
    const result = await login(parsed, cookies);
    return json({ user: result.user, expiresAt: result.expiresAt.toISOString() });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/auth/login', method: 'POST' });
  }
};

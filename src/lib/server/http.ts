import { ValidationError } from './errors';

export async function readJsonBody(request: Request): Promise<unknown> {
  const contentType = request.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new ValidationError('Body permintaan harus berupa JSON.');
  }
  try {
    return await request.json();
  } catch {
    throw new ValidationError('Format JSON tidak valid.');
  }
}

export function getClientIp(request: Request, fallback?: string | null): string | null {
  const xff = request.headers.get('x-forwarded-for');
  if (xff) return xff.split(',')[0]?.trim() ?? fallback ?? null;
  return fallback ?? null;
}

import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { timingSafeEqual } from 'node:crypto';
import { CRON_SECRET } from '$app/env/private';
import { UnauthorizedError, toErrorResponse } from '$lib/server/errors';
import { dispatchBillingDueReminders, dispatchOverduePaymentReminders } from '$lib/server/services';

function safeCompare(left: string, right: string): boolean {
  const a = Buffer.from(left); const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function run(request: Request, locals: App.Locals): Promise<Response> {
  let userId: string | undefined;
  try {
    const expected = CRON_SECRET?.trim();
    const headerSecret = request.headers.get('x-cron-secret')?.trim();
    const authz = request.headers.get('authorization');
    const bearer = authz?.toLowerCase().startsWith('bearer ') ? authz.slice(7).trim() : null;
    const provided = headerSecret || bearer;
    const isCron = !!(expected && provided && safeCompare(provided, expected));
    const isAdmin = locals.user?.role === 'ADMIN';
    if (!isCron && !isAdmin) throw new UnauthorizedError('Endpoint cron membutuhkan header x-cron-secret yang valid atau sesi ADMIN.');
    if (isAdmin) userId = locals.user?.id;
    const payment = await dispatchOverduePaymentReminders();
    const billing = await dispatchBillingDueReminders();
    return json({ ok: true, mode: isCron ? 'CRON' : 'ADMIN', checkedAt: payment.checkedAt, schedulesScanned: payment.schedulesScanned, overdueSchedules: payment.overdueSchedules, remindersCreated: payment.remindersCreated + billing.remindersCreated });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/cron/overdue-reminders', method: request.method, userId });
  }
}

export const GET: RequestHandler = async ({ request, locals }) => run(request, locals);
export const POST: RequestHandler = async ({ request, locals }) => run(request, locals);

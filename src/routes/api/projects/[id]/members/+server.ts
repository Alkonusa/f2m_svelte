import type { RequestEvent } from '@sveltejs/kit';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';

import { requireUser, requireRoleUser } from '$lib/server/auth/guard';
import {
  ConflictError,
  ValidationError,
  isAppError,
  logRouteError,
  zodFieldErrors,
} from '$lib/server/errors';
import { upsertProjectMember } from '$lib/server/services';
import type { ProjectMemberInput } from '$lib/server/validation';

const DUPLICATE_MEMBER_MESSAGE =
  'Pengguna ini sudah terdaftar sebagai anggota pada proyek ini.';

function jsonError(
  status: number,
  code: string,
  message: string,
  details?: unknown,
): Response {
  return Response.json(
    {
      error: {
        code,
        message,
        ...(details === undefined ? {} : { details }),
      },
    },
    { status },
  );
}

/** Menormalkan `projectRole` kosong menjadi `null` (memakai role global pengguna). */
function normalizeMemberBody(body: unknown): unknown {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return body;
  }

  const record = body as Record<string, unknown>;
  const role = record.projectRole;

  if (typeof role === 'string' && role.trim() === '') {
    return { ...record, projectRole: null };
  }

  if (role === undefined && 'projectRole' in record) {
    return { ...record, projectRole: null };
  }

  return record;
}

function prismaErrorCode(error: unknown): string | undefined {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code;
  }

  if (
    error !== null &&
    typeof error === 'object' &&
    'code' in error &&
    typeof (error as { code?: unknown }).code === 'string'
  ) {
    return (error as { code: string }).code;
  }

  return undefined;
}

/** POST /api/projects/[id]/members — tambah anggota proyek (ADMIN). */
export async function POST(event: RequestEvent): Promise<Response> { const request = event.request; const params = Promise.resolve(event.params as Record<string, string>);
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const { id } = await params;
    const body: unknown = await request.json().catch(() => null);
    const member = await upsertProjectMember(
      user.id,
      id,
      normalizeMemberBody(body) as ProjectMemberInput,
    );

    return Response.json({ member }, { status: 201 });
  } catch (error) {
    if (error instanceof ZodError) {
      return jsonError(
        400,
        'VALIDATION_ERROR',
        'Data yang dikirim tidak valid. Periksa kembali isian Anda.',
        { fieldErrors: zodFieldErrors(error) },
      );
    }

    if (error instanceof ValidationError) {
      return jsonError(400, 'VALIDATION_ERROR', error.message, error.details);
    }

    if (prismaErrorCode(error) === 'P2002') {
      return jsonError(409, 'CONFLICT', DUPLICATE_MEMBER_MESSAGE);
    }

    if (error instanceof ConflictError) {
      return jsonError(409, 'CONFLICT', error.message, error.details);
    }

    if (isAppError(error)) {
      return jsonError(error.status, error.code, error.message, error.details);
    }

    logRouteError(error, {
      route: '/api/projects/[id]/members',
      method: 'POST',
      userId,
    });

    return jsonError(
      500,
      'INTERNAL_ERROR',
      'Terjadi kesalahan pada server saat memproses anggota proyek.',
    );
  }
}

import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { DATABASE_URL } from '$app/env/private';

const globalForPrisma = globalThis as unknown as { __f2mPrisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    ...(DATABASE_URL ? { datasourceUrl: DATABASE_URL } : {}),
    log: process.env.NODE_ENV === 'production' ? ['error'] : ['warn', 'error'],
  });
}

export const db: PrismaClient = globalForPrisma.__f2mPrisma ?? createPrismaClient();
if (process.env.NODE_ENV !== 'production') globalForPrisma.__f2mPrisma = db;

export { PrismaClient };
export type { Prisma };
export type DbClient = PrismaClient | Prisma.TransactionClient;
export const TRANSACTION_OPTIONS = Object.freeze({ maxWait: 10_000, timeout: 20_000 });

export async function withTransaction<T>(
  fn: (tx: Prisma.TransactionClient) => Promise<T>,
  options?: { maxWait?: number; timeout?: number },
): Promise<T> {
  return db.$transaction(fn, { ...TRANSACTION_OPTIONS, ...options });
}

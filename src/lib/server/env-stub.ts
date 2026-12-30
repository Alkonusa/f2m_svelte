/** Stub `$app/env/private` khusus Vitest (runtime baca process.env). */
export const AUTH_SECRET: string | undefined = process.env.AUTH_SECRET;
export const DATABASE_URL: string | undefined = process.env.DATABASE_URL;
export const AUTH_SESSION_TTL_HOURS: string | undefined = process.env.AUTH_SESSION_TTL_HOURS;
export const CRON_SECRET: string | undefined = process.env.CRON_SECRET;

import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Deklarasi env vars SvelteKit 3: tanpa ini, `$app/env/private`
 * tidak terdaftar dan selalu kosong pada build produksi.
 * Nilainya dibaca dari environment saat aplikasi start.
 */
export const variables = defineEnvVars({
  AUTH_SECRET: {
    description: 'Secret HMAC token sesi login (minimal 16 karakter).',
    schema: (value) => {
      if (!value || value.length < 16) {
        throw new Error('AUTH_SECRET wajib diisi minimal 16 karakter.');
      }
      return value;
    },
  },
  DATABASE_URL: {
    description: 'Connection string PostgreSQL untuk Prisma.',
    schema: (value) => {
      if (!value) throw new Error('DATABASE_URL wajib diisi.');
      return value;
    },
  },
  AUTH_SESSION_TTL_HOURS: {
    description: 'Masa berlaku sesi login dalam jam.',
    schema: (value) => value ?? '8',
  },
  CRON_SECRET: {
    description: 'Secret untuk endpoint cron overdue reminders.',
    schema: (value) => value,
  },
});

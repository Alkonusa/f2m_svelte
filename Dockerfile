# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Base: Node 22 Alpine + OpenSSL (dibutuhkan engine Prisma)
# SvelteKit 3 mensyaratkan Node >= 22.17
# ---------------------------------------------------------------------------
FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat openssl \
 && npm install -g bun@1.3.5
WORKDIR /app

# ---------------------------------------------------------------------------
# Dependensi penuh (untuk build)
# ---------------------------------------------------------------------------
FROM base AS deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# ---------------------------------------------------------------------------
# Dependensi produksi (runtime: Prisma CLI untuk migrate, Prisma Client, dll.)
# ---------------------------------------------------------------------------
FROM base AS prod-deps
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

# ---------------------------------------------------------------------------
# Build SvelteKit (adapter-node) + compile seeder TypeScript
# ---------------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN ./node_modules/.bin/prisma generate
RUN bun run build

# Compile prisma/seed.ts menjadi prisma/seed.js mandiri.
# Dependensi runtime dibiarkan eksternal karena sudah ada di node_modules runner;
# engine kalkulasi ikut di-bundle.
RUN ./node_modules/.bin/esbuild prisma/seed.ts \
      --bundle \
      --platform=node \
      --target=node22 \
      --format=cjs \
      --outfile=prisma/seed.js \
      --external:@prisma/client \
      --external:bcryptjs \
      --external:decimal.js \
      --external:date-fns

# ---------------------------------------------------------------------------
# Runtime
# ---------------------------------------------------------------------------
FROM base AS runner
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000

RUN addgroup --system --gid 1001 nodejs \
 && adduser --system --uid 1001 svelte

# Dependensi produksi (termasuk Prisma CLI untuk `migrate deploy`)
COPY --from=prod-deps /app/node_modules ./node_modules

# Hasil build adapter-node + aset
COPY --from=builder /app/build ./build
COPY --from=builder /app/package.json ./package.json

# Schema, migrasi, seed terkompilasi
COPY --from=builder /app/prisma/schema.prisma ./prisma/schema.prisma
COPY --from=builder /app/prisma/migrations ./prisma/migrations
COPY --from=builder /app/prisma/seed.js ./prisma/seed.js

# Regenerasi Prisma Client di lokasi final (binary Alpine)
RUN ./node_modules/.bin/prisma generate

RUN chown -R svelte:nodejs /app

USER svelte
EXPOSE 3000

# Startup produksi:
# 1. `migrate deploy` menerapkan migrasi yang belum jalan (aman, non-destruktif).
# 2. Seeder hanya membuat/menyegarkan akun ADMIN awal (idempoten).
# 3. Server adapter-node (`node build`).
CMD ["sh", "-c", "set -e; ./node_modules/.bin/prisma migrate deploy; node prisma/seed.js; exec node build"]

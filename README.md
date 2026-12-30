# F2M Schedule MOS & Cash Flow — SvelteKit

Rewrite SvelteKit 3 + Svelte 5 dari aplikasi Next.js (folder induk). Spesifikasi lengkap: [`RENCANA_REWRITE_SVELTEKIT.md`](./RENCANA_REWRITE_SVELTEKIT.md).

## Pengembangan lokal

```powershell
cd svelte
npm install
# siapkan PostgreSQL & .env (salin dari .env.example)
npx prisma generate
npx prisma migrate deploy
npm run db:deploy
npm run db:seed
npm run dev
```

## Pemeriksaan

```powershell
npm run check
npm test
npm run build
```

## Docker (BELUM di-build / BELUM dijalankan)

`Dockerfile` dan `docker-compose.yml` sudah ditulis sesuai rencana, tetapi
**belum pernah di-build atau dijalankan**. Saat siap, jalankan sendiri:

```bash
cp .env.example .env   # lalu isi secret
docker compose build
docker compose up -d
```

Startup container menjalankan `prisma migrate deploy`, seed ADMIN, lalu `node build` (adapter-node).

## Catatan porting

- Engine murni (`src/lib/core/engine`), service, validasi, RBAC, dan exporter
  disalin dari aplikasi lama; rute API dipetakan 1:1 ke `src/routes/api/**/+server.ts`.
- Auth ditulis ulang untuk SvelteKit: cookie HMAC `f2m_session`, `hooks.server.ts`, form action login.
- Halaman menampilkan data via `+page.server.ts` load dari service yang sama.

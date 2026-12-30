# RENCANA REWRITE: F2M Schedule MOS & Cash Flow → SvelteKit

> **Dokumen ini ditujukan untuk AI Agent pelaksana.** Ikuti langkah demi langkah, jangan berimprovisasi, jangan mengubah keputusan arsitektur tanpa bertanya. Semua path relatif terhadap folder `svelte/` kecuali disebut lain.
>
> **Status:** Draft eksekusi. Dockerfile & docker-compose **DIBUAT tetapi BELUM DI-BUILD dan BELUM DIJALANKAN**.

---

## 0. ATURAN WAJIB UNTUK AI AGENT (BACA SEBELUM APA PUN)

1. **Ruang kerja hanya folder `svelte/`.** Jangan mengubah, menghapus, atau memindahkan file di luar `svelte/` (aplikasi Next.js lama tetap utuh sebagai referensi). Membaca file lama **diperbolehkan dan wajib** untuk porting.
2. **Jangan menjalankan** `docker build`, `docker compose build`, `docker compose up`, `docker compose down`, atau perintah Docker apa pun. Cukup **tulis** `Dockerfile`, `docker-compose.yml`, `.dockerignore`. Alasannya: user akan build & menjalankan sendiri nanti.
3. **Jangan commit** file `.env` asli. Hanya `.env.example`.
4. **Jangan hardcode** secret/password di source code, Dockerfile, atau compose. Semua dari environment variable.
5. **Jangan mengubah schema database secara sepihak.** Schema PostgreSQL adalah sumber kebenaran: salin `../prisma/schema.prisma` dan seluruh `../prisma/migrations/` apa adanya.
6. **Uang, persen, rekonsiliasi wajib `decimal.js`.** Dilarang `number` untuk uang (kecuali untuk kebutuhan library chart di sisi klien setelah data diformat).
7. **Tanggal wajib `date-fns`.** Periode = `periodYear` + `periodMonth` (1–12).
8. **Dilarang mengubah logika bisnis engine.** Engine lama (`../src/core/engine/`) murni TS, disalin verbatim. Semua test engine harus tetap lulus.
9. **UI & pesan validasi dalam Bahasa Indonesia baku.** Komentar panjang dalam Bahasa Indonesia; kode mengikuti gaya file lama.
10. **Satu tahap = satu commit/PR logis.** Kerjakan sesuai urutan Fase di Bagian 10. Jangan lompat ke UI sebelum server layer & engine beres.
11. **Dilarang memakai `any`** sebagai jalan pintas. TS `strict`.
12. Jangan mengimpor modul server (`$lib/server/**`) dari file `.svelte` atau `+page.ts`/`+layout.ts`. Hanya dari `+page.server.ts`, `+layout.server.ts`, `+server.ts`, `hooks.server.ts`, dan modul server lain.
13. Bila ragu antara mengikuti dokumen ini vs kode lama, **kode lama menang untuk logika bisnis** dan **dokumen ini menang untuk arsitektur/stack**. Catat penyimpangan di akhir laporan.
14. Jangan menjalankan `prisma migrate reset` pada database yang berpotensi berisi data. Jangan menghapus volume Docker.
15. Akhir setiap fase: jalankan pemeriksaan yang diminta di fase tersebut, laporkan apa yang belum diverifikasi.

---

## 1. RINGKASAN PROYEK & RUANG LINGKUP

Aplikasi manajemen **Schedule MOS dan Cash Flow proyek konstruksi multi-proyek** (1 Master Project = 1 proyek; divisi A–E; portofolio di `/`; detail di `/projects/[id]`).

### Modul fungsional yang WAJIB ada (paritas fitur dengan aplikasi lama)

| Modul | Isi |
|---|---|
| Master Proyek | CRUD proyek (ADMIN), status proyek, rentang cash flow (tahun/bulan mulai–selesai), lokasi, owner |
| Kontrak | Kontrak UTAMA/ADDENDUM, nilai kontrak, DP %, retensi %, metode billing, TOP hari, periode retensi |
| Progres Rencana & Realisasi | Progres kumulatif bulanan 0–100% per kontrak (terpisah plan vs realisasi), tanpa approval |
| Cash In | Delta progres × nilai kontrak − DP proporsional − retensi; plan = neto + DP awal; realisasi = neto saja |
| Anggaran (PB) & Pengadaan | Divisi A–E, item anggaran (kode, deskripsi, spesifikasi, PB, PN), 1 budget item → 1..n PO, split PO |
| Termin Pembayaran PO | Satu-satunya sumber Cash Out; 1..20 termin per PO; `SUM(amount) === poValue`; metode TRANSFER/GIRO/CASH; transisi status |
| Cash Out & Saldo | Effective date per status; proyeksi & realisasi saldo; abaikan termin tanpa tanggal |
| Tagihan ke Owner (Billing) | Dokumen tagihan per kontrak/bulan, status DRAFT/DIAJUKAN/LUNAS, jatuh tempo, pembayaran, export Excel |
| Snapshot & Tutup Periode | Tutup periode = snapshot immutable (payload JSON), kunci progres/tagihan/termin LUNAS; buka kembali darurat (ADMIN/DIREKSI) tercatat |
| Notifikasi & Cron | Pengingat termin terlambat tiap 14 hari (KEUANGAN), tagihan jatuh tempo H+2 (PIC_PROYEK), idempoten, cron + fallback sync 1×/hari |
| User & RBAC | 6 role, keanggotaan proyek, guard API/Server Action (403), audit log semua mutasi |
| Audit & Export | ActivityLog dengan old/new value; export Excel proyek, finance PO, finance tagihan |
| Laporan | Portfolio dashboard, cash flow matrix plan/realisasi per proyek & portofolio, ringkasan arah proyek, KPI billing |

### Stack target

| Lapisan | Teknologi |
|---|---|
| Framework | **SvelteKit 3** (`@sveltejs/kit ^3.7.0`) + **Svelte 5** (runes) |
| Runtime | **Node.js 22** (SvelteKit 3 butuh `>=22.17`; Docker pakai `node:22-alpine`) |
| Build | Vite 8 + `@sveltejs/adapter-node` 6 |
| Bahasa | TypeScript `strict` |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`, tanpa config JS; token di CSS `@theme`) |
| Database | PostgreSQL 16 + **Prisma 6.19.3** (sama dengan aplikasi lama; JANGAN upgrade ke Prisma 7/8) |
| Validasi | `zod` 4 |
| Angka | `decimal.js`; tanggal `date-fns`; Excel `exceljs`; password `bcryptjs` |
| Chart | `chart.js` 4 (dipakai langsung lewat komponen Svelte, tanpa wrapper tambahan) |
| Test | `vitest` |

> **Penting soal versi:** Bila `npm install` gagal karena versi minor tidak tersedia, jalankan `npm install <paket>@latest` untuk paket tersebut, lalu catat di laporan. Jangan menurunkan SvelteKit ke 2.x atau Prisma ke versi lain.

### Peta folder lama → baru (kunci efisiensi!)

Kode server lama sudah relatif-import (`../db`, `../../core/engine`) sehingga **hampir seluruhnya bisa disalin dengan path yang sama**:

| Lama (`../`) | Baru (`svelte/`) | Aksi |
|---|---|---|
| `src/core/engine/**` | `src/lib/core/engine/**` | Salin verbatim (termasuk `__tests__`). Import di dalamnya hanya `decimal.js`, `date-fns`, dan relatif. |
| `src/server/services/**` | `src/lib/server/services/**` | Salin; sesuaikan hanya import yang menyebut `next`. |
| `src/server/validation/**` | `src/lib/server/validation/**` | Salin verbatim. |
| `src/server/rbac/**` | `src/lib/server/rbac/**` | Salin verbatim. |
| `src/server/export/**` | `src/lib/server/export/**` | Salin verbatim. |
| `src/server/serializers.ts`, `index.ts` | `src/lib/server/` | Salin; sesuaikan re-export. |
| `src/server/db.ts` | `src/lib/server/db.ts` | Tulis ulang (pakai `$env/dynamic/private`). |
| `src/server/errors.ts` | `src/lib/server/errors.ts` | Salin lalu ganti `NextResponse` → `Response` (Bagian 7.2). |
| `src/server/auth/**` | `src/lib/server/auth/**` | **TULIS ULANG** (Next `cookies()`/`react cache` tidak ada di SvelteKit). |
| `src/lib/roles.ts`, `navigation.ts`, `format.ts`, `money.ts`, `dto.ts`, `decimal-input.ts`, `cn.ts`, `app-navigation.ts`, `demo-accounts.ts`, `api.ts` | `src/lib/*` | Salin; sesuaikan `api.ts` (tetap fetch + errorMessage; boleh dipakai ulang hampir verbatim). |
| `src/components/ui/*` | `src/lib/components/ui/*` | **TULIS ULANG** ke Svelte. |
| `src/components/{layout,dashboard,projects,finance,admin}/**` | `src/lib/components/...` | **TULIS ULANG** ke Svelte (fitur & perilaku sama). |
| `prisma/schema.prisma`, `prisma/migrations/**`, `prisma/seed.ts` | `prisma/` | Salin verbatim. |
| `src/app/**` | `src/routes/**` | Tulis ulang idiomatik SvelteKit. |
| `Dockerfile`, `docker-compose.yml`, `.dockerignore` | `svelte/` | Tulis versi SvelteKit (Bagian 8–9). |

**DILARANG** menyalin file React/TSX atau modul `next/*`; hanya logika non-framework yang disalin.

---

## 2. ARSITEKTUR

### 2.1 Diagram lapisan

```
┌──────────────────────────────────────────────────────────────┐
│  src/routes/**  (+page.svelte, +layout.svelte)               │
│  Komponen Svelte 5 di src/lib/components/**                  │
│  HANYA presentasi, state UI, panggil fetch/form action       │
└───────────────┬───────────────────────────────┬──────────────┘
                │ load() di +page.server.ts     │ fetch() ke /api/**
                ▼                               ▼
┌───────────────────────────────┐  ┌───────────────────────────┐
│  +page.server.ts / actions    │  │  src/routes/api/**/+server │
│  (baca: panggil service)      │  │  (mutasi JSON, export,     │
│                               │  │   notif, cron, auth)       │
└───────────────┬───────────────┘  └─────────────┬─────────────┘
                ▼                                ▼
┌──────────────────────────────────────────────────────────────┐
│  src/lib/server/  (SERVER ONLY)                              │
│  auth/ (sesi, password, guard)  rbac/ (permission, audit)    │
│  validation/ (zod)              errors.ts (map error→HTTP)   │
│  services/** (business + Prisma transaction + ActivityLog)   │
│  export/** (ExcelJS)            db.ts (Prisma singleton)     │
└───────────────┬──────────────────────────────────────────────┘
                ▼
┌──────────────────────────────┐   ┌───────────────────────────┐
│  src/lib/core/engine/**      │   │  PostgreSQL via Prisma     │
│  MURNI: tanpa next/react/    │   │  prisma/schema.prisma      │
│  prisma/IO; decimal.js       │   └───────────────────────────┘
└──────────────────────────────┘
```

**Aturan dependensi (tidak boleh dilanggar):**
- `src/lib/core/engine/**` ↔ tidak boleh impor `svelte`, `@sveltejs/*`, `$lib/server`, `@prisma/client`, `node:fs`, `node:path`. Test `purity.test.ts` lama wajib tetap lulus.
- Komponen `.svelte` ↔ tidak boleh impor `$lib/server/**` atau `@prisma/client`.
- Route handler/`+page.server.ts` ↔ memanggil service; **tidak** menaruh logika bisnis di route.
- Semua mutasi data → service → `ActivityLog` + transaksi Prisma bila menyentuh >1 tabel.

### 2.2 Konvensi route & data flow

**Keputusan final (jangan diubah):**

1. **Baca data awal halaman (SSR):** `+page.server.ts` → `load({ locals, params, url })` → panggil service langsung. Mengembalikan DTO yang sudah diserialisasi (Decimal → string, Date → `YYYY-MM-DD` string) — gunakan serializer lama.
2. **Mutasi:** JSON API di `src/routes/api/**/+server.ts` dengan path & method **1:1 sama** dengan aplikasi lama (lihat tabel 2.4). Klien memanggil `apiRequest()` dari `$lib/api.ts`. Pengecualian: login/logout memakai **form action** SvelteKit (tetap sediakan endpoint JSON lama untuk kompatibilitas).
3. **Export Excel:** `+server.ts` → `fetch` blob di klien → unduh via object URL (jangan arahkan `window.location`).
4. **Cron:** `/api/cron/overdue-reminders` (GET & POST), otorisasi `x-cron-secret` / `Authorization: Bearer` atau sesi ADMIN. Route cron dikecualikan dari guard sesi di `hooks.server.ts`.
5. **Error API:** selalu `{ "error": { "code": "...", "message": "...", "details"?: ... } }`. Gunakan `toErrorResponse(error, { route, method, userId })` di dalam `try/catch` tiap handler. `+page.server.ts` boleh melempar error SvelteKit (`error(403, '...')`) setelah cek role.
6. **Status mapping error:** `UnauthorizedError`→401, `ForbiddenError`→403, `NotFoundError`→404, `ConflictError`→409, `ValidationError`/Zod/`TypeError`→422, Prisma `P2002`→409, `P2003`→409, `P2025`→404, lainnya→500 + `console.error('[api-error]')`.
7. **Tidak ada `catch {}` kosong.** Semua error di-log via `logRouteError`.

### 2.3 Struktur folder target (lengkap)

```
svelte/
├─ package.json
├─ svelte.config.js
├─ vite.config.ts
├─ vitest.config.ts
├─ tsconfig.json
├─ .env.example
├─ .gitignore
├─ .dockerignore
├─ Dockerfile
├─ docker-compose.yml
├─ RENCANA_REWRITE_SVELTEKIT.md   (dokumen ini)
├─ prisma/
│  ├─ schema.prisma                (salin dari ../prisma)
│  ├─ seed.ts                      (salin dari ../prisma)
│  └─ migrations/                  (salin 3 folder migrasi lama + migration_lock.toml)
├─ public/
│  └─ favicon.ico
├─ src/
│  ├─ app.html
│  ├─ app.d.ts                     (App.Locals, App.PageData)
│  ├─ app.css                      (Tailwind 4 + token desain)
│  ├─ hooks.server.ts              (auth guard + error hook)
│  ├─ lib/
│  │  ├─ api.ts                    (apiRequest + errorMessage, dari lama)
│  │  ├─ app-navigation.ts
│  │  ├─ cn.ts
│  │  ├─ decimal-input.ts
│  │  ├─ demo-accounts.ts
│  │  ├─ dto.ts
│  │  ├─ format.ts
│  │  ├─ money.ts
│  │  ├─ navigation.ts
│  │  ├─ roles.ts
│  │  ├─ core/engine/**            (salin verbatim + __tests__)
│  │  ├─ server/
│  │  │  ├─ db.ts
│  │  │  ├─ errors.ts
│  │  │  ├─ serializers.ts
│  │  │  ├─ index.ts
│  │  │  ├─ auth.ts                (BARU: aggregate export auth server)
│  │  │  ├─ http.ts                (BARU: readJsonBody + getClientIp)
│  │  │  ├─ auth/
│  │  │  │  ├─ token.ts            (BARU: HMAC sign/verify)
│  │  │  │  ├─ password.ts         (salin dari lama)
│  │  │  │  ├─ session.ts          (BARU: cookie helpers)
│  │  │  │  ├─ authenticate.ts     (BARU: login/logout via cookies API)
│  │  │  │  └─ guard.ts            (BARU: requireUser/requireRole)
│  │  │  ├─ rbac/**                (salin)
│  │  │  ├─ validation/**          (salin)
│  │  │  ├─ services/**            (salin; sesuaikan import)
│  │  │  └─ export/**              (salin)
│  │  └─ components/
│  │     ├─ ui/        (Button, Input, Field, Select, Modal, Card, Badge, Alert, Toast, Tabs, Table, Pagination, EmptyState, Spinner, ConfirmDialog)
│  │     ├─ layout/    (AppShell, Sidebar, Topbar, NotificationBell, UserMenu)
│  │     ├─ charts/    (ChartCanvas.svelte, CashFlowChart.svelte, PortfolioChart.svelte)
│  │     ├─ dashboard/**
│  │     ├─ projects/**
│  │     ├─ finance/**
│  │     └─ admin/**
│  └─ routes/
│     ├─ +layout.server.ts         (kirim user dari locals)
│     ├─ +layout.svelte            (ToastProvider; AppShell bila user login)
│     ├─ +error.svelte
│     ├─ +page.server.ts           (dashboard portfolio)
│     ├─ +page.svelte
│     ├─ login/
│     │  ├─ +page.server.ts        (actions: login, demoLogin)
│     │  └─ +page.svelte
│     ├─ daftar-proyek/
│     │  ├─ +page.server.ts
│     │  └─ +page.svelte
│     ├─ projects/[id]/
│     │  ├─ +layout.server.ts      (cek akses proyek, kirim user+project+role)
│     │  ├─ +layout.svelte         (header proyek + tab)
│     │  ├─ +page.server.ts        (load detail + actions bila perlu)
│     │  └─ +page.svelte
│     ├─ finance/
│     │  ├─ po/
│     │  │  ├─ +page.server.ts
│     │  │  ├─ +page.svelte
│     │  │  └─ export/+server.ts
│     │  └─ tagihan/
│     │     ├─ +page.server.ts
│     │     ├─ +page.svelte
│     │     └─ export/+server.ts
│     ├─ admin/
│     │  ├─ users/{+page.server.ts,+page.svelte}
│     │  └─ activity-logs/{+page.server.ts,+page.svelte}
│     └─ api/
│     │  ├─ auth/{login,logout,me,password}/+server.ts
│     │  ├─ users/+server.ts
│     │  ├─ projects/+server.ts
│     │  ├─ projects/[id]/+server.ts
│     │  ├─ projects/[id]/cashflow/+server.ts
│     │  ├─ projects/[id]/cashflow/snapshots/[snapshotId]/+server.ts
│     │  ├─ projects/[id]/contracts/+server.ts
│     │  ├─ projects/[id]/contracts/[contractId]/+server.ts
│     │  ├─ projects/[id]/billings/+server.ts
│     │  ├─ projects/[id]/procurement/+server.ts
│     │  ├─ projects/[id]/procurement/split/+server.ts
│     │  ├─ projects/[id]/procurement/budget/[budgetItemId]/+server.ts
│     │  ├─ projects/[id]/procurement/[poId]/+server.ts
│     │  ├─ projects/[id]/procurement/[poId]/terms/+server.ts
│     │  ├─ projects/[id]/members/+server.ts
│     │  ├─ projects/[id]/members/[memberId]/+server.ts
│     │  ├─ projects/[id]/activity/+server.ts
│     │  ├─ projects/[id]/audit-logs/+server.ts
│     │  ├─ projects/[id]/export/+server.ts
│     │  ├─ portfolio/+server.ts
│     │  ├─ finance/po/+server.ts
│     │  ├─ finance/po/export/+server.ts
│     │  ├─ finance/po/terms/[termId]/+server.ts
│     │  ├─ finance/tagihan/+server.ts
│     │  ├─ finance/tagihan/export/+server.ts
│     │  ├─ notifications/+server.ts
│     │  ├─ notifications/sync/+server.ts
│     │  ├─ notifications/read-all/+server.ts
│     │  ├─ notifications/[id]/read/+server.ts
│     │  ├─ admin/users/+server.ts
│     │  ├─ admin/users/[userId]/+server.ts
│     │  ├─ admin/users/[userId]/reset-password/+server.ts
│     │  ├─ admin/activity-logs/+server.ts
│     │  └─ cron/overdue-reminders/+server.ts
```

### 2.4 Tabel pemetaan API lama → SvelteKit

Setiap file lama `src/app/api/<path>/route.ts` → `src/routes/api/<path>/+server.ts`.
Method (`GET/POST/PUT/PATCH/DELETE`) diubah menjadi `export const GET: RequestHandler`, dst.
Di dalam handler lama yang memanggil `getCurrentUser()`/`requireAuth()`/`requireRole(...)`:
- ganti dengan `const user = requireUser(event.locals);` dan `requireRole(user, [...])` / `assertProjectAccess(...)` dari `$lib/server/rbac` (salin dari lama).
- ambil `params` dari `event.params`, query dari `event.url.searchParams`, body dari `readJsonBody(event.request)`.
- header respons file export: `return new Response(buffer, { headers: { 'content-type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'content-disposition': `attachment; filename="..."` } })`.

Daftar file wajib (semua dari glob lama):

```
api/auth/{login,logout,me,password}/route.ts
api/users/route.ts
api/projects/route.ts
api/projects/[id]/route.ts
api/projects/[id]/cashflow/route.ts
api/projects/[id]/cashflow/snapshots/[snapshotId]/route.ts
api/projects/[id]/contracts/route.ts
api/projects/[id]/contracts/[contractId]/route.ts
api/projects/[id]/billings/route.ts
api/projects/[id]/procurement/route.ts
api/projects/[id]/procurement/split/route.ts
api/projects/[id]/procurement/budget/[budgetItemId]/route.ts
api/projects/[id]/procurement/[poId]/route.ts
api/projects/[id]/procurement/[poId]/terms/route.ts
api/projects/[id]/members/route.ts
api/projects/[id]/members/[memberId]/route.ts
api/projects/[id]/activity/route.ts
api/projects/[id]/audit-logs/route.ts
api/projects/[id]/export/route.ts
api/portfolio/route.ts
api/finance/po/route.ts
api/finance/po/export/route.ts
api/finance/po/terms/[termId]/route.ts
api/finance/tagihan/route.ts
api/finance/tagihan/export/route.ts
api/notifications/route.ts
api/notifications/sync/route.ts
api/notifications/read-all/route.ts
api/notifications/[id]/read/route.ts
api/admin/users/route.ts
api/admin/users/[userId]/route.ts
api/admin/users/[userId]/reset-password/route.ts
api/admin/activity-logs/route.ts
api/cron/overdue-reminders/route.ts
```

### 2.5 Aturan bisnis kritis (WAJIB dipertahankan; salin perilaku service lama)

- **Proyek:** 1 Master = 1 proyek. `/` = portofolio, `/projects/[id]` = detail. Divisi A–E.
- **PB vs PO:** 1 `MaterialBudgetItem` → 1..n `PurchaseOrderItem`. `pbBudgetValue` dihitung sekali; `variance = pbBudgetValue − SUM(poValue)`.
- **Cash Out (sumber tunggal `PoPaymentTerm`):**
  - `mosTargetDate` hanya label, tidak menurunkan jadwal apa pun.
  - Wajib ≥1 termin (maks 20), 1 PO. `SUM(amount) === poValue`; selisih pembulatan dibebankan ke termin akhir; `poValue` terkunci saat ada termin aktif.
  - Tanggal efektif: `BELUM_BAYAR`→`plannedDate`; `GIRO_BEREDAR`→`giroDueDate`; `LUNAS`→`paidDate` (fallback `giroDueDate`).
  - Transisi GIRO: `serahkan-giro` (→GIRO_BEREDAR, wajib giroNumber+giroDueDate), `cairkan-giro` (→LUNAS); non-giro/null: `bayar` (→LUNAS). Aksi salah → `409`. `batalkan` giro → kembali `TRANSFER`.
  - `CashOutSchedule` lama diabaikan kecuali snapshot lama.
- **Cash In:** `delta = kum_ini − kum_lalu`; bruto = `delta × contractValue`; neto = bruto − DP proporsional (dp%) − retensi (retention%); plan = neto + DP awal; realisasi = neto saja. Kumulatif 0–100%, tanpa approval.
- **Saldo:** awal 0. Proyeksi = In Plan − (Out Plan belum lunas + Realisasi). Realisasi = In Real − Out Real. Termin tanpa tanggal diabaikan.
- **Snapshot:** tutup periode mengunci progres/tagihan/termin `LUNAS`; aksi saat terkunci → `409`; render payload lama apa adanya (jangan hitung ulang).
- **Notifikasi:** termin terlambat ≥14 hari WIB, `cycle = floor(hariTerlambat/14)` → KEUANGAN; tagihan ≥2 hari → PIC_PROYEK. Idempoten via unique constraint. Cron `/api/cron/overdue-reminders` + fallback sync 1×/hari.
- **RBAC (ringkas):** `ADMIN` semua; `DIREKSI` read-only + export (+ buka periode darurat); `PIC_PROYEK`/`PM_PROYEK` ubah `mosTargetDate` + akses proyek tempat jadi anggota; `PURCHASING` pengadaan/PO/termin; `KEUANGAN` progres/bayar/giro/tagihan/snapshot. Non-global: cek `ProjectMember`. Tegakkan di API/server, bukan hanya UI.
- **Audit:** semua mutasi → `ActivityLog` (userId, action CREATE/UPDATE/DELETE, entityName, entityId, oldValue, newValue, ipAddress). Gunakan helper audit lama (`$lib/server/rbac/audit.ts`).
- **Menu khusus:** `/finance/po` untuk `ADMIN,DIREKSI,KEUANGAN,PURCHASING`; `/finance/tagihan` untuk `ADMIN,DIREKSI,KEUANGAN,PIC_PROYEK`; `/admin/users` & `/admin/activity-logs` hanya `ADMIN`.

---

## 3. SCHEMA DATABASE

### 3.1 Sumber kebenaran

**Salin verbatim:**
```
<repo>/prisma/schema.prisma      → svelte/prisma/schema.prisma
<repo>/prisma/migrations/        → svelte/prisma/migrations/   (semua isi termasuk migration_lock.toml)
<repo>/prisma/seed.ts            → svelte/prisma/seed.ts
```
Perintah (dari `svelte/`, PowerShell):
```powershell
New-Item -ItemType Directory -Force prisma | Out-Null
Copy-Item ..\prisma\schema.prisma prisma\schema.prisma
Copy-Item ..\prisma\migrations prisma\migrations -Recurse
Copy-Item ..\prisma\seed.ts prisma\seed.ts
```
**JANGAN edit schema.** Jangan buat migration baru kecuali benar-benar diminta.

### 3.2 Daftar lengkap enum & model (untuk verifikasi)

**Enum (9):**
- `SystemRole`: `ADMIN`, `DIREKSI`, `PIC_PROYEK`, `PM_PROYEK`, `PURCHASING`, `KEUANGAN`
- `ProjectStatus`: `PERENCANAAN`, `AKTIF`, `DITUNDA`, `SELESAI`, `ARSIP`
- `ContractType`: `UTAMA`, `ADDENDUM`
- `PaymentType`: `DP`, `PELUNASAN`
- `ActivityAction`: `CREATE`, `UPDATE`, `DELETE`
- `PoPaymentMethod`: `TRANSFER`, `GIRO`, `CASH`
- `PoPaymentTermStatus`: `BELUM_BAYAR`, `GIRO_BEREDAR`, `LUNAS`
- `BillingMethod`: `PROGRES_BULANAN`, `TERMIN_MILESTONE`
- `ContractBillingStatus`: `DRAFT`, `DIAJUKAN`, `LUNAS`

**Model (16) dan relasi/constraint utama:**

| Model (`@@map`) | Field kunci | Unique / Index / Relasi |
|---|---|---|
| `User` (`users`) | `id` cuid, `username` unique, `email?` unique, `name`, `passwordHash`, `role` (default `PIC_PROYEK`), `isActive` (default true), timestamps | relasi ke memberships, activityLogs, snapshots, periodReopens, notifications |
| `Project` (`projects`) | `id`, `code` unique, `name`, `location?`, `ownerName?`, `status`, `startDate?` Date, `cashFlowStartYear/StartMonth/EndYear/EndMonth` Int, timestamps | index `[status]` |
| `ProjectMember` (`project_members`) | `id`, `projectId`, `userId`, `projectRole?` SystemRole, `createdAt` | unique `[projectId,userId]`; cascade ke Project & User |
| `Contract` (`contracts`) | `id`, `projectId`, `type`, `name`, `contractValue` Decimal(18,2), `dpPercentage` Decimal(5,2) default 20, `retentionPercentage` Decimal(5,2) default 5, `dpPaymentYear?`, `dpPaymentMonth?`, `signedDate?`, `sortOrder`, `billingMethod`, `billingTopDays` default 30, `retentionPeriodMonths?`, timestamps | unique `[projectId,type,name]`; cascade Project |
| `MonthlyProgressPlan` (`monthly_progress_plans`) | `id`, `contractId`, `periodYear`, `periodMonth`, `cumulativeProgress` Decimal(7,4), timestamps | unique `[contractId,periodYear,periodMonth]`; cascade |
| `MonthlyProgressRealization` (`monthly_progress_realizations`) | sama seperti plan (terpisah agar realisasi bisa dicatat pada bulan tanpa rencana) | unique `[contractId,periodYear,periodMonth]`; cascade |
| `ContractBilling` (`contract_billings`) | `id`, `contractId`, `periodYear`, `periodMonth`, `invoiceNumber`, `submittedDate`, `dueDate`, `paidDate?`, `amountNetto` Decimal(18,2), `billedProgressPct?` Decimal(7,4), `status` default `DIAJUKAN`, `notes?`, timestamps | index `[contractId,periodYear,periodMonth]`, `[status]`, `[dueDate]`; cascade |
| `Division` (`divisions`) | `id`, `projectId`, `code`, `name`, `sortOrder`, timestamps | unique `[projectId,code]`; cascade Project |
| `MaterialBudgetItem` (`material_budget_items`) | `id`, `projectId`, `divisionId`, `itemCode`, `description`, `specification?`, `pbBudgetValue` default 0, `pnValue?`, `sortOrder`, timestamps | unique `[projectId,itemCode]`; index `[divisionId]`; division onDelete Restrict; cascade Project |
| `PurchaseOrderItem` (`purchase_order_items`) | `id`, `budgetItemId`, `poNumber?`, `isForecast` default true, `brand?`, `supplierName?`, `poValue` Decimal(18,2), `mosTargetDate?`, timestamps | index `[budgetItemId]`, `[poNumber]`, `[mosTargetDate]`; cascade budgetItem |
| `PoPaymentTerm` (`po_payment_terms`) | `id`, `purchaseOrderItemId`, `sortOrder`, `label`, `percentage?` Decimal(7,4), `amount` Decimal(18,2), `plannedDate?`, `paymentMethod` default `TRANSFER`, `status` default `BELUM_BAYAR`, `giroNumber?`, `giroDueDate?`, `paidDate?`, `notes?`, timestamps | index `[purchaseOrderItemId,sortOrder]`, `[status]`, `[plannedDate]`, `[giroDueDate]`; cascade PO |
| `CashOutSchedule` (`cash_out_schedules`) | `id`, `purchaseOrderItemId`, `paymentType`, `dueDate?`, `periodYear`, `periodMonth`, `amount`, `isPaid` default false, `paidAt?`, timestamps | unique `[purchaseOrderItemId,paymentType]`; **arsip lama**, jangan dipakai untuk kalkulasi baru |
| `Notification` (`notifications`) | `id`, `userId`, `projectId`, `purchaseOrderId?`, `poPaymentTermId?`, `installmentType?`, `overdueCycle` default 0, `contractBillingId?`, `billingCycle?`, `title`, `message`, `dueDate`, `amount` Decimal(18,2), `isRead` default false, `createdAt` | unique `[userId,purchaseOrderId,installmentType,overdueCycle]`, `[userId,poPaymentTermId,overdueCycle]`, `[userId,contractBillingId,billingCycle]`; index `[userId,isRead]`, `[projectId]`, `[createdAt]` |
| `PeriodSnapshot` (`period_snapshots`) | `id`, `projectId`, `snapshotName`, `periodYear`, `periodMonth`, `payloadJson` Json, `createdById`, `createdAt` | unique `[projectId,snapshotName]`; index `[projectId,periodYear,periodMonth]`; createdBy Restrict |
| `PeriodReopen` (`period_reopens`) | `id`, `projectId`, `periodYear`, `periodMonth`, `reason`, `reopenedById`, `reopenedAt` | index `[projectId,periodYear,periodMonth]`; reopenedBy Restrict |
| `ActivityLog` (`activity_logs`) | `id`, `userId`, `action`, `entityName`, `entityId`, `oldValue?` Json, `newValue?` Json, `ipAddress?`, `createdAt` | lihat schema.prisma untuk index/relasi persis |

> Bila ada perbedaan antara tabel di atas dan file `prisma/schema.prisma`, **file schema yang benar**.

### 3.3 Prisma client (`src/lib/server/db.ts`)

Ganti implementasi lama dengan versi yang membaca env runtime SvelteKit:

```ts
import { PrismaClient } from '@prisma/client';
import type { Prisma } from '@prisma/client';
import { env } from '$env/dynamic/private';

const globalForPrisma = globalThis as unknown as { __f2mPrisma?: PrismaClient };

function createPrismaClient(): PrismaClient {
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL belum diatur. Salin .env.example menjadi .env.');
  }
  return new PrismaClient({
    datasourceUrl: env.DATABASE_URL,
    log: env.NODE_ENV === 'production' ? ['error'] : ['warn', 'error'],
  });
}

export const db: PrismaClient = globalForPrisma.__f2mPrisma ?? createPrismaClient();
if (env.NODE_ENV !== 'production') globalForPrisma.__f2mPrisma = db;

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
```

> Semua service lama memakai `import { db, withTransaction } from '../db'` / `'../db'`; karena struktur folder dipertahankan, import mereka tetap valid.
> `prisma/seed.ts` memakai `new PrismaClient()` sendiri dan dijalankan CLI (`tsx --env-file=.env` / `node prisma/seed.js` di container), bukan lewat `$env` SvelteKit.

---

## 4. AUTENTIKASI, SESI & RBAC

### 4.1 Desain

- Login **username + password** (username dinormalisasi: `trim().toLowerCase()`), password hash **bcryptjs** (cost dari `BCRYPT_COST`, 8–15, default 12).
- Pesan gagal login generik: `"Username atau password salah."`; selalu verifikasi password terhadap hash dummy bila user tidak ada (anti timing attack) — port dari `../src/server/auth/authenticate.ts` lama.
- Akun nonaktif: `"Akun Anda tidak aktif. Hubungi administrator."` (hanya setelah password benar).
- Sesi = **cookie bertanda tangan HMAC-SHA256** (`node:crypto`), base64url payload `{ sub, role, iat, exp }` + signature; nama cookie `f2m_session`; `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, `secure: COOKIE_SECURE === 'true'`, `maxAge` dari `AUTH_SESSION_TTL_HOURS` (default 8, clamp 1–720 jam).
- Secret dari `AUTH_SECRET` (wajib, minimal 16 karakter; gagal fast dengan pesan jelas).
- Setiap request di `hooks.server.ts`: verifikasi token → ambil ulang user dari DB (pastikan `isActive` dan role terbaru) → set `event.locals.user`; blokir route non-publik → redirect 303 ke `/login?next=...` untuk halaman, atau 401 JSON untuk `/api/**`.
- Route publik: `/login`, `/api/auth/login`, `/api/auth/logout`, `/api/cron/overdue-reminders`, aset statis.
- Login/logout memakai **form action** di `/login`; endpoint `/api/auth/login` & `/api/auth/logout` tetap disediakan tipis (memanggil fungsi yang sama) untuk kompatibilitas.
- CSRF dilindungi pengecekan origin bawaan SvelteKit untuk form action/`+server.ts` PUT/POST/PATCH/DELETE. Jangan matikan `checkOrigin`. Cookie `sameSite: 'lax'`.
- Ganti password sendiri: `POST /api/auth/password` (wajib password lama).
- Reset password user oleh ADMIN: `POST /api/admin/users/[userId]/reset-password`.

### 4.2 File & kode inti

**`src/lib/server/auth/token.ts`** (BARU):

```ts
import { createHmac, timingSafeEqual } from 'node:crypto';
import { env } from '$env/dynamic/private';

export const SESSION_COOKIE = 'f2m_session';

export interface SessionPayload {
  sub: string;
  role: string;
  iat: number;
  exp: number;
}

function getSecret(): string {
  const secret = env.AUTH_SECRET ?? '';
  if (secret.length < 16) {
    throw new Error('AUTH_SECRET wajib diisi minimal 16 karakter.');
  }
  return secret;
}

export function resolveSessionTtlSeconds(): number {
  const raw = Number.parseInt(env.AUTH_SESSION_TTL_HOURS ?? '8', 10);
  const hours = Number.isFinite(raw) && raw >= 1 && raw <= 720 ? raw : 8;
  return hours * 3600;
}

function sign(data: string): string {
  return createHmac('sha256', getSecret()).update(data).digest('base64url');
}

export function signSessionToken(
  user: { id: string; role: string },
  options?: { ttlSeconds?: number },
): { token: string; expiresAt: Date } {
  const now = Math.floor(Date.now() / 1000);
  const ttl = options?.ttlSeconds ?? resolveSessionTtlSeconds();
  const payload: SessionPayload = { sub: user.id, role: user.role, iat: now, exp: now + ttl };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const token = `${body}.${sign(body)}`;
  return { token, expiresAt: new Date((now + ttl) * 1000) };
}

export function verifySessionToken(token: string): SessionPayload | null {
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;

  const expected = Buffer.from(sign(body));
  const provided = Buffer.from(signature);
  if (expected.length !== provided.length || !timingSafeEqual(expected, provided)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as SessionPayload;
    if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return null;
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
```

**`src/lib/server/auth/password.ts`**: salin dari `../src/server/auth/password.ts` (bcryptjs; sesuaikan import bila perlu). Pastikan `BCRYPT_COST` di-clamp 8–15.

**`src/lib/server/auth/session.ts`** (BARU):

```ts
import type { Cookies } from '@sveltejs/kit';
import { SESSION_COOKIE, resolveSessionTtlSeconds, signSessionToken } from './token';

export function setSessionCookie(
  cookies: Cookies,
  user: { id: string; role: string },
): { token: string; expiresAt: Date } {
  const ttlSeconds = resolveSessionTtlSeconds();
  const { token, expiresAt } = signSessionToken(user, { ttlSeconds });
  cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.COOKIE_SECURE === 'true',
    path: '/',
    maxAge: ttlSeconds,
  });
  return { token, expiresAt };
}

export function clearSessionCookie(cookies: Cookies): void {
  cookies.delete(SESSION_COOKIE, { path: '/' });
}
```

**`src/lib/server/auth/authenticate.ts`** (BARU, logika sama dengan lama):

```ts
import type { Cookies } from '@sveltejs/kit';
import { db } from '../db';
import { UnauthorizedError } from '../errors';
import { verifyPassword } from './password';
import { clearSessionCookie, setSessionCookie } from './session';

export const GENERIC_LOGIN_ERROR = 'Username atau password salah.';
const DUMMY_PASSWORD_HASH = '$2b$10$lyLNVoGF/IG.TfRDxvQ6kOsLjXD29J2waOotxVvxtG/jaOC5tQMzy';

export interface LoginInput { username: string; password: string; }
export interface AuthUser {
  id: string; username: string; email: string | null; name: string; role: string;
}

export function normalizeUsername(username: string): string {
  return username.trim().toLowerCase();
}

export async function login(input: LoginInput, cookies: Cookies): Promise<{ user: AuthUser; expiresAt: Date }> {
  const username = normalizeUsername(input.username);
  const user = await db.user.findUnique({
    where: { username },
    select: { id: true, username: true, email: true, name: true, role: true, isActive: true, passwordHash: true },
  });

  if (!user) {
    await verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw new UnauthorizedError(GENERIC_LOGIN_ERROR);
  }
  const valid = await verifyPassword(input.password, user.passwordHash);
  if (!valid) throw new UnauthorizedError(GENERIC_LOGIN_ERROR);
  if (!user.isActive) throw new UnauthorizedError('Akun Anda tidak aktif. Hubungi administrator.');

  const { expiresAt } = setSessionCookie(cookies, { id: user.id, role: user.role });
  return {
    user: { id: user.id, username: user.username, email: user.email, name: user.name, role: user.role },
    expiresAt,
  };
}

export function logout(cookies: Cookies): void {
  clearSessionCookie(cookies);
}
```

**`src/lib/server/auth/guard.ts`** (BARU):

```ts
import { ForbiddenError, UnauthorizedError } from '../errors';
import type { AuthUser } from './authenticate';
import type { SystemRole } from '@prisma/client';

export function requireUser(locals: App.Locals): AuthUser {
  if (!locals.user) throw new UnauthorizedError('Sesi tidak valid atau telah kedaluwarsa.');
  return locals.user;
}

export function requireRole(user: AuthUser, roles: readonly SystemRole[]): void {
  if (!roles.includes(user.role as SystemRole)) {
    throw new ForbiddenError('Anda tidak memiliki akses untuk aksi ini.');
  }
}
```

**`src/app.d.ts`**:

```ts
import type { AuthUser } from '$lib/server/auth/authenticate';

declare global {
  namespace App {
    interface Locals { user: AuthUser | null; }
    interface PageData { user: AuthUser | null; }
    interface Error { code?: string; }
  }
}
export {};
```

**`src/hooks.server.ts`**:

```ts
import type { Handle, HandleServerError } from '@sveltejs/kit';
import { redirect, json } from '@sveltejs/kit';
import { SESSION_COOKIE, verifySessionToken } from '$lib/server/auth/token';
import { db } from '$lib/server/db';

const PUBLIC_PATHS = new Set(['/login', '/api/auth/login', '/api/auth/logout', '/api/cron/overdue-reminders']);
const PUBLIC_PREFIXES = ['/favicon', '/_app/', '/assets/'];

export const handle: Handle = async ({ event, resolve }) => {
  const { pathname } = event.url;

  if (PUBLIC_PREFIXES.some((p) => pathname.startsWith(p))) {
    return resolve(event);
  }

  const token = event.cookies.get(SESSION_COOKIE);
  let user: App.Locals['user'] = null;

  if (token) {
    const payload = verifySessionToken(token);
    if (payload) {
      const row = await db.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, username: true, email: true, name: true, role: true, isActive: true },
      });
      if (row?.isActive) {
        user = { id: row.id, username: row.username, email: row.email, name: row.name, role: row.role };
      }
    }
  }

  event.locals.user = user;

  const isPublic = PUBLIC_PATHS.has(pathname);
  const isApi = pathname.startsWith('/api/');

  if (!user && !isPublic) {
    if (isApi) {
      return json({ error: { code: 'UNAUTHORIZED', message: 'Sesi tidak valid atau telah kedaluwarsa.' } }, { status: 401 });
    }
    redirect(303, `/login?next=${encodeURIComponent(pathname + event.url.search)}`);
  }

  if (user && pathname === '/login') redirect(303, '/');

  const response = await resolve(event);
  if (isApi) response.headers.set('cache-control', 'no-store');
  return response;
};

export const handleError: HandleServerError = ({ error, status }) => {
  if (status !== 404) console.error('[svelte-server-error]', error);
  return status === 404
    ? { message: 'Halaman tidak ditemukan.' }
    : { message: 'Terjadi kesalahan pada server.' };
};
```

> Catatan: bila SvelteKit 3 mengubah nama/tipe hook, ikuti dokumentasi lokal `node_modules/@sveltejs/kit` dan catat perubahan. Konsep `handle`, `event.locals`, `event.cookies` di SvelteKit 3 tetap sama.

**`src/routes/login/+page.server.ts`**:

```ts
import { fail, redirect } from '@sveltejs/kit';
import { login } from '$lib/server/auth/authenticate';
import { loginSchema } from '$lib/server/validation';
import { resolveSafeNextPath } from '$lib/navigation';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ url }) => ({
  next: resolveSafeNextPath(url.searchParams.get('next')),
});

export const actions: Actions = {
  default: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const raw = {
      username: String(form.get('username') ?? ''),
      password: String(form.get('password') ?? ''),
    };

    const parsed = loginSchema.safeParse(raw);
    if (!parsed.success) {
      return fail(422, { username: raw.username, error: 'Username atau password salah.' });
    }

    let errorMessage: string | null = null;
    try {
      await login(parsed.data, cookies);
    } catch (err) {
      errorMessage = err instanceof Error ? err.message : 'Username atau password salah.';
    }
    if (errorMessage) return fail(401, { username: raw.username, error: errorMessage });

    redirect(303, resolveSafeNextPath(url.searchParams.get('next')));
  },
};
```

> `redirect()` harus di luar `try/catch` (redirect melempar respons, bukan error).

**`src/routes/login/+page.svelte`** (ringkas): form method POST, input `name="username"`, `name="password"`, `use:enhance` opsional; tampilkan `form?.error`; blokir tombol saat submitting; jika `dev` (`import { dev } from '$app/environment'`) tampilkan tombol demo login memanggil action `?/demo` (port `demo-accounts.ts` lama; kredensial demo hanya saat non-production).

**`src/routes/api/auth/logout/+server.ts`**:

```ts
import { json } from '@sveltejs/kit';
import { logout } from '$lib/server/auth/authenticate';
import { toErrorResponse } from '$lib/server/errors';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ cookies, locals }) => {
  try {
    logout(cookies);
    return json({ ok: true });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/auth/logout', method: 'POST', userId: locals.user?.id });
  }
};
```

### 4.3 Matriks RBAC & akses halaman

| Aksi / Halaman | ADMIN | DIREKSI | PIC_PROYEK | PM_PROYEK | PURCHASING | KEUANGAN |
|---|---|---|---|---|---|---|
| Lihat semua proyek / portfolio | ✅ | ✅ | hanya member | hanya member | hanya member | ikuti service lama |
| CRUD proyek / anggota | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Ubah `mosTargetDate` | ✅ | ❌ | ✅ (member) | ✅ (member) | ✅ | ❌ |
| Anggaran & PO/termin | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ |
| Progres, billing, bayar/giro, snapshot | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ |
| Buka periode darurat | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Export laporan | ✅ | ✅ | ✅ (proyeknya) | ✅ (proyeknya) | ✅ (finance PO) | ✅ |
| `/finance/po` | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ |
| `/finance/tagihan` | ✅ | ✅ | ✅ (proyeknya) | ❌ | ❌ | ✅ |
| `/admin/users`, `/admin/activity-logs` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Hapus tagihan | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

> Ikuti persis aturan visibilitas project di service lama (`projectService`, `rbac/permissions.ts`, `rbac/access.ts`); **jangan mengarang aturan baru**. Untuk endpoint non-global selalu panggil helper cek `ProjectMember` lama (cari dan pakai helper yang sudah ada).

### 4.4 Login security & demo

- Salin `resolveSafeNextPath` di `$lib/navigation.ts` lama agar `next` tidak bisa open redirect.
- `demo-accounts.ts` hanya boleh memberi login demo saat `NODE_ENV !== 'production'`. Jangan bocorkan password di bundle client (proses di server action).
- Rate limit / lockout login bila ada di kode lama (`loginSecurity.test.ts`): port apa adanya ke server. Minimal pertahankan test lama yang relevan.

---

## 5. MIGRASI DATABASE & SEED

### 5.1 Prasyarat

- PostgreSQL 16 (lokal atau container `db`).
- `.env` sudah berisi `DATABASE_URL`, `AUTH_SECRET`, dll (lihat `.env.example` Bagian 9.3).
- `prisma/schema.prisma` + `prisma/migrations/**` sudah disalin verbatim.

Migration lama yang ikut disalin (3 folder):
```
20261214063600_gelombang_1_init
20261214120000_username_auth_and_superadmin
20261215120000_period_reopen_governance
```

### 5.2 Skenario A — Database BARU (fresh install)

```powershell
# dari svelte/
npm install
npx prisma generate
npx prisma migrate deploy
npm run db:seed
```
Jangan pakai `migrate dev` untuk membuat migration baru karena migration sudah tersedia. `migrate deploy` menjalankan 3 migrasi berurutan sehingga schema sama persis dengan aplikasi lama.

### 5.3 Skenario B — Database LAMA yang sudah berisi data (production existing)

**WAJIB backup dulu:**
```powershell
pg_dump --format=custom --no-owner --no-privileges -h localhost -U f2m -d f2m_mos -f backup-f2m-mos.dump
```

Langkah setelah backup sukses:
```powershell
npx prisma migrate status
# Jika 3 migrasi sudah ada di schema tetapi belum tercatat:
npx prisma migrate resolve --applied 20261214063600_gelombang_1_init
npx prisma migrate resolve --applied 20261214120000_username_auth_and_superadmin
npx prisma migrate resolve --applied 20261215120000_period_reopen_governance
npx prisma migrate deploy
npx prisma migrate status   # harus "up to date"
```

**Jangan** menjalankan `migrate reset` atau `migrate dev` terhadap database berisi data.

Cek integritas (read-only):
```sql
SELECT count(*) FROM users;
SELECT count(*) FROM projects;
SELECT count(*) FROM contracts;
SELECT count(*) FROM po_payment_terms;
SELECT count(*) FROM contract_billings;
SELECT count(*) FROM activity_logs;
```
Bandingkan dengan database lama (harus sama).

### 5.4 Skenario C — Pindah data ke instance DB baru

```powershell
pg_dump --format=custom --no-owner --no-privileges -h <host_lama> -U <user> -d <db_lama> -f legacy.dump
createdb -h <host_baru> -U <user> f2m_mos_new
pg_restore --no-owner --no-privileges -h <host_baru> -U <user> -d f2m_mos_new legacy.dump
# lalu prisma migrate status / resolve seperti Skenario B bila perlu
```

### 5.5 Rollback

- Rollback aplikasi = deploy versi lama; schema kompatibel karena tidak ada perubahan schema di rewrite ini.
- Rollback DB = restore dump (`pg_restore --clean --if-exists ...`), hanya jika terjadi insiden.
- Jangan membuat migration destructive baru.

### 5.6 Seed

- `prisma/seed.ts` disalin dari lama; di proyek lama seed mengimpor `../src/core/engine/index`. Di svelte, engine ada di `src/lib/core/engine`, jadi **wajib ubah satu baris import di `svelte/prisma/seed.ts`**:
  ```ts
  // dari:
  from '../src/core/engine/index';
  // menjadi:
  from '../src/lib/core/engine/index';
  ```
- Script `package.json`: `"db:seed": "tsx --env-file=.env prisma/seed.ts"`.
- `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` (min 8), `ADMIN_RESET_PASSWORD` (default false; password hanya di-set saat akun dibuat atau jika flag true).
- `DEMO_ACCOUNT_PASSWORD` hanya untuk non-production.

---

## 6. DESAIN FRONTEND

### 6.1 Prinsip

- Bahasa UI **Indonesia baku** (label, tombol, error, empty state, konfirmasi).
- Angka finansial: `tabular-nums`, format rupiah Indonesia (`Intl.NumberFormat('id-ID')` via `$lib/format.ts`/`money.ts` lama); input uang memakai `decimal-input.ts` (jangan number input polos untuk nominal).
- Warna: dasar `slate`; aksi utama `indigo`; positif `emerald`; bahaya/defisit `rose`; peringatan `amber`; keuangan `violet`; pengadaan `sky`.
- Tidak ada dark mode (light-only).
- Layout responsif: desktop-first; sidebar jadi drawer di < lg; tabel & matriks scroll horizontal (`matrix-scroll`).
- State wajib: `loading`, `empty`, `error`, `forbidden`, `success` toast. Tombol submit punya loading guard (anti double-submit).
- Modal memakai `<dialog>` native (`showModal()`): fokus masuk saat buka, `Escape` menutup, klik backdrop menutup (kecuali submit), fokus kembali ke pemicu; gunakan `bind:this` + `onclose`.
- Aksesibilitas: `<label for>` untuk semua input; `aria-label` untuk tombol ikon; `role="alert"` untuk error; `:focus-visible` jangan dihapus.

### 6.2 Svelte 5 (runes) — aturan koding

- Gunakan `$state`, `$derived`, `$derived.by`, `$effect`, `$props`, `$bindable`. Jangan `export let`, `$:`, `on:click`.
- Event gaya baru: `onclick`, `onsubmit`, `oninput`.
- Snippet: `{#snippet name(args)}...{/snippet}` dan `{@render name(...)}`; children: `let { children }: Props = $props()`.
- Navigasi: `import { page } from '$app/state'`; `goto`, `invalidateAll`, `enhance` dari `$app/navigation`; `redirect`, `error`, `fail`, `json` dari `@sveltejs/kit`.
- Form: `<form method="POST" action="?/namaAction" use:enhance={...}>`; loading dari `form?.submitting` atau pending.
- Data dari load: `let { data } = $props()`.
- Jangan fetch di `$effect` untuk data awal halaman; gunakan `+page.server.ts` `load`. Fetch API hanya untuk refresh/mutasi interaktif.
- Jangan memakai `localStorage` untuk token sesi (sesi di cookie httpOnly).

### 6.3 Token desain (`src/app.css`)

```css
@import 'tailwindcss';

@theme {
  --font-sans: ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif;
  --font-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;

  --color-brand-50: var(--color-indigo-50);
  --color-brand-100: var(--color-indigo-100);
  --color-brand-500: var(--color-indigo-500);
  --color-brand-600: var(--color-indigo-600);
  --color-brand-700: var(--color-indigo-700);

  --radius-card: 0.875rem;
  --shadow-card: 0 1px 2px rgb(15 23 42 / 0.04), 0 8px 24px -12px rgb(15 23 42 / 0.12);
}

@layer base {
  html { color-scheme: light; scroll-behavior: smooth; }
  body { @apply bg-slate-50 text-slate-900 antialiased; font-family: var(--font-sans); }
  table { font-variant-numeric: tabular-nums; }
  ::selection { background-color: var(--color-indigo-100); }
  input[type='number']::-webkit-inner-spin-button,
  input[type='number']::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
  }
}

@keyframes f2m-toast-in {
  from { opacity: 0; transform: translateY(10px) scale(0.98); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}
```

Port utilitas & keyframes dari `../src/app/globals.css` yang relevan (`.matrix-scroll`, `.scroll-shadow`, `f2m-morph` untuk latar login). Hapus referensi font Next.

### 6.4 Shell aplikasi

`src/routes/+layout.server.ts`:
```ts
import type { LayoutServerLoad } from './$types';
export const load: LayoutServerLoad = async ({ locals }) => ({ user: locals.user });
```

`src/routes/+layout.svelte`:
```svelte
<script lang="ts">
  import '../app.css';
  import { page } from '$app/state';
  import ToastProvider from '$lib/components/ui/ToastProvider.svelte';
  import AppShell from '$lib/components/layout/AppShell.svelte';
  let { data, children } = $props();
  const isLogin = $derived(page.url.pathname === '/login');
</script>

<ToastProvider>
  {#if data.user && !isLogin}
    <AppShell user={data.user}>{@render children()}</AppShell>
  {:else}
    {@render children()}
  {/if}
</ToastProvider>
```

`AppShell`:
- Sidebar kiri (~250px; drawer di < lg): logo/judul "F2M — Schedule MOS & Cash Flow"; menu dari `$lib/app-navigation.ts` (port lama): Dashboard `/`, Daftar Proyek `/daftar-proyek`, Semua PO `/finance/po`, Semua Tagihan `/finance/tagihan`, Pengguna `/admin/users`, Log Aktivitas `/admin/activity-logs`; filter role; sorot aktif dengan `aria-current="page"`.
- Topbar: judul halaman/proyek, tombol notifikasi (bell + jumlah belum baca; panel daftar notifikasi; tandai dibaca satu/semua; sync), badge role, nama user + menu (ganti password, keluar).
- Logout: form POST ke `/api/auth/logout` lalu `goto('/login')` (atau form action di layout).
- Fallback sync notifikasi 1×/hari: panggil `/api/notifications/sync` sekali per hari (throttle server-side atau penanda tanggal di browser). Jangan buat duplikat (unique constraint DB).

### 6.5 Komponen UI wajib (`src/lib/components/ui/`)

| Komponen | Props minimal | Perilaku |
|---|---|---|
| `Button.svelte` | `variant: primary/outline/ghost/danger`, `size: sm/md`, `type` default `"button"`, `loading`, `disabled`, `children`, `onclick` | saat `loading` disabled + spinner |
| `Input.svelte` | `label`, `value` (bindable), `error`, `hint`, `type`, `name`, `required`, `disabled`, `placeholder` | error di bawah, `aria-invalid` |
| `Field.svelte` | label + children snippet + error | wrapper form |
| `Select.svelte` | `label`, `options {value,label}[]`, bindable `value` | opsi kosong "Pilih..." bila perlu |
| `Textarea.svelte` | seperti Input | — |
| `Card.svelte` | `title?`, `subtitle?`, `actions?` snippet, `children` | container putih rounded border shadow-card |
| `Badge.svelte` | `tone: slate/emerald/rose/amber/sky/violet/indigo` | pill label |
| `Alert.svelte` | `tone: info/success/warning/danger`, `title?`, `children` | `role="alert"` untuk danger |
| `Modal.svelte` | `open` (bindable), `title`, `onclose?`, `children`, `footer?` snippet | `<dialog>` native; fokus; Escape; backdrop |
| `ConfirmDialog.svelte` | `open`, `title`, `message`, `confirmLabel`, `tone`, `loading`, `onconfirm`, `oncancel` | konfirmasi aksi destruktif |
| `Toast.svelte` + `ToastProvider.svelte` + `toast.svelte.ts` | `toast.success/error/info` | auto-dismiss 4s, `aria-live="polite"` |
| `Tabs.svelte` | `tabs {id,label,disabled?}[]`, bindable `active` | accessib`role="tablist"`; state di query `?tab=` bila di halaman proyek |
| `DataTable.svelte` | `columns`, `rows`, `emptyMessage`, `loading` | header sticky, scroll horizontal `.matrix-scroll`, sel kustom via snippet; `tabular-nums` |
| `EmptyState.svelte` | `title`, `description?`, `action?` snippet | — |
| `Spinner.svelte` | `size?`, `label?` | — |
| `NumberInput.svelte` | `label`, bindable string `value`, `suffix?`, `error?` | `inputmode="decimal"`, helper `decimal-input.ts`; jangan `type=number` untuk uang |

Ikon: SVG inline sederhana (boleh menyalin path dari `lucide-react` lama sebagai SVG murni). Jangan install `lucide-react`.

### 6.6 Halaman & tata letak

**A. `/login`**
- Latar gradien indigo lembut + bentuk organik (`f2m-morph`, hormati reduced-motion).
- Kartu tengah: judul "Masuk", subjudul aplikasi, input Username, Password, tombol "Masuk" (loading), alert error.
- Non-production: bagian "Akun Demo" berisi tombol per role (ADMIN/DIREKSI/PIC/PM/PURCHASING/KEUANGAN) memanggil action demo; tidak tampil di production.
- Sukses → redirect `next` aman atau `/`.

**B. `/` — Dashboard Portfolio**
- Judul "Portfolio Dashboard" + ringkasan jumlah proyek aktif.
- KPI cards (dari service lama): Total Kontrak, Total Cash In Plan/Realisasi, Total Cash Out Plan/Realisasi, Saldo Proyeksi, jumlah proyek per status, alert defisit rose bila ada.
- Grafik cash flow portofolio (line/area in vs out vs saldo kumulatif) via chart.js; data dari DTO engine lama (`portfolioCashFlow`), jangan hitung ulang di client.
- Matriks cash flow portofolio per bulan (sticky kiri, scroll horizontal; defisit merah muda; saldo negatif merah).
- Daftar proyek ringkas (kode, nama, status badge, progres, saldo akhir) link ke `/projects/[id]`, tombol "Daftar Proyek".
- Panel notifikasi (bell) di topbar.

**C. `/daftar-proyek`**
- Header + tombol "Tambah Proyek" (ADMIN) → modal form (kode, nama, lokasi, owner, status, startDate, rentang cash flow tahun/bulan mulai–selesai).
- Tabel proyek: kode, nama, status badge, lokasi, rentang cash flow, jumlah kontrak, aksi Lihat/Edit (ADMIN)/Hapus (ADMIN, konfirmasi).
- Filter status & pencarian.
- Mutasi via `/api/projects`.

**D. `/projects/[id]` — Detail Proyek**
- `+layout.server.ts`: cek akses proyek (global role atau `ProjectMember`; jika tidak berhak → `error(403, 'Anda tidak memiliki akses ke proyek ini.')`), kirim `{ user, project, access }`.
- Header: kode, nama, status badge, lokasi, owner, rentang cash flow; tombol Export Excel proyek (blob fetch).
- Tab (`?tab=`): **Ringkasan & MOS**, **Kontrak & Progres**, **Pengadaan**, **Cash Flow**, **Tagihan**, **Anggota** (ADMIN), **Aktivitas/Audit**. Default Ringkasan.
- **Ringkasan & MOS**: KPI proyek (nilai kontrak, progres rencana/realisasi terkini, cash in/out, saldo), ringkasan arah proyek, grafik & matriks cash flow proyek (tanpa saldo akhir di grafik proyek — aturan AGENTS), daftar PO + `mosTargetDate` editable (role berhak), alert tanggal.
- **Kontrak & Progres**: tabel kontrak (UTAMA/ADDENDUM, nama, nilai, DP%, retensi%, metode billing, TOP, signedDate); modal tambah/edit/hapus; sub-tabel progres bulanan plan vs realisasi per kontrak (input kumulatif 0–100%, desimal, validasi zod; terkunci bila periode tertutup → pesan 409).
- **Pengadaan**: pilih divisi A–E; tabel item anggaran (kode, deskripsi, spesifikasi, PB, PN, total PO, variance PB−PO berwarna); aksi tambah/edit item; per item daftar PO (badge Forecast/Actual, poNumber, supplier, brand, poValue, mosTargetDate); split/tambah PO; modal termin pembayaran PO (1..20 baris: label, %, nominal, plannedDate, metode; total = poValue; tampilkan selisih live); aksi status termin: "Serahkan Giro", "Cairkan Giro", "Bayar", "Batalkan Giro" sesuai transisi; error 409 via toast/alert.
- **Cash Flow**: matriks bulanan kolom: bulan, Cash In Plan, Cash In Real, Cash Out Plan (belum lunas), Cash Out Real, Nett, Saldo kumulatif; baris total; highlight defisit. Snapshot periode: tombol "Tutup Periode" (KEUANGAN/ADMIN) → modal nama snapshot + tahun/bulan; daftar snapshot (nama, periode, dibuat oleh, tanggal) aksi "Lihat" (render payload lama apa adanya, read-only) dan "Buka Kembali Periode" (ADMIN/DIREKSI, wajib alasan) → `PeriodReopen`.
- **Tagihan**: tabel `ContractBilling` per kontrak/bulan: invoiceNumber, periode, submittedDate, dueDate, amountNetto, billedProgressPct, status badge (DRAFT/DIAJUKAN/LUNAS/OVERDUE tampilan), paidDate, notes; modal tambah/edit/ubah status/tandai lunas; hapus hanya ADMIN; terkunci bila periode tertutup.
- **Anggota** (ADMIN): daftar member + role proyek, tambah user, ubah projectRole, hapus.
- **Aktivitas/Audit**: tabel log (waktu, user, aksi, entitas, ringkasan perubahan) filter rentang tanggal & entitas; pagination sederhana.

**E. `/finance/po`** (ADMIN, DIREKSI, KEUANGAN, PURCHASING)
- Judul "Semua PO" + toggle "Per PO" / "Per Termin" (`$lib/roles.ts`).
- Filter: proyek, status (FORECAST/LUNAS/OVERDUE/JATUH_TEMPO/SEBAGIAN/BELUM_DIBAYAR), metode, rentang tanggal jatuh tempo, pencarian supplier/nomor PO.
- KPI cards ringkas.
- Tabel per PO atau per termin (DTO `financePoService` lama); aksi inline termin: bayar / serahkan giro / cairkan giro / batalkan giro (modal giroNumber+giroDueDate, konfirmasi).
- Tombol "Export Excel" (blob fetch `/api/finance/po/export` + query filter aktif).

**F. `/finance/tagihan`** (ADMIN, DIREKSI, KEUANGAN, PIC_PROYEK — PIC hanya proyek member, service lama memfilter)
- Filter status (SEMUA/DRAFT/DIAJUKAN/OVERDUE/LUNAS), proyek, rentang dueDate, pencarian invoice.
- KPI; tabel tagihan lintas proyek; aksi ubah status / tandai lunas (paidDate), edit nominal/catatan, export Excel.

**G. `/admin/users`** (ADMIN)
- Tabel user: username, email, nama, role badge, aktif/nonaktif, keanggotaan proyek, aksi edit / reset password / nonaktifkan.
- Modal tambah user (username, email, name, role, password, isActive), edit (tanpa password), reset password.
- Lindungi aturan `userRules.ts`/`userService.ts` lama (mis. ADMIN aktif terakhir tidak boleh dihapus/dinonaktifkan/diturunkan).
- Mutasi via `/api/admin/users**`; toast sukses/gagal.

**H. `/admin/activity-logs`** (ADMIN)
- Tabel audit global: waktu, user, action, entityName, entityId, perubahan, IP; filter user, aksi, entitas, rentang tanggal; pagination.

### 6.7 Grafik & tabel matriks

- `ChartCanvas.svelte`: props `type: 'line' | 'bar'`, `labels: string[]`, `datasets: {label:string; data:number[]; color?:string; fill?:boolean}[]`, `options?`; `<canvas bind:this={canvas}>`; buat `new Chart(ctx, config)` di `$effect` saat canvas siap & data berubah; destroy di cleanup; jangan SSR chart.
- Warna: In plan `indigo`, In real `emerald`, Out plan `amber`, Out real `rose`, saldo `slate`.
- Nilai grafik sebagai `number` (konversi tampilan); perhitungan tetap di engine.
- Matriks: kolom pertama sticky (`position: sticky; left: 0; z-index`) latar putih; `.matrix-scroll`; baris total; `aria-label`; negatif berwarna rose.

### 6.8 Export Excel

- Tombol memanggil `fetch(url, { credentials: 'include' })` → cek `res.ok` (jika gagal baca JSON error) → `res.blob()` → object URL → `<a download>` → `revokeObjectURL`.
- Endpoint memakai exporter lama di `$lib/server/export/**` + `Content-Disposition: attachment; filename="<nama>.xlsx"`.

---

## 7. PORTING SERVER LAYER (DETAIL MEKANIS)

### 7.1 Perintah penyalinan & rewrite alias

Dari `svelte/` (PowerShell):

```powershell
New-Item -ItemType Directory -Force src\lib\core, src\lib\server | Out-Null
Copy-Item ..\src\core\engine src\lib\core\engine -Recurse -Force
Copy-Item ..\src\server\services src\lib\server\services -Recurse -Force
Copy-Item ..\src\server\validation src\lib\server\validation -Recurse -Force
Copy-Item ..\src\server\rbac src\lib\server\rbac -Recurse -Force
Copy-Item ..\src\server\export src\lib\server\export -Recurse -Force
Copy-Item ..\src\server\serializers.ts src\lib\server\serializers.ts -Force
Copy-Item ..\src\server\errors.ts src\lib\server\errors.ts -Force
Copy-Item ..\src\server\index.ts src\lib\server\index.ts -Force
Copy-Item ..\src\lib\* src\lib\ -Exclude api.test.ts -Recurse -Force
```

Lalu perbaiki import alias `@/` bila ada:
```powershell
Get-ChildItem src\lib -Recurse -Include *.ts,*.svelte |
  ForEach-Object {
    (Get-Content $_.FullName -Raw) -replace "@/server/", "`$lib/server/" -replace "@/core/", "`$lib/core/" -replace "@/lib/", "`$lib/" -replace "@/components/", "`$lib/components/" |
      Set-Content $_.FullName -NoNewline
  }
```
> Cek `rg "@/` di `src/`. Sisa import `@/...` harus 0.

**Jangan salin:** `src/server/auth/**` (kecuali `password.ts`), test yang mengimpor Next/React. Test server murni (`userRules.test.ts`, `reminderService.test.ts`, test validation/rbac) boleh disalin dan sesuaikan path bila perlu.

`errors.ts`: hapus `import { NextResponse } from 'next/server'`, ganti `toErrorResponse` menjadi:

```ts
export function toErrorResponse(error: unknown, context?: ErrorLogContext): Response {
  const normalized = normalizeError(error, context); // sesuaikan nama helper sesuai isi file lama
  return Response.json(normalized.body, {
    status: normalized.status,
    headers: { 'cache-control': 'no-store' },
  });
}
```
Pertahankan `logRouteError`, pemetaan error (P2002/P2003→409, P2025→404, zod/TypeError→422, lain→500 + `console.error('[api-error]')`), dan format `{ error: { code, message, details? } }`.

`src/lib/server/auth.ts`:
```ts
export * from './auth/authenticate';
export * from './auth/guard';
export * from './auth/password';
export * from './auth/session';
export * from './auth/token';
```
`src/lib/server/index.ts` mengekspor services/validation/rbac + auth baru (jangan yang lama).

### 7.2 Helper request JSON (`src/lib/server/http.ts`, BARU)

```ts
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
```
> Sesuaikan dengan signature `ValidationError` lama (satu argumen pesan atau lebih).

### 7.3 Pola konversi route API lama → `+server.ts`

```ts
import { json } from '@sveltejs/kit';
import { requireUser } from '$lib/server/auth/guard';
import { toErrorResponse } from '$lib/server/errors';
import { readJsonBody } from '$lib/server/http';
import { someService } from '$lib/server/services';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async (event) => {
  let userId: string | undefined;
  try {
    const user = requireUser(event.locals);
    userId = user.id;
    const body = await readJsonBody(event.request);
    const result = await someService(user, body);
    return json(result, { status: 201 });
  } catch (error) {
    return toErrorResponse(error, { route: '/api/...', method: 'POST', userId });
  }
};
```
- `GET`: `event.params`, `event.url.searchParams`, `requireUser(event.locals)`.
- Export file: `return new Response(buffer, { headers: { 'content-type': '...', 'content-disposition': 'attachment; filename="..."' } })`.

**Cron `/api/cron/overdue-reminders/+server.ts`:**
- Ambil `x-cron-secret` / `Authorization: Bearer`; bandingkan timing-safe dengan `CRON_SECRET`.
- Bila tidak cocok, izinkan hanya `event.locals.user?.role === 'ADMIN'`.
- Panggil `dispatchOverduePaymentReminders()` dan `dispatchBillingDueReminders()` dari service lama.
- `export const GET` & `export const POST`; kembalikan JSON ringkasan sama seperti lama.

### 7.4 Service & transaksi

- Jangan refactor logika service lama; cukup pastikan import valid & tipe compile.
- `process.env` di server-only boleh dipertahankan; untuk konfigurasi runtime container gunakan `$env/dynamic/private`.
- Semua fungsi yang dipakai route lama tetap diekspor dari `src/lib/server/services/index.ts`.
- IP untuk ActivityLog: `event.getClientAddress()` atau `getClientIp(event.request)`; teruskan ke service bila parameter `ipAddress` ada.

### 7.5 Test

- `npm test` wajib hijau untuk engine + test server murni.
- `vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  resolve: {
    alias: { $lib: fileURLToPath(new URL('./src/lib', import.meta.url)) },
  },
  test: {
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.ts'],
  },
});
```

---

## 8. DOCKERFILE (DIBUAT, BELUM DI-BUILD)

Buat `svelte/Dockerfile` **persis** seperti ini:

```dockerfile
# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Base: Node 22 Alpine + OpenSSL (dibutuhkan engine Prisma)
# SvelteKit 3 mensyaratkan Node >= 22.17
# ---------------------------------------------------------------------------
FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat openssl
WORKDIR /app

# ---------------------------------------------------------------------------
# Dependensi penuh (untuk build)
# ---------------------------------------------------------------------------
FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci

# ---------------------------------------------------------------------------
# Dependensi produksi (runtime: Prisma CLI untuk migrate, Prisma Client, dll.)
# ---------------------------------------------------------------------------
FROM base AS prod-deps
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---------------------------------------------------------------------------
# Build SvelteKit (adapter-node) + compile seeder TypeScript
# ---------------------------------------------------------------------------
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN ./node_modules/.bin/prisma generate
RUN npm run build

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
COPY --from=builder /app/public ./public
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
```

**Catatan:**
- `prisma` wajib di **dependencies** (ikut `npm ci --omit=dev`). `esbuild` di devDependencies (hanya builder). `tsx` hanya dev lokal.
- `prisma/seed.ts` sudah memakai import `../src/lib/core/engine/index`.
- `prisma generate` di runner butuh akses tulis; dilakukan sebelum `USER svelte`.
- Container butuh `DATABASE_URL` dari compose saat start.
- **Jangan jalankan build sekarang.**

`svelte/.dockerignore`:
```
node_modules
.svelte-kit
build
.env
.env.*
!.env.example
.git
.gitignore
npm-debug.log*
*.dump
docs
svelte
```

---

## 9. DOCKER COMPOSE (DIBUAT, BELUM DIJALANKAN)

### 9.1 `svelte/docker-compose.yml`

```yaml
services:
  db:
    image: postgres:16-alpine
    container_name: f2m-mos-db-svelte
    restart: unless-stopped
    environment:
      POSTGRES_USER: ${POSTGRES_USER:?POSTGRES_USER wajib diisi di .env}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?POSTGRES_PASSWORD wajib diisi di .env}
      POSTGRES_DB: ${POSTGRES_DB:?POSTGRES_DB wajib diisi di .env}
    volumes:
      - db_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${POSTGRES_USER} -d ${POSTGRES_DB}"]
      interval: 10s
      timeout: 5s
      retries: 5
      start_period: 10s
    ports:
      - "${DB_PORT:-5432}:5432"

  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: f2m-mos-app-svelte
    restart: unless-stopped
    depends_on:
      db:
        condition: service_healthy
    env_file:
      - .env
    environment:
      NODE_ENV: production
      HOST: 0.0.0.0
      PORT: 3000
      DATABASE_URL: postgresql://${POSTGRES_USER:?POSTGRES_USER wajib diisi}:${POSTGRES_PASSWORD:?POSTGRES_PASSWORD wajib diisi}@db:5432/${POSTGRES_DB:?POSTGRES_DB wajib diisi}?schema=public
      # ORIGIN wajib untuk adapter-node: origin publik yang diakses browser.
      ORIGIN: ${APP_ORIGIN:-http://localhost:3000}
      AUTH_SECRET: ${AUTH_SECRET:?AUTH_SECRET wajib diisi (minimal 16 karakter)}
      ADMIN_PASSWORD: ${ADMIN_PASSWORD:?ADMIN_PASSWORD wajib diisi (minimal 8 karakter)}
      BODY_SIZE_LIMIT: ${BODY_SIZE_LIMIT:-5M}
    ports:
      - "${APP_PORT:-3000}:3000"

volumes:
  db_data:
    driver: local
```

**Catatan adapter-node:**
- `ORIGIN` harus sama dengan origin yang diakses browser (skema + host + port, tanpa slash akhir). Salah `ORIGIN` → form action POST ditolak 403.
- Di belakang reverse proxy HTTPS, set `ORIGIN=https://domain` atau pakai `PROTOCOL_HEADER`/`HOST_HEADER`/`ADDRESS_HEADER`/`XFF_DEPTH` sesuai dokumentasi adapter-node.
- `BODY_SIZE_LIMIT` default 512K; diset 5M.

### 9.2 Perintah yang nanti dijalankan USER (JANGAN dijalankan agent)

```bash
cd svelte
cp .env.example .env      # lalu isi secret
docker compose build
docker compose up -d
docker compose ps
docker compose logs -f app
```

### 9.3 `svelte/.env.example`

```dotenv
# PostgreSQL
POSTGRES_USER=f2m
POSTGRES_PASSWORD=f2malkonusa
POSTGRES_DB=f2m_mos
DB_PORT=5432
DATABASE_URL="postgresql://f2m:f2malkonusa@localhost:5432/f2m_mos?schema=public"

# Aplikasi
APP_PORT=3000
APP_ORIGIN=http://localhost:3000
BODY_SIZE_LIMIT=5M

# Auth & keamanan
AUTH_SECRET=ganti-dengan-secret-acak-minimal-16-karakter
AUTH_SESSION_TTL_HOURS=8
COOKIE_SECURE=false
BCRYPT_COST=12

# Cron pengingat jatuh tempo
CRON_SECRET=ganti-dengan-secret-cron-acak

# Seed
DEMO_ACCOUNT_PASSWORD=
ADMIN_USERNAME=admin
ADMIN_EMAIL=admin@f2m.co.id
ADMIN_NAME=Administrator Sistem
ADMIN_PASSWORD=ganti-dengan-password-admin-kuat
ADMIN_RESET_PASSWORD=false
```

`BCRYPT_COST` valid 8–15 (default 12). `ADMIN_PASSWORD` min 8.

---

## 10. RENCANA KERJA BERTAHAP (URUTAN WAJIB)

> Setiap fase: selesaikan → jalankan pemeriksaan → laporkan → lanjut. **Jangan jalankan Docker.**

### Fase 0 — Scaffold & konfigurasi
Buat: `package.json`, `svelte.config.js`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`, `src/app.html`, `src/app.d.ts`, `src/app.css`, `.gitignore`, `.env.example`, `.dockerignore`, `public/favicon.ico` (salin dari `../public/favicon.ico` bila ada).
- `svelte.config.js`:
```js
import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

const config = {
  preprocess: vitePreprocess(),
  kit: {
    adapter: adapter({ out: 'build' }),
    alias: { $lib: 'src/lib' },
  },
};
export default config;
```
- `vite.config.ts`:
```ts
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';
export default defineConfig({ plugins: [tailwindcss(), sveltekit()] });
```
- `tsconfig.json`: extend `.svelte-kit/tsconfig.json`, `strict: true`, `moduleResolution: 'bundler'`, paths `$lib/*` → `./src/lib/*` (ikuti generated).
- `package.json`:
  - dependencies: `@prisma/client` 6.19.3, `prisma` 6.19.3, `bcryptjs`, `date-fns`, `decimal.js`, `exceljs`, `chart.js`, `zod`.
  - devDependencies: `@sveltejs/adapter-node`, `@sveltejs/kit`, `@sveltejs/vite-plugin-svelte`, `svelte`, `vite`, `@tailwindcss/vite`, `tailwindcss`, `typescript`, `svelte-check`, `vitest`, `tsx`, `esbuild`, `@types/node`.
  - scripts: `dev`, `build`, `preview`, `start: node build`, `prepare: svelte-kit sync || echo ''`, `check: svelte-kit sync && svelte-check --tsconfig ./tsconfig.json`, `test: vitest run`, `db:generate`, `db:migrate: prisma migrate dev`, `db:deploy: prisma migrate deploy`, `db:seed: tsx --env-file=.env prisma/seed.ts`, `db:studio: prisma studio`.
- Jalankan `npm install` (boleh; bukan Docker).
- **Lulus:** `npm run check` tidak error fatal; `npm run build` sukses dengan placeholder.

### Fase 1 — Engine murni
- Salin `src/lib/core/engine/**` + tests.
- **Lulus:** `npm test` semua test engine hijau. Jangan ubah file engine.

### Fase 2 — Database
- Salin schema, migrations, seed (ubah 1 import seed ke `../src/lib/core/engine/index`).
- `npx prisma generate`; `npx prisma validate`.
- **Lulus:** validasi schema sukses; tipe tidak error. Jangan migrate bila DB belum tersedia.

### Fase 3 — Server layer (tanpa route)
- Salin services, validation, rbac, export, serializers, errors (adaptasi), db.ts baru, http.ts baru, auth baru, auth.ts aggregator, test server murni.
- **Lulus:** `npx tsc --noEmit`/`npm run check` tanpa error di `src/lib/server/**`; `npm test` hijau.

### Fase 4 — Hooks + API routes
- Tulis `hooks.server.ts`, `src/routes/api/**/+server.ts` lengkap sesuai tabel 2.4; port tiap route lama 1:1.
- **Lulus:** `npm run check` tanpa error tipe; daftar route cocok; `npm test` hijau.

### Fase 5 — Desain & komponen UI
- `app.css` token, layout server/root layout, ToastProvider + toast store, semua komponen `ui/*`, AppShell/sidebar/topbar/notification bell/user menu.
- **Lulus:** `npm run check`; halaman `/login` & `/` placeholder tampil saat `npm run dev` (matikan lagi setelah cek manual).

### Fase 6 — Halaman
Urutan: `/login` → `/` → `/daftar-proyek` → `/projects/[id]` (semua tab) → `/finance/po` → `/finance/tagihan` → `/admin/users` → `/admin/activity-logs` → `+error.svelte`.
- Port seluruh fitur komponen React lama; semua halaman punya state loading/empty/error/forbidden; role guard di server; label Indonesia.
- **Lulus:** `npm run check` bersih.

### Fase 7 — Notifikasi, cron, export
- Bell notifikasi, tandai dibaca, read-all, sync, cron; export Excel proyek/PO/tagihan.
- **Lulus:** `npm test` hijau; logika cron menolak tanpa secret/sesi admin dan menerima dengan secret benar (uji unit/logika, bukan Docker).

### Fase 8 — Docker files
- Tulis `Dockerfile`, `docker-compose.yml`, `.dockerignore` sesuai Bagian 8–9. **Jangan build/jalankan.**

### Fase 9 — Verifikasi akhir & dokumentasi
- Jalankan `npm run check`, `npm test`, `npm run build` (lokal; **bukan** Docker).
- Buat `svelte/README.md`: cara dev lokal, migrate, seed, env, catatan Docker belum di-build.
- Laporkan file dibuat/disalin/diubah, hasil check/test/build, hal belum diverifikasi, penyimpangan dokumen.

---

## 11. CHECKLIST AKHIR (SELF-REVIEW SEBELUM SELESAI)

- [ ] Tidak ada file di luar `svelte/` yang diubah.
- [ ] Tidak ada perintah Docker yang dijalankan.
- [ ] `.env` tidak ada/tidak ter-commit; hanya `.env.example`; tidak ada secret hardcoded.
- [ ] `prisma/schema.prisma` + 3 migrasi identik dengan sumber; tidak ada migration baru.
- [ ] Engine disalin verbatim; semua test engine lulus.
- [ ] Semua service lama ter-port; tidak ada logika bisnis ditulis ulang tanpa alasan.
- [ ] Semua endpoint API lama ada padanannya (tabel 2.4).
- [ ] `hooks.server.ts` melindungi semua route non-publik; API 401 JSON; halaman redirect ke `/login?next=`.
- [ ] `requireRole`/cek `ProjectMember` ditegakkan di server (403), bukan hanya menyembunyikan tombol.
- [ ] Cookie sesi `httpOnly`, `sameSite=lax`, `secure` dari env, TTL dari env.
- [ ] Tidak ada impor `$lib/server/**` di `.svelte`/`+page.ts`; tidak ada `react`/`next` di dependensi atau source.
- [ ] Uang memakai `decimal.js`; tidak ada aritmetika `number` untuk uang.
- [ ] UI Bahasa Indonesia; state loading/empty/error/forbidden ada; modal fokus benar; tombol loading-guard.
- [ ] `Dockerfile` memakai `node:22-alpine`, adapter-node `build`, `prisma migrate deploy` + seed saat startup, user non-root.
- [ ] `docker-compose.yml` memakai `ORIGIN`, healthcheck DB, volume, env wajib `:?`.
- [ ] `npm run check`, `npm test`, `npm run build` lulus (catat bila tidak bisa dijalankan).
- [ ] `svelte/README.md` diperbarui.

---

## 12. LAMPIRAN

### 12.1 Perintah dev lokal (nanti, untuk user)
```powershell
cd svelte
npm install
# siapkan PostgreSQL & .env (DATABASE_URL)
npx prisma generate
npx prisma migrate deploy
npm run db:seed
npm run dev
```

### 12.2 Referensi file lama yang jadi acuan wajib
- `../AGENTS.md` — aturan bisnis & RBAC.
- `../docs/dokumentasi_blueprint_software_schedule_mos_dan_cash_flow_f2m.md` — blueprint.
- `../docs/PO_PAYMENT_TERMS.md`, `../docs/BILLING_CASH_IN_TAB.md`, `../docs/FINANCE_SEMUA_PO.md`, `../docs/FINANCE_SEMUA_TAGIHAN.md`, `../docs/PAYMENT_REMINDER_NOTIFICATIONS.md`, `../docs/PORTFOLIO_CASH_FLOW.md`, `../docs/PROJECT_CASH_FLOW_CHART.md`, `../docs/PROJECT_DIRECTION_SUMMARY.md` — baca saat mengerjakan tab terkait.
- `../prisma/schema.prisma` — sumber kebenaran DB.
- `../src/server/services/**` — sumber kebenaran logika bisnis.
- `../src/core/engine/**` — sumber kebenaran kalkulasi.
- `../src/app/**` + `../src/components/**` — referensi UX/fitur.
- `../Dockerfile`, `../docker-compose.yml` — referensi pola container.

### 12.3 Kamus singkat
- **MOS**: tanggal target material tiba di lokasi (label).
- **PB / PN**: nilai anggaran pembelian / penawaran.
- **PO**: Purchase Order.
- **Termin**: angsuran pembayaran PO (`PoPaymentTerm`).
- **GIRO**: bilyet giro mundur; status `GIRO_BEREDAR` sebelum `LUNAS`.
- **Snapshot**: arsip immutable tutup periode.
- **TOP**: term of payment (hari jatuh tempo tagihan).
- **DP / Retensi**: uang muka / jaminan yang ditahan owner (persentase di kontrak).

---

*Dokumen ini adalah satu-satunya spesifikasi rewrite. Bila ada hal yang tidak diatur di sini, ikuti kode lama dan tanyakan sebelum mengarang aturan baru.*

# UI/UX Specification — F2M Schedule MOS & Cash Flow

**Versi:** 1.0  
**Tanggal:** 30 Desember 2026  
**Status:** Baseline lengkap untuk seluruh halaman, komponen, dialog, state, RBAC, aksesibilitas, responsif, dan panduan handoff ke AI agent lain.  
**Sumber kebenaran implementasi saat ini:** `src/app/`, `src/components/ui/`, `src/components/layout/`, `src/components/dashboard/`, `src/components/projects/`, `src/components/finance/`, `src/components/admin/`, `src/lib/roles.ts`, `src/lib/app-navigation.ts`, `src/lib/format.ts`, `src/app/globals.css`.

> Dokumen ini sengaja ditulis sebagai **spesifikasi produk + sistem desain + instruksi kerja**. Jika dibaca AI agent di project lain, agent wajib memakai skill `ui-ux-pro-max` untuk memvalidasi pemilihan style, palet, tipografi, pola interaksi, dan checklist UX, lalu mengadaptasi nama domain, route, role, dan istilah bisnis project tersebut. Jangan menyalin buta warna, route, atau logika bisnis bila berbeda.

---

## 0. Cara Memakai Dokumen Ini (untuk AI Agent)

### 0.1 Urutan kerja wajib

1. **Baca dokumen ini sampai selesai** sebelum menulis kode UI.
2. **Aktifkan skill `ui-ux-pro-max`** dan gunakan pencarian skill untuk:
   - memilih style/ar·sitektur visual yang sesuai (untuk F2M: _clean enterprise dashboard / financial workspace_),
   - memvalidasi palet warna, pasangan font, spacing, dan komponen,
   - memeriksa UX guidelines (form, table, modal, feedback, responsive, aksesibilitas).
3. **Pahami domain & role** project target. Ganti istilah contoh (proyek, PB, PO, termin, MOS, cash flow) bila domain berbeda, tetapi pertahankan pola informasinya.
4. **Bangun fondasi dulu:** token desain → komponen UI primitif → shell/aplikasi (header, sidebar, toast) → halaman.
5. **Implementasikan setiap halaman lengkap dengan state:** loading, kosong, error, sukses, terlarang/read-only, dan (bila relevan) terkunci.
6. **Verifikasi:** unit/component test untuk tombol, modal, RBAC nav, toast; typecheck; build; cek manual keyboard, fokus, dan pembaca layar.

### 0.2 Prinsip adaptasi ke project lain

- **Pertahankan:** hierarki visual, konsistensi komponen, RBAC-driven UI, navigasi yang dapat diciutkan, tabel keuangan yang dapat digeser horizontal, dialog aksesibel, toast, helper banner, empty state, format angka Indonesia, status badge.
- **Adaptasi:** nama brand, palet aksen, route, label role, istilah finansial, aturan bisnis, jumlah kolom, dan modul.
- **Jangan:** membuat halaman tanpa state kosong/error, membuat tombol tanpa loading guard, memakai `number` untuk perhitungan uang, menaruh logika bisnis di UI, atau membuat modal tanpa fokus/Escape.
- **Jika target project tidak memakai Next.js/Prisma:** port pola UI/UX-nya, bukan detail implementasi framework-nya.

### 0.3 Definition of Done UI (ringkas)

- [ ] Semua route dan tab dalam dokumen ini ada (atau dipetakan setara).
- [ ] Semua role melihat menu dan aksi sesuai matriks RBAC.
- [ ] Semua form memakai `Field` + label + error per-field + disabled saat submit + loading guard.
- [ ] Semua tombol default `type="button"`; tombol submit eksplisit `type="submit"`.
- [ ] Semua dialog memakai komponen Modal dengan judul, Escape, fokus awal, dan restore fokus.
- [ ] Semua daftar/tabel punya: header, empty state, error state, overflow horizontal, format angka `tabular-nums`.
- [ ] Semua aksi mutasi memberi feedback toast sukses/gagal.
- [ ] Responsif di ≥ `md` (desktop) dan `< md` (mobile): sidebar menjadi drawer, tabel bisa digeser.
- [ ] Aksesibilitas: skip link, kontras, label, `aria-current`, `role="tab"`, `aria-live`/`role="alert"` untuk feedback penting, dukungan `prefers-reduced-motion`.
- [ ] Teks UI berbahasa Indonesia baku; error selalu informatif dan tidak kosong.
- [ ] Uang/persen/kalkulasi memakai presisi desimal (`decimal.js`) di engine, bukan `number`; tampilan memakai formatter Indonesia.

---

## 1. Konteks Produk

**Nama aplikasi:** F2M — Schedule MOS & Cash Flow  
**Tagline:** Project Cash Flow Management  
**Jenis:** Aplikasi web internal multi-proyek untuk jadwal MOS, pengadaan (PB → PO → termin), cash flow bulanan, penagihan kontrak, dan tutup periode.

### 1.1 Persona & Role Global

| Role         | Label UI      | Deskripsi singkat                                               | Akses utama                                                                              |
| ------------ | ------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ADMIN`      | Administrator | Akses penuh seluruh proyek dan konfigurasi sistem.              | Semua halaman; kelola user, anggota proyek, kontrak, hapus tagihan, buka periode, audit. |
| `DIREKSI`    | Direksi       | Akses baca (read-only) seluruh proyek dan laporan.              | Semua data proyek; export; buka kembali periode (read-only selain itu).                  |
| `PIC_PROYEK` | PIC Proyek    | Mengubah tanggal MOS pada proyek yang ditugaskan.               | Proyek yang menjadi anggota; notifikasi; Semua Tagihan (proyek sendiri).                 |
| `PM_PROYEK`  | PM Proyek     | Setara PIC Proyek untuk perubahan MOS.                          | Proyek yang menjadi anggota.                                                             |
| `PURCHASING` | Purchasing    | Mengelola pengadaan, termin pembayaran PO, nilai anggaran.      | Proyek yang menjadi anggota; Semua PO.                                                   |
| `KEUANGAN`   | Keuangan      | Mengelola progres rencana, verifikasi bayar, tagihan, snapshot. | Proyek yang menjadi anggota; Semua PO; Semua Tagihan; notifikasi.                        |

**Role efektif di workspace proyek:** `projectMember.projectRole ?? user.role`. Role efektif inilah yang menentukan tombol/aksi yang tampil dan boleh dilakukan di dalam workspace proyek.

**Visibilitas proyek:** `ADMIN` dan `DIREKSI` dapat mengakses semua proyek. Role lain wajib anggota proyek (atau punya penugasan yang setara). Halaman finance lintas proyek punya allowlist role sendiri.

### 1.2 Matriks Wewenang UI

| Aksi                                  | ADMIN | DIREKSI | PIC/PM              | PURCHASING          | KEUANGAN            |
| ------------------------------------- | ----- | ------- | ------------------- | ------------------- | ------------------- |
| Lihat Portfolio & Daftar Proyek       | ✅    | ✅      | ✅ (proyek sendiri) | ✅ (proyek sendiri) | ✅ (proyek sendiri) |
| Tambah Proyek Baru                    | ✅    | —       | —                   | —                   | —                   |
| Edit Identitas Proyek                 | ✅    | —       | —                   | —                   | —                   |
| Tambah/Ubah/Hapus Kontrak             | ✅    | —       | —                   | —                   | —                   |
| Kelola Anggota Proyek                 | ✅    | —       | —                   | —                   | —                   |
| Edit Target MOS                       | ✅    | —       | ✅                  | —                   | —                   |
| Kelola Item Anggaran (PB) & PO        | ✅    | —       | —                   | ✅                  | —                   |
| Kelola Termin Pembayaran PO           | ✅    | —       | —                   | ✅                  | ✅                  |
| Isi Progres Rencana                   | ✅    | —       | —                   | —                   | ✅                  |
| Aksi Status Termin (bayar/giro/batal) | ✅    | —       | —                   | —                   | ✅                  |
| Ajukan Tagihan                        | ✅    | —       | —                   | —                   | ✅                  |
| Catat Pembayaran Tagihan              | ✅    | —       | —                   | —                   | ✅                  |
| Hapus Tagihan                         | ✅    | —       | —                   | —                   | —                   |
| Buat Snapshot Tutup Periode           | ✅    | —       | —                   | —                   | ✅                  |
| Buka Kembali Periode                  | ✅    | ✅      | —                   | —                   | —                   |
| Lihat Activity Log / Audit            | ✅    | —       | —                   | —                   | —                   |
| Kelola Anggota (Admin)                | ✅    | —       | —                   | —                   | —                   |

> Aksi yang tidak diizinkan sebaiknya **tidak ditampilkan** atau ditampilkan sebagai teks penjelas read-only; server tetap menolak dengan `403` jika dipaksa. Halaman terlarang menampilkan `Alert` bahaya + tombol kembali ke portfolio.

---

## 2. Prinsip Desain & Gaya Visual

1. **Clarity above density, density above decoration.** Data finansial banyak, tetapi hierarki harus jelas: judul halaman → KPI → filter → tabel/matriks → detail.
2. **Aksi utama menonjol, aksi destruktif jelas.** Tombol primer indigo; hapus/batal memakai varian `danger` atau `ghost` merah; aksi sekunder `outline`.
3. **RBAC terlihat.** Badge role, badge "Peran:", badge status, dan tombol yang hanya muncul untuk role berwenang.
4. **State harus selalu terlihat.** Defisit merah, terkunci (snapshot) abu-abu/ikon kunci, overdue merah, lunas hijau, forecast biru.
5. **Panduan bertahap.** Setiap tab workspace memiliki `HelperBanner` berisi judul langkah, deskripsi, dan 3 langkah ringkas.
6. **Bahasa Indonesia baku.** Semua label, pesan error, empty state, dan konfirmasi menggunakan bahasa Indonesia yang sopan dan actionable.
7. **Aksesibel sejak awal.** Fokus terlihat (`focus-visible:outline`), modal mengelola fokus, tabel punya header semantik, grafik punya label alternatif.
8. **Cepat dan hemat gerak.** Animasi ringan (150–300 ms), hormati `prefers-reduced-motion`.
9. **Responsif nyata.** Tabel lebar memakai scroll horizontal dengan bayangan tepi; sidebar desktop dapat diciutkan; mobile memakai drawer.

---

## 3. Design System

### 3.1 Token Warna

Palet dasar Tailwind CSS (light-only; `color-scheme: light`).

| Semua token           | Nilai                                                                                                                   | Pemakaian                                                |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| Background halaman    | `slate-50`                                                                                                              | `body`, AppShell                                         |
| Permukaan / Card      | `white`                                                                                                                 | Card, modal, table, sidebar, header                      |
| Border                | `slate-200` (utama), `slate-300` (input/kuat)                                                                           | Card, divider, input                                     |
| Teks utama            | `slate-900`                                                                                                             | Heading, angka utama                                     |
| Teks sekunder         | `slate-600`                                                                                                             | Deskripsi, hint, metadata                                |
| Teks redup            | `slate-400` / `slate-500`                                                                                               | Placeholder, caption                                     |
| Primary / brand       | `indigo-600` (hover `indigo-700`, bg `indigo-50`, text `indigo-700`/`indigo-900`)                                       | Tombol primer, link, active nav, tab aktif, accent chart |
| Sukses / positif      | `emerald-600` / `emerald-700`, bg `emerald-50`/`100`, border `emerald-300`                                              | Cash In, lunas, CQ=0, toast sukses                       |
| Bahaya / negatif      | `rose-600` / `rose-700`, bg `rose-50`/`100`, border `rose-300`                                                          | Cash Out, defisit, overdue, hapus, error                 |
| Peringatan            | `amber-600` / `amber-700`, bg `amber-50`/`100`, border `amber-300`                                                      | Warning, selisih, forecast, perhatian                    |
| Info                  | `sky-600` / `sky-800`, bg `sky-50`/`100`, border `sky-300`                                                              | Alert info, PAYLOAD, badge info                          |
| Aksen sekunder        | `violet-600` / `violet-100`/`800`, `teal`, `slate`                                                                      | Giro beredar, termin, multi-PO, role Keuangan            |
| Overlay modal         | `slate-950/55` + `backdrop-blur-sm`                                                                                     | Backdrop modal                                           |
| Overlay drawer mobile | `slate-900/40`                                                                                                          | Backdrop sidebar mobile                                  |
| Chart netral          | grid `#e2e8f0`, Cash In `#10b981`, Cash Out `#fb7185`/`rose-400`, saldo proyeksi `#4f46e5`, saldo realisasi `slate-500` | Grafik portfolio & proyek                                |

**Aturan warna:**

- **Hijau = uang masuk / lunas / aman**, **merah = uang keluar / defisit / error / overdue**, **indigo = saldo proyeksi / aksi utama**, **abu = realisasi/netral/terkunci**.
- Jangan mengandalkan warna saja: sertakan ikon (mis. `TriangleAlert`) atau teks (`Defisit`, `Lunas`, `Overdue`).
- Maksimal satu tombol primer per area aksi utama.

### 3.2 Tipografi

| Elemen            | Ukuran & bobot                                                                     | Catatan                                                        |
| ----------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Font utama        | Geist Sans (`--font-geist-sans`)                                                   | Fallback system sans                                           |
| Font angka/kode   | Geist Mono untuk kode proyek/PO/item; `tabular-nums` untuk seluruh angka finansial | `table { font-variant-numeric: tabular-nums }`, utility `.num` |
| Judul halaman     | `text-2xl font-semibold tracking-tight text-slate-900`                             | Satu `h1` per halaman                                          |
| Judul kartu/modal | `text-base`–`text-lg font-semibold tracking-tight`                                 | CardHeader mengeluarkan `h2`                                   |
| Label KPI         | `text-xs font-semibold uppercase tracking-wide text-slate-600`                     | Nilai: `text-2xl font-semibold`                                |
| Body              | `text-sm` / `text-sm leading-relaxed`                                              | Maksimal kenyamanan baca                                       |
| Caption/metadata  | `text-xs text-slate-600`                                                           | Hint, subjudul tabel                                           |
| Kode/badge kecil  | `font-mono text-xs`                                                                | Nomor PO, kode item, username                                  |

**Hierarki angka:** KPI → angka besar; sel tabel → `text-sm`, rata kanan untuk nominal; total footer → `font-semibold`; label kolom → `text-xs uppercase tracking-wide`.

### 3.3 Spacing, Radius, Shadow, Border

- Skala spacing Tailwind standar (kelipatan 0.25rem). Pola umum: `space-y-4` / `space-y-5` antar section; grid `gap-3` untuk KPI, `gap-4` untuk card layout.
- **Radius:** `rounded-lg` (tombol, input, nav item), `rounded-xl` (card, modal besar), `rounded-2xl` (modal), `rounded-full` (pill/avatar/dot).
- **Shadow:** `shadow-sm` untuk card/tombol outline; `shadow-xl`/`shadow-2xl` untuk dropdown/modal/drawer.
- **Border:** card `border border-slate-200`; card divisi `border-l-4` berwarna; card bergaris putus-putus `border-dashed border-slate-300 bg-slate-50` untuk empty state.
- **Container:** AppShell `max-w-[1440px]`, padding konten `px-4 py-5 sm:px-6 lg:px-8`.
- **Header:** tinggi efektif `~4rem`, sticky `top-0 z-40`, `bg-white/95 backdrop-blur`.
- **Sidebar desktop:** lebar `md:w-60` (240px), collapse `md:w-16` (64px); sticky di bawah header, tinggi `calc(100vh - 4rem)`.
- **Z-index:** header 40; modal 50; mobile sidebar 60; toast 70; dropdown notifikasi 50.

### 3.4 Breakpoint & Perilaku Responsif

| Breakpoint      | Perilaku utama                                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `< md` (<768px) | Sidebar desktop disembunyikan; tombol "Menu Navigasi" muncul; drawer off-canvas; header wrap; filter grid 1 kolom; KPI 1 kolom; tabel scroll horizontal; modal padding 4. |
| `sm` (≥640px)   | KPI 2 kolom; form 2 kolom; header menampilkan nama user (hidden di mobile); footer horizontal.                                                                            |
| `xl` (≥1280px)  | KPI portfolio 3 kolom; KPI workspace 4 kolom; layout master `xl:grid-cols-[1.4fr_1fr]`; closing `xl:grid-cols-[1fr_1.2fr]`; card detail 2 kolom.                          |
| Max width       | Konten utama 1440px, tetap di tengah.                                                                                                                                     |

### 3.5 Motion

- Transisi warna/efek tombol: `transition-colors duration-150`.
- Toast masuk: `f2m-toast-in` (180ms ease-out) translateY(10px)+scale(0.98).
- Blob morph login: 22–28s infinite; hanya dekoratif `aria-hidden`.
- Semua animasi/transisi dipangkas menjadi ~0.01ms saat `prefers-reduced-motion: reduce`.

### 3.6 Format Data & Angka

| Jenis                 | Fungsi                                              | Output contoh            |
| --------------------- | --------------------------------------------------- | ------------------------ |
| Rupiah ringkas        | `formatCurrency` (Intl `id-ID`, IDR, 0 desimal)     | `Rp 68.376.899.600`      |
| Rupiah presisi        | `formatCurrencyExact` (2 desimal)                   | `Rp 1.234,56`            |
| Desimal               | `formatDecimal` (0–2 desimal)                       | `12,5`                   |
| Persen                | `formatPercent` (0–2 desimal)                       | `20%`                    |
| Periode pendek        | `periodLabel(y,m)` → `MMM yy`                       | `Des 26`                 |
| Periode panjang       | `periodLabel(y,m,'long')`                           | `Desember 2026`          |
| Tanggal               | `formatDate` (`YYYY-MM-DD`, tanpa shift zona waktu) | `15 Des 2026`            |
| Tanggal+jam           | `formatDateTime`                                    | `15 Des 2026 • 14:32`    |
| Waktu Indonesia Barat | `formatDateTimeWib`                                 | `15 Des 2026, 14:32 WIB` |
| Nilai kosong          | `—`                                                 | untuk tanggal/angka null |

**Aturan input numerik:** angka tanpa pemisah ribuan, `inputMode="decimal"`, maksimal 2 desimal; nominal uang tidak boleh memakai `number` untuk kalkulasi — gunakan engine desimal yang sudah ada; UI hanya memformat string desimal.

---

## 4. Komponen UI (Spesifikasi)

Semua komponen berada di `src/components/ui/`. Gaya memakai `cn()` (clsx/tailwind-merge lokal).

### 4.1 Button

- **Varian:** `primary` (indigo), `secondary` (slate-900), `outline` (putih border slate-300), `ghost` (transparan), `danger` (rose-600), `success` (emerald-600).
- **Ukuran:** `sm` h-9 px-3 text-sm; `md` h-10 px-4 text-sm; `lg` h-11 px-5 text-base.
- **Wajib:** `type="button"` default (cegah submit tak sengaja). Untuk submit form tulis `type="submit"` eksplisit.
- **Loading:** prop `loading` menampilkan spinner dan menonaktifkan tombol (`aria-busy`). Semua handler async wajib punya guard `if (loading) return`.
- **Ikon:** `leadingIcon` ukuran `size-4` (kadang `size-3.5` di aksi tabel), posisi kiri.
- **Fokus:** `focus-visible:outline-2 outline-offset-2`.
- **State disabled:** `cursor-not-allowed opacity-70`; jangan hanya mengandalkan warna untuk makna.

### 4.2 Badge & Status Badge

- **Tone:** `neutral`, `success`, `warning`, `danger`, `info`, `violet`, `indigo`. Bentuk `rounded-md px-2 py-0.5 text-xs font-semibold ring-1 ring-inset`, opsional titik status `dot`.
- **`RoleBadge`:** menampilkan kode role global (`ADMIN`, `DIREKSI`, `PIC_PROYEK`, dll.) dengan warna konsisten: ADMIN indigo, DIREKSI amber, PIC success, PM info, PURCHASING info, KEUANGAN violet.
- **`PoStatusBadge`:** `FORECAST` = info + dot; `PO RESMI` = success + dot; opsional `SPLIT PO` = violet.
- **`ProjectStatusBadge`:** PERENCANAAN slate, AKTIF emerald, DITUNDA amber, SELESAI sky, ARSIP slate tua.
- Status pembayaran termin: `BELUM_BAYAR` ("Belum Bayar", neutral/warning), `GIRO_BEREDAR` ("Giro Beredar", violet/info), `LUNAS` ("Lunas", success), turunan `OVERDUE` ("Overdue", danger).
- Status tagihan: `DRAFT` ("Draft", neutral), `DIAJUKAN` ("Diajukan", warning/info), `OVERDUE` ("Overdue", danger + "Jatuh tempo"), `LUNAS` ("Lunas", success).

### 4.3 Card

- `Card`: `rounded-xl border border-slate-200 bg-white shadow-sm`.
- `CardHeader`: judul (`h2`), deskripsi opsional (`text-sm text-slate-600`), area `action` di kanan (badge/tombol), padding `px-4 py-4`/`pb-3`.
- `CardBody`: `px-4 py-4`, kadang `p-0` untuk tabel yang menempel tepi.
- Jangan menumpuk terlalu banyak card di dalam card tanpa alasan hierarki.

### 4.4 KpiCard

- Menampilkan label uppercase kecil, nilai besar (`num`), hint opsional, ikon opsional dalam kotak 8×8, dan garis aksen gradien atas.
- **Tone:** `default` (slate), `positive` (emerald), `negative` (rose), `warning` (amber), `info` (indigo).
- Dipakai di portfolio (6 KPI), procurement (4), billing (4), finance PO (5), finance tagihan (4), admin user (3), activity log (3).

### 4.5 Alert, EmptyState, HelperBanner

- **`Alert`:** tone `info` (sky), `success` (emerald), `warning` (amber), `danger` (rose); ikon sesuai tone; `role="alert"` untuk warning/danger, `role="status"` untuk info/success; judul tebal + isi. Dipakai untuk error form, peringatan likuiditas/defisit, info periode terkunci, batas snapshot, dsb.
- **`EmptyState`:** kotak dashed `rounded-xl border-slate-300 bg-slate-50 px-6 py-10 text-center`; judul `text-sm font-semibold`, deskripsi maksimal `max-w-md`, action opsional (tombol). Setiap tabel/kartu yang bisa kosong wajib punya empty state yang menjelaskan _mengapa kosong_ dan _apa langkah berikutnya_ (atau siapa yang harus menghubungi).
- **`HelperBanner`:** banner panduan dengan ikon lampu; tone `brand` (indigo) atau `neutral` (slate); judul, deskripsi, daftar langkah bernomor `1..n` grid responsif (`sm:grid-cols-2 xl:grid-cols-3`), opsional `action`. Dipakai di dashboard, tiap tab workspace, admin user.

### 4.6 Form: Field, Input, Select, Textarea

- **`Field`:** label (`text-sm font-medium text-slate-800`), tanda `*` rose untuk required, hint (`text-xs text-slate-600`), error (`text-xs font-semibold text-rose-700`). Bila `error` ada, hint disembunyikan. Otomatis menghubungkan `htmlFor`/`id` ke kontrol langsung.
- **Kontrol:** tinggi minimal `h-10`, `rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm`; fokus `border-indigo-500 ring-2 ring-indigo-200`; disabled `bg-slate-100 text-slate-600 cursor-not-allowed`.
- **Pola validasi:** error server `422` dipetakan ke field via `fieldErrorMessage(error, 'namaField')`; error global tampil sebagai `Alert` di atas form; jangan hapus input pengguna saat error.
- **Tanggal:** input `type="date"` (browser menyediakan date picker native; tidak ada library date-picker khusus).
- **Switch/checkbox:** checkbox/select native untuk status akun/role agar sederhana dan aksesibel.
- **Tombol form:** footer modal memakai `Batal` (outline, kiri) dan aksi utama (primary/danger, kanan); saat loading semua tombol tutup dinonaktifkan.

### 4.7 Modal

- Portal ke `body`; backdrop `fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-sm`, scroll body dikunci.
- Ukuran: `sm` max-w-md, `md` max-w-xl, `lg` max-w-3xl, `xl` max-w-5xl. Konten bisa scroll (`max-h-[70vh]`).
- Struktur: header judul + deskripsi + tombol "Tutup" (ghost, ikon X, `aria-label="Tutup dialog"`); body; footer action sticky di bawah border.
- **Aksesibilitas:** `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, fokus pindah ke dialog saat buka, Escape menutup (kecuali loading — handler cek loading di pemanggil), fokus kembali ke elemen pemicu saat tutup, klik backdrop tidak menutup (hanya tombol/Escape) untuk mencegah kehilangan data.
- **Aturan:** jangan buka modal baru di atas modal lain tanpa kebutuhan; judul harus spesifik; jangan pakai alert browser untuk error.

### 4.8 Toast

- Provider global di root layout. `toast(tone, message, options?)` / `notify`.
- Tone `success`, `danger`, `warning`, `info`; ikon; judul default per tone; pesan; tombol tutup.
- Posisi: fixed bawah-kanan di `sm+`, bawah-tengah di mobile; `z-[70]`; container `aria-label="Notifikasi aplikasi"`.
- Aksesibilitas: `role="alert"` + `aria-live="assertive"` untuk danger, `role="status"` + `aria-live="polite"` untuk lainnya.
- Durasi default: danger lebih lama dari sukses; toast bisa ditutup manual. Error kritis juga tetap ditampilkan inline di form/tabel.

### 4.9 ProgressBar

- Track `h-1.5 rounded-full bg-slate-100`; isi berwarna sesuai tone (`default`, `positive`, `warning`, `danger`, `info`), transisi lebar 300ms.
- Aksesibilitas: `role="progressbar"`, `aria-valuemin/max/now`, `aria-valuetext`, `aria-label`.
- Dipakai pada ringkasan progres (bila ada) dan visualisasi capaian.

### 4.10 Tabel & Matriks

- Selalu di dalam wrapper `overflow-x-auto`; matriks memakai `.matrix-scroll` (scroll + bayangan tepi + scrollbar kustom 11px) dan `max-h-[560px]` untuk scroll vertikal.
- Header sticky (`sticky top-0 z-20/30 bg-slate-100`) untuk matriks; kolom pertama sticky (`.sticky-col`) pada matriks lebar; header kolom `text-xs font-bold uppercase tracking-wide text-slate-700`.
- Baris zebra: `odd:bg-white even:bg-slate-50/60`, hover `hover:bg-indigo-50/40` (atau `hover:bg-slate-50`).
- Angka rata kanan + `tabular-nums`; label kiri. Kosong pada sel matriks ditampilkan `—`.
- Footer total memakai latar berbeda (`bg-slate-100`, `border-t-2`), kolom total ditebalkan.
- Setiap tabel data wajib punya `caption` `sr-only` bila tabel matriks kompleks; header `<th scope="col">`; tombol aksi di kolom kanan `text-right`.
- **Matriks cash flow:** baris "Cumulative Cash Balance" memakai sel merah `deficit-cell` (bg rose-100, teks rose-800, inset border rose-300, bold) untuk bulan defisit; badge "Defisit" + ikon peringatan.
- **Tabel realisasi:** label "Realisasi" perlu dibedakan jelas dari rencana (lihat halaman Cash Flow).

### 4.11 Grafik (Recharts)

- `ResponsiveContainer`; `ComposedChart` dengan `CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false}`.
- Sumbu Y memformat angka ringkas: `≥1 M` → `x,x M`, `≥1 jt` → `x jt`, selain itu angka.
- Legend bulat kecil; tooltip kustom menampilkan nama seri + `formatCurrency`.
- Setiap grafik punya `role="img"` + `aria-label` deskriptif (jumlah bulan, status defisit); state kosong `role="status"` bertuliskan "Belum ada data ...".
- Warna seri konsisten:
  - Portfolio: Cash In emerald, Cash Out rose, Saldo Proyeksi indigo, Saldo Realisasi slate.
  - Proyek: Cash In rencana/realisasi, Cash Out rencana/realisasi, saldo kumulatif; progres kumulatif kurva-S.
  - Billing: Rencana Tagihan `#10b981`, Siap Tagih `#6ee7b7`, Diajukan `#f59e0b`, Cair `#4f46e5`.
- Card grafik punya tombol toggle tampilkan/sembunyikan grafik (mis. "Tampilkan Grafik"/"Sembunyikan Grafik") untuk menghemat ruang; default bisa terbuka/tertutup sesuai komponen.

### 4.12 Pola Loading & Refresh

- Navigasi/aksi async: tombol `loading`, data lama tetap tampil bila refresh (tidak blank), atau pesan "Memuat ..." di area terbatas.
- Notifikasi: "Memuat notifikasi…" di dropdown.
- Snapshot viewer: "Memuat payload snapshot…".
- Tidak ada skeleton global khusus; gunakan teks loading/disabled state yang jelas. Untuk project baru, skeleton opsional selama konsisten.

---

## 5. App Shell & Navigasi

### 5.1 Layout

`AppShell` membungkus semua halaman setelah login (kecuali `/login`):

1. **Skip link** `"Lewati ke konten utama"` (sr-only, muncul saat fokus) → `#konten-utama`.
2. **AppHeader** sticky di atas.
3. **Container** `max-w-[1440px] flex`:
   - **Sidebar** (desktop) / drawer mobile.
   - **Main** `id="konten-utama"` padding responsif.
4. **Footer** putih border atas: kiri `© {tahun} F2M — Project Cash Flow Management`; kanan `Seluruh nominal dihitung dengan presisi desimal (CQ = 0).`

### 5.2 AppHeader

- Kiri: link ke `/` berisi logo kotak gradien indigo (`F2M`) + dua baris teks: **Schedule MOS & Cash Flow** dan subjudul **Project Cash Flow Management**.
- Kanan:
  - Nama user + `@username` (disembunyikan di layar kecil).
  - **NotificationBell** — hanya untuk role `ADMIN`, `KEUANGAN`, `PIC_PROYEK`.
  - **RoleBadge** role global (dengan tooltip label).
  - Avatar inisial 2 huruf (lingkaran slate-900).
  - Tombol **Ganti Password** (outline, size sm).
  - Tombol **Keluar** (outline, size sm) — memanggil logout API, lalu redirect `/login`; bila API gagal tetap akhiri sesi lokal dan tampilkan toast warning.
- Header sticky, `z-40`, background putih transparan + blur.

### 5.3 Sidebar

- **Grup & item** (hanya tampil bila role diizinkan; grup kosong disembunyikan):

| Grup    | Item                | Href                   | Role                                 |
| ------- | ------------------- | ---------------------- | ------------------------------------ |
| F2M     | Portfolio Eksekutif | `/`                    | Semua                                |
| F2M     | Daftar Proyek       | `/daftar-proyek`       | Semua                                |
| F2M     | Kelola Anggota      | `/admin/users`         | ADMIN                                |
| F2M     | Activity Log        | `/admin/activity-logs` | ADMIN                                |
| Finance | Semua PO            | `/finance/po`          | ADMIN, DIREKSI, KEUANGAN, PURCHASING |
| Finance | Semua Tagihan       | `/finance/tagihan`     | ADMIN, DIREKSI, KEUANGAN, PIC_PROYEK |

- **Desktop:** panel kiri sticky, dapat diciutkan (`localStorage` key `f2m.sidebar.collapsed`); saat ciut hanya ikon + tooltip `title`; tombol toggle ber-`aria-expanded` dan `aria-controls="sidebar-nav"`.
- **Active state:** item aktif `bg-indigo-600 text-white shadow-sm`, `aria-current="page"`; root `/` hanya aktif persis di `/`, item lain prefix segmen.
- **Mobile (`< md`):** tombol "Menu Navigasi" (ikon Menu) di atas konten; drawer `fixed inset-0 z-[60] w-72 max-w-[85%]`, backdrop klik untuk tutup, tombol X, Escape mengembalikan fokus ke pemicu, menutup otomatis saat route berubah. Drawer ber-role `dialog`, `aria-modal`, `aria-label="Navigasi aplikasi"`.
- **Ikon:** lucide (`LayoutDashboard`, `FolderKanban`, `Users`, `ScrollText`, `ReceiptText`).

### 5.4 NotificationBell

- Tombol lonceng dengan badge angka merah (max `99+`); `aria-label` berisi jumlah belum dibaca; `aria-haspopup="dialog"`, `aria-expanded`.
- Klik membuka panel dropdown kanan `w-[22rem] max-w-[calc(100vw-2rem)]`, `z-50`, role `dialog`, aria-label "Daftar notifikasi jatuh tempo"; klik di luar menutup panel.
- Header panel: "Notifikasi Jatuh Tempo" + subjudul scope (`Monitoring seluruh divisi keuangan` untuk ADMIN / `Pengingat 2 mingguan` untuk lainnya) + badge "X baru" (danger) atau "Aman" (success).
- Tombol **Tandai Semua Dibaca** hanya untuk `KEUANGAN`/`PIC_PROYEK`; disable bila unread 0. ADMIN hanya memantau (read-only).
- Isi: loading, error + tombol "Coba Lagi", empty state "Belum ada pengingat jatuh tempo" + penjelasan, atau daftar item: dot merah (unread) / abu (read), judul, nama proyek · nomor PO/termin atau tagihan, baris merah "Lewat X hari · jatuh tempo {tanggal} · {nominal}", untuk ADMIN ada "Ditujukan ke: {nama} (belum/sudah dibaca)".
- Klik item: tandai dibaca (jika diizinkan) lalu navigasi ke `/projects/{projectId}?tab=billing` untuk tagihan atau `/projects/{projectId}` untuk termin PO.
- Sinkronisasi fallback harian untuk KEUANGAN sekali per sesi (`sessionStorage`) bersifat best-effort; error sync tidak mengganggu UI.

---

## 6. Halaman & Spesifikasi Detail

Semua halaman setelah login memakai `AppShell`; metadata title mengikuti pola `{Judul} | F2M Schedule MOS & Cash Flow`. Halaman terproteksi memakai `requireAuth()`; pelanggaran role menampilkan halaman **Akses ditolak** (lihat 6.11).

---

### 6.1 `/login` — Halaman Masuk

**Akses:** publik; user yang sudah login di-redirect ke `/`.  
**Metadata:** title "Masuk".

**Layout & visual:**

- `<main>` min-h-screen, center, `bg-slate-50`, overflow hidden.
- Latar dekoratif: 3 blob polimorfik ber-blur (`indigo-300/35`, `emerald-300/30`, `sky-300/30`) dengan animasi morph 22–28s berbeda arah/delay + radial gradient penutup; `aria-hidden`.
- Container `max-w-sm`.
- Header brand: kotak "F2M" indigo + judul "Schedule MOS & Cash Flow" + subjudul "Project Cash Flow Management".
- Card kaca: `rounded-2xl border border-slate-200/80 bg-white/80 p-6 sm:p-8 shadow-[...] ring-1 ring-white/60 backdrop-blur-xl`.
- Judul `h1` "Masuk", deskripsi "Gunakan akun terdaftar untuk mengakses dashboard proyek Anda."
- Footer halaman: "Sesi berlaku 8 jam dan berakhir otomatis. Hubungi admin bila akses bermasalah."

**Form login:**

- Field **Username** (required, placeholder `mis. admin`, autocomplete `username`).
- Field **Password** (required, placeholder `••••••••`, autocomplete `current-password`) dengan tombol mata di kanan untuk show/hide password (`aria-label`/`aria-pressed`, ikon Eye/EyeOff).
- Link teks kanan "Lupa Password?" (membuka `Alert` info: reset hanya oleh Admin; minta password sementara lalu ganti lewat menu Ganti Password setelah login).
- Error login: `Alert` danger (dari server atau parameter `?error` fallback) + toast danger.
- Tombol submit `lg`, full width: **Masuk ke Workspace** (loading state).
- **Quick-fill demo** (`NODE_ENV !== 'production'`): pemisah, judul "Masuk Cepat Akun Demo" + badge "mode development"; daftar tombol per role (ADMIN, DIREKSI, PIC_PROYEK, PM_PROYEK, PURCHASING, KEUANGAN) berisi label role + deskripsi singkat; klik langsung login sebagai akun demo tanpa mengirim kredensial di URL. Catatan: "Klik salah satu role untuk langsung masuk sebagai akun demo. Kredensial tidak pernah dikirim melalui URL."
- Redirect setelah login: `resolveSafeNextPath(next)` hanya menerima path internal `/...`; tolak `//`, backslash, karakter kontrol, atau URL eksternal.

**State:** loading button; error inline; `?username`/`?password` di URL dibersihkan dengan redirect agar kredensial tidak tersimpan di address bar/riwayat.

---

### 6.2 `/` — Portfolio Eksekutif (Dashboard)

**Akses:** semua role (data sesuai proyek yang dapat diakses).  
**Metadata:** title "F2M Alkonusa Group" (default root layout juga "F2M — Schedule MOS & Cash Flow").  
**Heading:** `h1` "Portfolio Executive Dashboard" + subjudul "Ringkasan gabungan {N} proyek { (akses baca / read-only) } • periode {bulan awal long} – {bulan akhir long}".

**Aksi kanan:** tombol primer **Tambah Proyek Baru** (ikon Plus) hanya ADMIN.

**Urutan konten:**

1. Header halaman + tombol tambah.
2. **HelperBanner** tone neutral, judul "Mulai dari sini", deskripsi agregasi seluruh proyek yang bisa diakses, 3 langkah: periksa rekonsiliasi → buka Daftar Proyek → tekan Buka Workspace.
3. **KPI grid** (jika `projectCount > 0`): 3 kolom di xl, 2 di sm, 1 di mobile:
   - Cash In Rencana — tone info, ikon ArrowDownLeft.
   - Cash In Realisasi — tone positive, ikon ArrowDownLeft.
   - Cash Out Rencana — tone warning, ikon ArrowUpRight.
   - Cash Out Realisasi — tone negative, ikon ArrowUpRight.
   - Total Anggaran PB — hint "Pagu material seluruh proyek", tone info, ikon ClipboardList.
   - Total Nilai Kontrak — hint "{N} proyek terdaftar", ikon Building2.
4. Catatan kecil amber bila `undatedCashOut > 0`: "{nominal} kewajiban termin PO belum memiliki tanggal efektif sehingga tidak termasuk Cash Out bertanggal di atas."
5. **Alert warning "Perhatian likuiditas"** bila `deficitProjectCount > 0`: "{N} proyek memiliki bulan dengan saldo kas kumulatif negatif. Lihat badge Defisit pada halaman Daftar Proyek."
6. **Card grafik "Proyeksi Arus Kas Portofolio"**: deskripsi 4 seri Cash In/Cash Out rencana & realisasi + saldo kumulatif; action legend manual (Cash In emerald, Cash Out rose, Saldo Proyeksi indigo, Saldo Realisasi slate). Body berisi chart ComposedChart (bar/line sesuai komponen) dengan empty state "Belum ada data arus kas untuk digambarkan."
7. **Card "Matriks Arus Kas Portofolio"**: deskripsi "Cash In dan Cash Out per bulan. Saldo proyeksi memakai seluruh komitmen; saldo realisasi hanya kas yang sudah terjadi." Tabel transposed: baris bulan (ke bawah), kolom Cash In rencana/realisasi (hijau), Cash Out (merah), Net Cash Flow, Saldo Kumulatif (merah bila negatif), Saldo Realisasi; footer Total; di mobile/tablet tampil sebagai blok per bulan tanpa scroll horizontal. Empty state "Belum ada data arus kas untuk ditampilkan."
8. Modal **Tambah Proyek Baru** (ADMIN) — lihat 7.1.

**Perilaku:** tombol tambah membuka modal di halaman; setelah sukses toast + navigasi buka workspace proyek baru (sesuai dialog).

---

### 6.3 `/daftar-proyek` — Daftar Proyek

**Akses:** semua role. **Metadata:** title "Daftar Proyek".  
**Heading:** `h1` "Daftar Proyek" + deskripsi "Proyek yang dapat Anda akses. Buka workspace untuk melihat rincian kontrak, pengadaan, cash flow, dan tutup periode."

**Card "Daftar Proyek":**

- Header action: badge `{N} proyek`.
- **Empty state:** "Belum ada proyek"; ADMIN: "Mulai dengan membuat proyek baru. Lima divisi standar A–E akan dibuat otomatis." + tombol "Tambah Proyek Baru"; non-admin: "Anda belum ditugaskan pada proyek mana pun. Hubungi administrator."
- **Tabel** min-width `1320px`, overflow-x-auto, kolom:
  - **Proyek** — nama (semibold), kode mono, `ProjectStatusBadge`, "{n} item PB • {n} PO".
  - Nilai Kontrak, Anggaran PB, Komitmen PO (rata kanan).
  - Cash In (emerald), Cash Out (rose).
  - Saldo Proyeksi (bold; rose bila negatif) + subteks "Realisasi {nilai}".
  - Kesehatan — badge `CQ = 0` success atau `CQ ≠ 0` danger (dot); badge "Defisit" warning + ikon bila ada.
  - Aksi — tombol outline size sm **Buka Workspace** (ikon ArrowRight).
- Baris zebra + hover indigo.
- Modal **Tambah Proyek Baru** untuk ADMIN (juga bisa dibuka dari empty state).
- Klik "Buka Workspace" → `/projects/{id}`.

---

### 6.4 `/projects/[id]` — Workspace Proyek

**Akses:** anggota proyek atau ADMIN/DIREKSI. Jika bukan anggota → halaman Akses ditolak (Alert danger + tombol "Kembali ke Portfolio Dashboard"). Jika ID tidak ada → 404.  
**Metadata:** title "Workspace Proyek".  
**Query params:** `?tab=master|procurement|cashflow|closing|billing` menentukan tab awal (default `master`); dipakai deep link notifikasi tagihan (`?tab=billing`).

#### 6.4.1 Header Workspace

- Kiri atas: link kembali "← Portfolio Eksekutif" (`/`).
- Judul `h1` nama proyek + `ProjectStatusBadge`.
- Subjudul: kode proyek (mono) • lokasi • nama owner (abaikan bagian kosong).
- Kanan (flex wrap):
  - Tombol outline **Export Excel (.xlsx)** dengan ikon Download + loading; title menjelaskan isi (Ringkasan & Kontrak, Schedule MOS & Pengadaan, Matriks Cash Flow). Mengunduh via `fetch` → blob.
  - Badge neutral: **Peran: {role efektif}** (title "Peran efektif Anda pada proyek ini").
  - Badge rekonsiliasi: `CQ = 0` success dot atau `CQ ≠ 0 (N)` danger (title "Rekonsiliasi total jadwal bayar terhadap nilai PO").
  - Badge danger **Defisit kas** + ikon TriangleAlert bila `hasDeficitAlert`.
- **ProjectDirectionSummary** — lihat 6.4.2.

#### 6.4.2 Ringkasan Arah Proyek (ProjectDirectionSummary)

Section `aria-label="Ringkasan arah proyek"` dengan `h2` "Ringkasan Arah Proyek":

- Deretan KPI/ringkasan: Nilai Kontrak, Rencana Cash In, Realisasi Cash In, Rencana Cash Out, Realisasi Cash Out, Progres Kumulatif (persen + bar).
- Area detail: dua blok berjudul kecil (Cash In / Cash Out) menampilkan ringkasan; daftar kontrak dengan progres masing-masing (`Progres {nama kontrak}`) dan status "Belum diisi" bila kosong; bila tak ada kontrak: "Belum ada kontrak pada proyek ini."

#### 6.4.3 Tab Workspace

Tab bar `role="tablist" aria-label="Tab workspace proyek"`, 5 tab bernomor langkah:

| Step | Key           | Label                       | Caption                                |
| ---- | ------------- | --------------------------- | -------------------------------------- |
| 1    | `master`      | Master Kontrak & Lead-Time  | Kontrak, lead-time, anggota            |
| 2    | `procurement` | Schedule MOS & Pengadaan    | Divisi A–E, termin PO, milestone       |
| 3    | `cashflow`    | Matriks Cash Flow & Progres | Cash in, cash out, likuiditas          |
| 4    | `closing`     | Tutup Periode & Audit       | Snapshot periode, riwayat              |
| 5    | `billing`     | Penagihan & Cash In         | Matriks tagihan, unbilled, outstanding |

- Tab aktif: `border-indigo-600 bg-white text-indigo-900`, nomor bulat indigo; non-aktif: teks slate, hover putih/80.
- `role="tab"`, `aria-selected`; tombol `type="button"`.
- Tepat di bawah tab, **HelperBanner** berubah sesuai tab (judul "Langkah N — ...", deskripsi, 3 langkah). Isi baku:
  - **master:** "Langkah 1 — Lengkapi master proyek" / "Mulai dari identitas proyek, lead-time, kontrak, lalu tugaskan anggota. Semua tab lain mengikuti data di sini." Langkah: periksa nama/status/periode → sesuaikan lead-time → tambahkan kontrak/addendum lalu atur anggota.
  - **procurement:** "Langkah 2 — Susun Schedule MOS & pengadaan" / "Satu item anggaran (PB) boleh dipecah menjadi beberapa PO. Nilai PB tetap dihitung satu kali agar tidak terjadi double-counting." Langkah: buat item anggaran divisi A–E → tambah PO & atur termin → isi target MOS agar 5 milestone & jadwal bayar terbentuk.
  - **cashflow:** "Langkah 3 — Isi progres & verifikasi pembayaran" / "Cash In dihitung dari kenaikan progres kumulatif; Cash Out berasal dari termin rencana bayar PO. Baris defisit ditandai merah." Langkah: isi persentase progres kumulatif tiap bulan → tekan Simpan Progres → tandai Lunas jadwal yang sudah dibayar.
  - **closing:** "Langkah 4 — Tutup periode & periksa audit" / "Pastikan rekonsiliasi CQ = 0 sebelum membekukan laporan. Snapshot bersifat permanen dan menyimpan hasil validasi." Langkah: periksa badge CQ = 0 & warning → bekukan snapshot dengan nama jelas → gunakan riwayat audit.
  - **billing:** "Langkah 5 — Pantau penagihan & Cash In" / "Matriks bulanan memperlihatkan jeda antara progres siap tagih, pengajuan invoice, dan pembayaran. Baris Diajukan/Cair menunggu migrasi ContractBilling." Langkah: bandingkan Rencana Tagihan vs Realisasi Siap Tagih → periksa Unbilled Work & Outstanding → gunakan kolom periode untuk melihat Cash Gap.
- Tab content ada di panel dengan spacing `space-y-4`.

---

### 6.4.4 Tab 1 — Master Kontrak & Lead-Time

**Grid utama:** `xl:grid-cols-[1.4fr_1fr]` berisi dua Card.

**A. Card "Identitas Proyek"**

- Deskripsi: ADMIN "Master proyek mengatur identitas dan rentang periode cash flow."; non-admin "Hanya ADMIN yang dapat mengubah master proyek."
- Action badge: ADMIN "Dapat diedit" (indigo); non-admin "Read-only" (neutral).
- Form fields (semua disabled untuk non-admin):
  - Nama Proyek* (input)
  - Status (select: Perencanaan, Aktif, Ditunda, Selesai, Arsip)
  - Lokasi, Nama Owner (input)
  - Tanggal Mulai (`date`)
  - Periode Awal & Periode Akhir — masing-masing dua select (bulan Indonesia + tahun)
- ADMIN: footer kanan tombol **Reset** (outline, ikon RotateCcw, disabled saat saving) dan **Simpan Perubahan** (submit, loading, ikon Save).
- Feedback: toast sukses/gagal + error inline.

**B. Card "Ringkasan Kontrak"**

- Deskripsi: "Cash In dihitung dari selisih progres kumulatif, dipotong DP & retensi proporsional."
- Dua kotak ringkasan: Nilai Kontrak; Periode Cash Flow (format bulan panjang – bulan panjang).
- Daftar kontrak (border divide):
  - Empty: "Belum ada kontrak. Tambahkan kontrak utama terlebih dahulu."
  - Setiap kontrak: nama (truncate), badge tipe `UTAMA` (indigo) / `ADDENDUM` (info); detail grid 2 kolom: DP %, Retensi %, DP dibayar (periode atau —), Progres: N bulan, Tanggal, Penagihan (`billingMethod`), TOP N hari, Retensi N bulan.
  - ADMIN: tombol **Ubah** (outline sm, ikon Pencil) dan **Hapus** (ghost sm merah, ikon X, loading) — hapus konfirmasi `window.confirm('Hapus kontrak "..." beserta rencana progresnya?')`.
- ADMIN: tombol full width **Tambah Kontrak / Addendum** (outline sm, ikon Plus).

**C. Card "Anggota Proyek"**

- Deskripsi: "Role efektif anggota menentukan kolom yang boleh diubah pada proyek ini."
- Action ADMIN: tombol **Tambah Anggota** (sm, ikon UserPlus).
- Tabel min-width 720px: Nama, Username (mono), Role Global (badge neutral), Role Proyek (label atau —), Efektif (badge success, atau warning bila DIREKSI), Aksi (ADMIN: tombol ghost merah **Keluarkan** dengan loading).
- Empty row: "Belum ada anggota khusus. ADMIN dan DIREKSI tetap dapat mengakses proyek."
- Hapus anggota konfirmasi `window.confirm('Keluarkan {nama} dari proyek ini?')`.

**Dialog terkait:** ContractDialog (7.4), MemberDialog (7.5).

---

### 6.4.5 Tab 2 — Schedule MOS & Pengadaan

**A. KPI grid 4 kolom (xl):**

- Total Anggaran PB — hint "{n} item anggaran", ikon ClipboardList.
- Total Komitmen PO — hint "{n} item PO termasuk multi-PO", tone info, ikon Banknote.
- Selisih PB vs PO — hint "{n} item melebihi pagu", tone negative bila varian negatif else positive, ikon FileSpreadsheet.
- Status PO — value "{n} resmi", hint "{n} forecast • forecast belum menjadi komitmen final", tone positive, ikon BadgeCheck.

**B. Legenda status** (bar putih rounded): "Keterangan status:" badge FORECAST (info dot) estimasi perencanaan; PO RESMI (success dot) PO bernomor final; TERMIN (violet) pembayaran PO dipecah per termin; Milestone (neutral) 5 tanggal backward dari target MOS. Jika canEditMos tampil teks indigo + ikon peringatan "Anda dapat mengubah tanggal target MOS."

**C. Alert warning "Catatan pengadaan"** bila ada warnings (daftar bullet).

**D. Empty state global** bila belum ada item: "Belum ada item anggaran"; deskripsi role-dependent (canManage: "Tambahkan item anggaran (PB) per divisi, lalu pecah menjadi satu atau beberapa PO."; lainnya: "Purchasing belum membuat item anggaran untuk proyek ini."); action canManage: tombol **Tambah Item Anggaran** (Plus). _(Catatan: di implementasi saat ini empty state hanya muncul bila total item = 0; kartu divisi tetap dirender dengan pesan per divisi.)_

**E. Kartu per Divisi A–E** (urut divisi proyek):

- Gaya: card border kiri tebal berwarna: A sky, B emerald, C amber, D violet, E rose; fallback slate.
- Header: tile huruf divisi (rounded-md ring) + judul "Divisi {kode} — {nama}"; deskripsi "{n} item anggaran • {n} PO".
- Action: canManage tombol outline sm **Tambah Item**; non-manage badge neutral "Divisi {kode}".
- Jika kosong: kotak dashed "Belum ada item pada divisi ini."
- **Setiap item anggaran** (kotak border rounded-lg):
  - Header slate-50: kode item (mono chip), deskripsi (semibold), badge status: "Melebihi pagu" danger + ikon, "Terpakai penuh" success dot, atau "Sisa anggaran" neutral dot; badge violet "MULTI-PO · N PO" bila >1 PO.
  - Ringkasan: "PB {nilai} • PO {nilai} • Sisa {nilai}" (sisa merah bila negatif) + spesifikasi (jika ada) di baris kecil.
  - Aksi canManage: **Tambah PO** (primary sm, Plus), **Ubah** (ghost sm, Pencil), **Hapus** (ghost sm merah, X, loading); hapus konfirmasi menyebut jumlah PO dan jadwal.
  - Jika belum ada PO: teks "Belum ada PO. Nilai PB dihitung sekali meskipun dipecah menjadi beberapa PO."
  - **Tabel PO** di dalam item (scroll `.matrix-scroll max-h-[560px]`, min-width 1240px):
    - Kolom: Status / No. PO | Merk / Supplier | Nilai PO | Rencana Bayar | Target MOS | Termin | Aksi.
    - **Status / No. PO:** toggle expand termin (`aria-label="Buka/Tutup termin PO ..."`), `PoStatusBadge`, nomor PO mono atau "tanpa nomor", badge "Jadwal ditahan" warning + ikon bila held, badge violet "{n} termin" bila ada termin. Semua PO terbuka default; state collapse di memori.
    - **Merk / Supplier:** brand (medium) + supplier (xs slate-600), "—" bila kosong.
    - **Nilai PO:** nominal bold rata kanan.
    - **Rencana Bayar:** total termin + "Dibayar {nominal}".
    - **Target MOS:** tanggal bold + caption "Penanda target material".
    - **Termin:** "{n} termin" + "Jatuh tempo berikutnya: {tanggal}".
    - **Aksi:** canManage/canEditMos → **Ubah PO** (canManage) atau **Atur MOS** (canEditMos, ikon CalendarClock, outline sm); canManage → **Hapus** (ghost sm merah, konfirmasi `Hapus {label} beserta seluruh termin/jadwal pembayarannya?`).
    - Footer total per item: "Total PO item ini" + total nilai PO.
    - Baris rincian termin saat expanded: label termin, persentase %, nominal, metode/warna, status (`PO_PAYMENT_TERM_STATUS_LABELS`), dan status lunas/giro/belum.
  - Di luar/tab lain: dialog BudgetItemDialog (7.2), PurchaseOrderDialog (7.3) termasuk editor termin.

**Perilaku penting:** perubahan item/PO memanggil refresh server; loading per baris (deleting id) mencegah klik ganda.

---

### 6.4.6 Tab 3 — Matriks Cash Flow & Progres

**A. Ringkasan atas:**

- Badge-badge status: mode Rencana/Proyeksi (info), jumlah bulan, status progres, badge defisit (danger) bila ada, "CQ = 0" success bila seimbang, badge lain (violet) sesuai ringkasan.
- **Alert danger "Peringatan defisit kas"** bila `hasDeficitAlert` + `firstDeficitPeriod`: menjelaskan bulan pertama defisit dan nominal.
- **Alert warning "Peringatan arus kas"** untuk peringatan lain (bila ada).
- Dua kartu grafik: `ProjectCashFlowChartCard` (rencana vs realisasi Cash In/Out; mode "Live Workspace") dan `ProjectProgressChartCard` (progres kumulatif; mode "Live Workspace"). Masing-masing punya tombol toggle grafik dan empty state.

**B. Card "Matriks Cash Flow Bulanan"**

- Deskripsi: "Cash In dari termin kontrak, Cash Out dari jadwal pembayaran PO. Baris dan kolom defisit ditandai merah."
- Action: badge info "Mode: Rencana (Proyeksi)", badge neutral "{n} bulan", legenda "Defisit" dengan ikon.
- Tabel `.matrix-scroll max-h-[560px]`, min-width lebar; kolom pertama sticky "Komponen / Periode" + kolom per bulan (`periodLabel short`).
- Kelompok baris: **Cash In** per kontrak (nilai rencana neto sesuai engine), **Total Cash In**, **Cash Out** per item/PO/termin (menampilkan `PoStatusBadge` dan status pembayaran), **Total Cash Out** (baris merah muda), **Nett Cash Flow** (sel negatif merah muda), **Cumulative Cash Balance** (sel defisit `.deficit-cell` + ikon), footer/total.
- Jika tidak ada jadwal pembayaran PO: baris kosong dengan pesan "Belum ada jadwal pembayaran PO. Tambahkan item PO pada tab ...".
- Angka 0/kosong dapat ditampilkan `—` bila relevan.

**C. Card `RealizationMatrix` (Matriks Cash Flow Bulanan — Realisasi)**

- Judul/deskripsi: "Cash In dari Realisasi Progres Kumulatif, Cash Out dari termin PO berstatus LUNAS."; badge jumlah bulan.
- Tabel realisasi (kolom bulan); baris kosong: "Belum ada Cash Out realisasi (termin LUNAS)." dan baris Cash In realisasi.

**D. Dua Card berdampingan `xl:grid-cols-2`:**

1. **Rencana Progres Kumulatif** — deskripsi role: canManageFinance: "Isi persentase kumulatif (0–100) per bulan, lalu tekan Simpan Progres. Nilai kosong menghapus rencana bulan tersebut."; lainnya: "Hanya ADMIN/KEUANGAN yang dapat mengubah rencana progres."
   - Empty kontrak: "Belum ada kontrak" + deskripsi "Tambahkan kontrak untuk mengisi progres." + tombol **Tambah Kontrak** untuk finance.
   - Tabel input per kontrak × bulan: kolom pertama sticky nama kontrak, sel input numerik `placeholder="—"`, `aria-label="Progres kumulatif {kontrak} {bulan}"`; disabled bila read-only/terkunci. Tombol **Simpan Progres** (loading) di area aksi.
2. **Realisasi Progres Kumulatif** — deskripsi realisasi; empty "Belum ada kontrak"; tabel read-only per kontrak × bulan, `aria-label="Progres realisasi ..."`, tombol **Simpan Progres** hanya untuk finance (bila applicable).

**E. Card "Rincian Cash In per Kontrak"**

- Deskripsi menjelaskan: uang rencana = bruto progres rencana; kolom "Uang Realisasi, Pot. DP, Retensi, Netto, Cash In" dihitung dari realisasi; DP awal tetap diperhitungkan.
- Empty kontrak: "Belum ada kontrak" + "Tambahkan kontrak pada tab Master."
- Tabel per kontrak dengan kolom: Periode | % Progres | Bruto | Pot. DP | Retensi | Netto | Cash In | aksi/status; badge status di header tiap kontrak. Nama kolom spesifik mengikuti engine/DTO; angka rata kanan.

**F. Card "Rincian Cash Out per Item PO"**

- Deskripsi sesuai sumber (termin PO, tanggal efektif, status).
- Empty jadwal: "Belum ada jadwal pembayaran" + "Buat item PO dengan target MOS agar jadwal DP dan pelunasan terbentuk."
- Tabel: Termin | Periode | [nominal] | Status | Aksi (atau kolom serupa dari komponen), menampilkan badge status termin, label lunas/giro/belum bayar, ikon kunci untuk periode snapshot ("Periode sudah ditutup (Snapshot). Status lunas dan nominal transaksi terkunci.").
- Aksi baris (finance/ADMIN): tombol aksi termin (mis. **Bayar** / **Serahkan Giro** / **Cairkan Giro** / **Batalkan**) yang membuka `FinancePoActionDialog`; bila periode terkunci atau tidak berwenang tombol disabled / badge kunci. Teks "Tidak ada aksi tersedia" bila tak ada aksi.
- Status bayar: badge `Lunas` / `Belum dibayar` dan status termin `PO_PAYMENT_TERM_STATUS_LABELS`; aksi "Batalkan" membuka dialog dengan konfirmasi warning.

---

### 6.4.7 Tab 4 — Tutup Periode & Audit

**Grid atas:** `xl:grid-cols-[1fr_1.2fr]`.

**A. Card "Tutup Periode"**

- Deskripsi: canSnapshot (ADMIN/KEUANGAN) "Membekukan matriks cash flow, pengadaan, dan status rekonsiliasi ke arsip periode."; lainnya "Hanya ADMIN/KEUANGAN yang dapat membuat snapshot periode."
- Action: badge "{n} arsip"; tombol outline sm **Buka Kembali Periode** (ikon Unlock) untuk canReopen (ADMIN/DIREKSI) — membuka modal reopen.
- Jika ada periode tertutup: **Alert info "Periode terkunci (Snapshot)"** mencantumkan daftar periode (format bulan panjang) dan penjelasan status lunas/nominal terkunci.
- canSnapshot: form:
  - Field **Nama Snapshot*** hint "Contoh: Tutup Buku Desember 2026.", placeholder sama.
  - Grid 2: Field **Bulan Periode** (select bulan) & **Tahun Periode** (select tahun).
  - Alert info: "Snapshot bersifat beku (immutable) dan menyimpan hasil validasi CQ = 0 pada saat pembuatan."
  - Tombol full width **Bekukan Periode** (primary, loading, ikon Save).
- Non-canSnapshot: empty/read-only state "Akses baca" dengan deskripsi.

**B. Card "Arsip Snapshot Periode"**

- Deskripsi: "Klik Lihat untuk membuka payload beku lengkap dengan status validasi."
- Empty: "Belum ada snapshot" / "Snapshot dibuat saat tutup periode untuk mengunci laporan bulan berjalan."
- Tabel min-width 620px: Nama Snapshot | Periode | Dibuat (`formatDateTime`) | Validasi (badge CQ = 0 success / CQ ≠ 0 danger dot; badge Defisit warning bila ada) | Aksi (**Lihat** outline sm, ikon Eye, loading per snapshot).
- Klik Lihat → Modal **Snapshot: {nama}** (size xl):
  - Deskripsi "Periode {bulan panjang} • dibuat {formatDateTime}".
  - Konten: 3 kotak ringkasan Total Cash In (emerald), Total Cash Out (rose), Cash In Realisasi (emerald); grafik Cash Flow Snapshot & grafik Progres Snapshot (mode "Snapshot", deskripsi menjelaskan data beku tidak berubah walau live berubah); deretan badge validasi: "Rekonsiliasi CQ = 0 / CQ ≠ 0", "Progres lengkap / belum lengkap", "Ada defisit / Tidak ada defisit", "{n} item tidak seimbang"; Alert warning "Peringatan saat snapshot" berisi daftar warning; `<details>` "Payload beku lengkap (JSON)" berisi `<pre>` JSON scroll max-h 360px; footer tombol **Tutup**.
  - Jika payload belum siap: "Memuat payload snapshot…".

**C. Card "Riwayat Aktivitas (Audit Trail)"**

- Hanya memuat activity untuk ADMIN (role lain activity kosong/tidak tampil section? di data `listProjectActivity` hanya untuk ADMIN; closing tab menampilkan card hanya jika activity tersedia/ADMIN).
- Deskripsi: "{n} perubahan terakhir pada proyek ini beserta nilai sebelum & sesudah."; action badge "ActivityLog".
- Empty: "Belum ada aktivitas" / "Setiap mutasi data akan tercatat di sini."
- Tabel: Waktu | Aksi | Entitas | Pengguna | Perubahan. Aksi memakai badge warna (`CREATE` emerald "Tambah", `UPDATE` sky "Ubah", `DELETE` rose "Hapus"); pengguna menampilkan nama + `RoleBadge`; perubahan menampilkan sebelum → sesudah (nilai bisa dipangkas/di-expand sesuai komponen).

**D. Modal "Buka Kembali Periode Tertutup"** (size md) untuk ADMIN/DIREKSI:

- Deskripsi: tindakan darurat khusus ADMIN/DIREKSI; payload snapshot lama tetap beku; periode kembali aktif untuk transaksi.
- Bila tidak ada periode tertutup: Alert info "Tidak ada periode yang sedang ditutup (Snapshot aktif) pada proyek ini."
- Form: Field **Periode Tertutup*** (select periode), Field **Alasan Pembukaan Kembali*** (textarea required, min 5, max 500, hint alasan dicatat ke Activity Log, placeholder contoh), Alert warning penjelasan dampak; error Alert danger "Gagal membuka kembali periode".
- Footer: **Batal** (outline) + **Buka Kembali Periode** (danger, loading, ikon Unlock, disabled jika tidak ada periode).

---

### 6.4.8 Tab 5 — Penagihan & Cash In

**A. KPI grid 4 kolom (xl):**

- **Belum Ditagih (Unbilled)** — `formatCurrency(unbilledAmount)`, hint "Siap tagih {totalRealizedCashIn}".
- **Billing Rate** — persen 2 desimal, hint "Diajukan {totalSubmitted}".
- **Collection Rate** — persen 2 desimal, hint "Cair {totalPaid}".
- **Rata-rata Hari Cair (DSO)** — "{avgDsoDays} hari", hint tagihan jatuh tempo (jumlah + nominal) atau "Tidak ada tagihan jatuh tempo"; tone amber bila overdue > 0 else slate.

**B. Card "Grafik Perbandingan Penagihan"**

- Deskripsi: "Rencana Tagihan vs Siap Tagih vs Diajukan vs Cair per bulan."; badge "{n} bulan".
- ComposedChart 4 seri dengan warna tetap (lihat 4.11), legend, tooltip; `role="img"` aria-label "Grafik perbandingan 4 seri penagihan: {n} bulan."; `data-testid="billing-comparison-chart"`. Toggle tampil/sembunyi sesuai komponen kartu.

**C. Card "Matriks Cash In & Penagihan Bulanan"**

- Deskripsi: jeda waktu progres → invoice → pembayaran terlihat per kolom periode; badge "{n} bulan".
- Legenda seri (Rencana Tagihan, Siap Tagih, Diajukan, Cair) + catatan "Unbilled & Outstanding dihitung kumulatif".
- Tabel `.matrix-scroll max-h-[560px]`, min-width 1180px, `caption sr-only`.
- Kolom: Komponen / Periode (sticky) + bulan.
- Baris (label + hint):
  1. Rencana Tagihan — `MonthlyProgressPlan` (emerald).
  2. Realisasi Siap Tagih — `MonthlyProgressRealization` (teal).
  3. Pengajuan Tagihan (DIAJUKAN) — `ContractBilling.submittedDate` (amber).
  4. Pembayaran / Cash In Aktual (LUNAS) — `ContractBilling.paidDate` (indigo).
  5. Unbilled Work (Kumulatif) — Siap Tagih − Diajukan.
  6. Outstanding Tagihan (Kumulatif) — Diajukan − Cair.
- Nilai 0 → `—`; angka `tabular-nums`.

**D. Card "Daftar Pengajuan & Pembayaran Tagihan"**

- Deskripsi: "Tagihan parsial didukung; status DIAJUKAN dapat diubah menjadi LUNAS saat uang cair."
- Action: tombol **Ajukan Tagihan** (Plus, sm, primary) disabled bila `!canManage` atau belum ada kontrak.
- Empty: "Belum ada tagihan" / "Ajukan tagihan pertama dari kontrak yang sudah memiliki kontrak aktif."
- Tabel min-width 980px: Invoice / BAPP | Kontrak | Periode | Diajukan | Jatuh Tempo | Cair | Nominal (rata kanan bold) | % Ditagih (rata kanan) | Status | Aksi.
  - Status: badge status billing (`DRAFT`/`DIAJUKAN`/`LUNAS`) + badge danger "Jatuh tempo" bila overdue.
  - Aksi (rata kanan): untuk `DIAJUKAN` dan canManage (ADMIN/KEUANGAN): tombol outline sm **Catat Pembayaran** (ikon Wallet, loading per id) → BillingPaymentDialog; ADMIN: tombol ghost sm merah **Hapus** (ikon Trash2, loading, konfirmasi `window.confirm`).
- Dialog terkait: BillingSubmitDialog (7.6), BillingPaymentDialog (7.7).

---

### 6.5 `/finance/po` — Semua PO (Lintas Proyek)

**Akses:** ADMIN, DIREKSI, KEUANGAN, PURCHASING. Role lain → Akses ditolak dengan pesan: "Halaman Semua PO hanya dapat diakses oleh ADMIN, DIREKSI, KEUANGAN, dan PURCHASING."  
**Metadata:** title "Semua PO".  
**Heading:** `h1` "Semua PO" + badge/a`ct` info (mis. mode/role) di kanan.

**KPI grid (5):** Total Nilai PO Aktif; Total Sudah Dibayar; Giro Beredar; Sisa Hutang; Tagihan Jatuh Tempo/Overdue (ikon AlertTriangle, tone warning/negative sesuai nilai).

**Card "Filter & Pencarian":**

- Action: tombol outline **Reset Filter** disabled bila tidak ada filter aktif.
- **Toggle tampilan** (segmented/aria-pressed): "Per PO" vs "Per Termin" (`FINANCE_PO_VIEW_LABELS`), `aria-label="Mode tampilan Semua PO"`.
- Field grid responsif: **Pencarian** (placeholder "No PO, vendor, termin, proyek…"), **Proyek** (select), **Vendor / Supplier** (select), **Status Pembayaran** (select), **Metode Pembayaran** (select: Semua/Transfer/Giro/Tunai), **Dari Tanggal Efektif** & **Sampai Tanggal Efektif** (`date`).
- Perubahan filter langsung memuat ulang data dari API (`/api/finance/po?...`), reset ke halaman 1, loading tidak menghapus data lama; error Fetch tampil Alert danger "Gagal memuat daftar PO".

**Card daftar:**

- Judul: "Daftar Termin Pembayaran PO" atau "Daftar Purchase Order"; deskripsi "Menampilkan {visibleCount} dari {total} {termin|PO} terfilter (tanggal acuan {formatDate(today)}, WIB)."
- Action: badge info dot (mode/tanggal acuan) + badge neutral "{...}" + tombol outline **Export Excel** (ikon Download, loading; fetch `/api/finance/po/export?...` → blob; error toast danger).
- Empty state: termin → "Belum ada termin yang cocok" / "Tidak ada termin pembayaran yang sesuai dengan filter yang dipilih."; PO → "Belum ada PO yang cocok" / "Tidak ada Purchase Order yang sesuai dengan filter yang dipilih."
- **Tabel mode Per Termin:** No PO | Proyek | Vendor | Termin | Jumlah (rata kanan) | Tanggal Efektif | Giro | Status | Aksi.
  - Termin: label + badge metode (neutral); catatan terpotong `max-w-[160px] truncate` + `title`.
  - Giro: nomor & jatuh tempo (bila ada); status: badge `Belum Bayar`/`Giro Beredar`/`Lunas`/`Overdue` sesuai status turunan; ikon kunci + tooltip untuk termin lunas pada periode snapshot.
  - Aksi: tombol aksi termin (mis. **Tindakan**/nama aksi) → `FinancePoActionDialog`; jika tak ada aksi tampil teks/disabled.
- **Tabel mode Per PO:** No PO | Proyek | Vendor | Total Nilai | Sudah Dibayar | Giro Beredar | Sisa | Jatuh Tempo | Status | Aksi.
  - Nomor PO + badge forecast/resmi (violet untuk split?); status PO (`FINANCE_PO_STATUS_LABELS`); jika ada termin multi, badge violet jumlah termin; aksi membuka dialog termin pertama/daftar.
- **Pagination** di bawah tabel: tombol **Sebelumnya** / **Berikutnya** (disabled sesuai halaman; `page` dipertahankan di filter state).
- Loading: tombol export loading; tabel mempertahankan data saat refetch; error alert.

**Dialog:** `FinancePoActionDialog` (7.8).

---

### 6.6 `/finance/tagihan` — Semua Tagihan (Lintas Proyek)

**Akses:** ADMIN, DIREKSI, KEUANGAN, PIC_PROYEK. Role lain → Akses ditolak: "Halaman Semua Tagihan hanya dapat diakses oleh ADMIN, DIREKSI, KEUANGAN, dan PIC Proyek."  
**Metadata:** title "Semua Tagihan".  
**Heading:** `h1` "Semua Tagihan" + tombol **Export Excel** di kanan (outline, loading, fetch `/api/finance/tagihan/export?...` → blob).

**KPI grid (4):** Total Nilai Tagihan; Sudah Dibayar; Outstanding; Overdue (ikon AlertTriangle, tone danger/warning).

**Card "Filter Tagihan":**

- Action: **Reset Filter** (disabled bila tidak aktif).
- Fields grid: **Proyek** (select), **Status** (select: Semua Status, Draft, Diajukan, Overdue, Lunas), **Jatuh Tempo dari** (`date`), **Jatuh Tempo sampai** (`date`), **Pencarian** (placeholder "No. invoice, kontrak, proyek").
- Perubahan filter refetch API (`/api/finance/tagihan`), reset page 1; loading/error Alert "Gagal memuat tagihan".

**Card "Daftar Tagihan":**

- Deskripsi "{N} tagihan sesuai filter"; action badge info dot + badge neutral "{n} baris ini".
- Empty: "Belum ada tagihan yang cocok" / "Tidak ada tagihan kontrak yang sesuai dengan filter yang dipilih."
- Tabel: No. Invoice | Proyek | Kontrak | Periode | Ajukan | Jatuh Tempo | Bayar | Nominal (kanan) | Progres (kanan) | Status | Aksi.
  - Status display badge: DRAFT neutral, DIAJUKAN warning/info, OVERDUE danger, LUNAS success.
  - Aksi: tombol **Catat Pembayaran** untuk role berwenang pada status DIAJUKAN (ADMIN/KEUANGAN) → BillingPaymentDialog; aksi lain sesuai komponen (mis. lihat/hapus hanya ADMIN, atau buka proyek).
- Pagination: Sebelumnya / Berikutnya + info halaman.

---

### 6.7 `/admin/users` — Kelola Anggota

**Akses:** hanya ADMIN. Non-admin → Akses ditolak: "Halaman Kelola Anggota hanya dapat diakses oleh ADMIN."  
**Metadata:** title "Kelola Anggota".

**Header:** `h1` "Kelola Anggota" (dengan label kecil di atas) + deskripsi singkat manajemen akun & role global; tombol **Tambah Anggota** (Plus) di kanan.

**HelperBanner:** title "Panduan singkat kelola anggota", description "Satu akun memiliki satu role global. Role proyek dapat ditambahkan pada tab Master di workspace proyek."

**KPI (3):** Total Anggota; Akun Aktif; Admin Aktif.

**Card "Daftar Anggota":**

- Deskripsi: role global menentukan wewenang tulis di seluruh proyek; role proyek diatur di workspace masing-masing proyek. Action badge "{total} akun".
- Tabel anggota: Nama (plus badge info "Anda" untuk akun sendiri) | Username (mono) | Role Global (`RoleBadge`) | Status (badge success/danger + dot: Aktif/Nonaktif) | Proyek yang diikuti (badge neutral per proyek, title nama proyek) | Aksi.
- Aksi: tombol outline sm **Ubah** (Pencil); tombol untuk reset password / nonaktifkan / aktifkan (sesuai komponen; konfirmasi `window.confirm` untuk nonaktifkan) — loading per baris.
- Dialog: UserDialog (7.9), TemporaryPasswordDialog (7.10).
- Toast sukses/gagal untuk simpan/ubah/reset.

---

### 6.8 `/admin/activity-logs` — Activity Log

**Akses:** hanya ADMIN. Non-admin → Akses ditolak: "Halaman Activity Log hanya dapat diakses oleh ADMIN."  
**Metadata:** title "Activity Log".

**Header:** `h1` "Activity Log" + deskripsi jejak audit terpusat seluruh mutasi data lintas proyek + badge indigo "ADMIN" (atau badge terkait).

**KPI (3):** Total Aktivitas Terfilter; Proyek Terdaftar (hint "Pilihan filter proyek", ikon Filter); Akun Pengguna (hint "Pilihan filter pelaku").

**Card "Filter & Pencarian":**

- Deskripsi: saring berdasarkan tanggal (WIB), proyek, akun pelaku, role, atau jenis aksi; perubahan filter langsung memuat ulang data.
- Action/Filter Cepat: deretan tombol preset (mis. Hari Ini / 7 Hari / 30 Hari / Bulan Ini) + **Reset Filter** (disabled bila tidak aktif) + badge info.
- Fields: **Tanggal / Dari Tanggal** (`date`, hint: jika hanya kolom ini diisi, filter berlaku untuk satu tanggal WIB; `max` = tanggal akhir), **Sampai Tanggal (Opsional)** (`date`, min = tanggal awal), **Proyek** (select "Semua Proyek"), **User / Akun** (select "Semua Pengguna"), **Role** (select "Semua Role"), **Jenis Aksi** (select "Semua Aksi", "Tambah (CREATE)", "Ubah (UPDATE)", "Hapus (DELETE)").
- Error: Alert danger "Gagal memuat Activity Log" + pesan; toast danger.

**Card "Riwayat Aktivitas":**

- Deskripsi: "Menampilkan {n} dari {total} aktivitas, diurutkan dari yang terbaru."; action badge info dot + badge neutral.
- Empty: "Belum ada aktivitas" / "Belum ada catatan perubahan yang sesuai dengan filter yang dipilih."
- Tabel: Waktu (format WIB/`formatDateTimeWib`), Aksi (badge warna CREATE/UPDATE/DELETE), Entitas (`ENTITY_LABELS`), Pengguna (nama + RoleBadge + title role), Perubahan (sebelum/sesudah; nilai panjang di-expand/truncate), mungkin Proyek.
- Pagination Sebelumnya/Berikutnya + total.

---

### 6.9 Halaman Akses Ditolak & 404

- Layout: `AppShell` + container `mx-auto max-w-lg space-y-3 py-16 text-center`.
- `Alert` tone danger title "Akses ditolak" berisi pesan spesifik halaman/role.
- Tombol/Link outline "Kembali ke Portfolio Dashboard" → `/`.
- 404 (project tidak ditemukan) memakai `notFound()` Next.js; bila project baru dibuat, harus diarahkan ke workspace-nya.
- Karena requireAuth, user tanpa sesi diarahkan ke `/login?next=...` (validasi next path aman).

---

## 7. Katalog Dialog & Alur Form

Semua dialog memakai Modal (4.7). Pola footer: Batal (outline) + aksi utama; aksi destruktif memakai varian danger; error inline `Alert danger` di atas form; loading menonaktifkan Batal & submit; setelah sukses toast + refetch/refresh.

### 7.1 Tambah Proyek Baru (NewProjectDialog)

- **Trigger:** ADMIN di `/` atau `/daftar-proyek` / empty state.
- **Modal size:** `lg`, title "Tambah Proyek Baru", description "Satu master proyek memiliki lima divisi standar (A–E) dan satu kontrak utama."
- **Sections:**
  1. **Identitas Proyek:** Kode Proyek* (placeholder `F2M-FMR-002`), Status (select), Nama Proyek* (placeholder `Fairfield Merauke - Tahap 2`), Lokasi (placeholder `Merauke, Papua Selatan`), Nama Owner (placeholder `PT. Alkonusa Teknik Inti`), Tanggal Mulai (`date`).
  2. **Rentang Cash Flow & Lead-Time:** Periode Awal (bulan+tahun), Periode Akhir (bulan+tahun).
  3. **Kontrak Utama:** Nama Kontrak*, Nilai Kontrak (Rp)* (inputMode decimal, hint "Angka tanpa pemisah ribuan, maksimal 2 desimal.", placeholder `68376899600`), DP (%), Retensi (%), Tanggal Kontrak (`date`), Pembayaran DP (bulan+tahun, opsional, hint "Opsional — bulan penerimaan DP awal.").
- **Footer:** Batal + **Simpan & Buka Workspace** (submit, loading).
- **Sukses:** toast `Proyek "{nama}" berhasil dibuat dan siap dibuka.` lalu buka workspace proyek baru.
- **Error:** field errors dari `422` (`fieldErrorMessage`); global Alert "Gagal menyimpan proyek".

### 7.2 Tambah / Ubah Item Anggaran (BudgetItemDialog)

- **Trigger:** PURCHASING/ADMIN di tab Pengadaan (global/divisi/item).
- **Modal:** md; title "Tambah Item Anggaran (PB)" atau "Ubah Item Anggaran"; desc "Nilai PB hanya dihitung satu kali, sedangkan PO dapat dipecah menjadi beberapa transaksi."
- **Fields:** Divisi Pekerjaan* (select), Kode Item* (placeholder `C-01`), Deskripsi* (placeholder `Pekerjaan struktur beton K-350`), Spesifikasi (placeholder "Opsional — detail teknis material"), Nilai PB (Rp)*, Nilai PN (Rp) (hint Opsional), Urutan.
- **Footer:** Batal + Simpan (loading). Error "Gagal menyimpan item anggaran", field error mapping, toast sukses.

### 7.3 Tambah / Ubah PO + Termin (PurchaseOrderDialog)

- **Trigger:** PURCHASING/ADMIN (tambah PO, ubah PO) atau PIC/PM (atur MOS).
- **Modal:** lg; title dinamis; desc kontekstual (item / mode edit / ubah MOS).
- **Fields:** Status PO (select FORECAST (estimasi) / PO RESMI (bernomor)), Nomor PO (placeholder `PO/F2M/2026/001`, relevan untuk resmi), Merk / Brand, Supplier, Nilai PO (Rp), Target MOS (tanggal material siap).
- **Termin pembayaran:**
  - Mode draft (PO baru): editor termin (`po-payment-terms-draft`) wajib minimal 1 termin (maks 20), total harus = nilai PO. Menampilkan badge status keseimbangan: balanced success, belum balanced warning/danger. Tombol tambah termin, hapus, distribusi sisa ke N termin; setiap termin: Label Termin*, Dasar (Persentase/Nominal), Nilai*/Persentase*, Metode (Transfer/Giro/Tunai), Rencana Bayar*, Catatan.
  - Mode edit PO: editor termin (`po-payment-terms-editor`), daftar termin tersimpan + form tambah/ubah; label/nominal; tombol simpan dengan loading; info jika termin aktif mengunci poValue.
  - Peringatan bila sebagian termin belum masuk jadwal / termin tidak seimbang → Alert warning "Sebagian termin belum masuk jadwal".
- **Footer:** Batal + Simpan (loading). Error field mapping; toast sukses/gagal.

### 7.4 Tambah / Ubah Kontrak (ContractDialog)

- **Trigger:** ADMIN di tab Master.
- **Modal:** md; title "Tambah Kontrak Addendum" atau "Ubah Kontrak"; desc "Nilai kontrak dipakai untuk perhitungan Cash In, DP awal, dan retensi."
- **Fields:** Tipe Kontrak (UTAMA/ADDENDUM), Nama Kontrak*, Nilai Kontrak (Rp)_, Tanggal Kontrak (`date`), DP (%)_, Retensi (%)*, Metode Penagihan (PROGRES_BULANAN / TERMIN_MILESTONE), TOP Penagihan (hari), Periode Retensi (bulan) (placeholder —), Bulan Pembayaran DP (select bulan + "—"), Tahun Pembayaran DP (select tahun + "—").
- **Footer:** Batal + Simpan (loading). Error "Gagal menyimpan kontrak" + field errors; toast.

### 7.5 Tambah Anggota Proyek (MemberDialog)

- **Trigger:** ADMIN di tab Master.
- **Modal:** sm; title "Tambah Anggota Proyek"; desc "Anggota hanya dapat mengakses proyek yang ditugaskan kepadanya."
- **Info Alert:** menjelaskan role global vs role proyek (bila perlu).
- **Fields:** Pengguna* (select user yang belum jadi anggota), Peran dalam Proyek (select role atau "— role global —").
- **Footer:** Batal + Tambah (loading). Error "Gagal menambah anggota"; toast.

### 7.6 Ajukan Tagihan (BillingSubmitDialog)

- **Trigger:** ADMIN/KEUANGAN di tab Billing (tombol Ajukan Tagihan).
- **Modal:** lg; title "Ajukan Tagihan"; desc "Persentase default adalah sisa delta realisasi periode; nominal netto dihitung otomatis setelah Pot. DP dan retensi."
- **Fields:** Kontrak* (select), Periode Tagihan* (select bulan progres yang ditagih), No. Invoice / BAPP*, Tanggal Ajuan* (`date`), Jatuh Tempo (`date`), Persentase yang Ditagih (%)*, Catatan (placeholder Opsional).
- **Validasi:** bila persentase melebihi sisa siap tagih → Alert warning "Melebihi sisa siap tagih" atau Alert "Override ADMIN" bila ADMIN diizinkan override; tampilkan perhitungan nominal netto otomatis; error field/global.
- **Footer:** Batal + Ajukan (submit, loading). Toast sukses + refresh daftar.

### 7.7 Catat Pembayaran Tagihan (BillingPaymentDialog)

- **Trigger:** ADMIN/KEUANGAN pada baris tagihan DIAJUKAN (di tab Billing & halaman Semua Tagihan).
- **Modal:** sm; title "Catat Pembayaran Tagihan"; desc "Status tagihan berubah menjadi LUNAS dan tanggal cair disimpan."
- **Fields:** Tanggal Cair* (`date`).
- **Footer:** Batal + simpan pembayaran (loading). Error "Gagal mencatat pembayaran"; toast sukses + refresh.

### 7.8 Aksi Termin PO (FinancePoActionDialog)

- **Trigger:** ADMIN/KEUANGAN di tab Cash Flow (Rincian Cash Out) atau halaman Semua PO; target harus memiliki `termId` dan sumber `TERM` (legacy schedule tidak bisa).
- **Title:** "Aksi Termin — {label}"; desc gabungan nomor PO • proyek.
- **Ringkasan target** (grid 4 kotak): Nominal, Status saat ini, Metode, Tanggal Efektif.
- **Aksi tersedia** berdasar status:
  - `BELUM_BAYAR` + metode `GIRO` → `serahkan-giro` ("Serahkan Giro"); selain itu → `bayar` ("Bayar Termin").
  - `GIRO_BEREDAR` → `cairkan-giro` ("Cairkan Giro"), `batalkan` ("Batalkan Status Pembayaran").
  - `LUNAS` → `batalkan`.
- **Field dinamis:**
  - `bayar`: Metode Pembayaran (Transfer/Tunai), Tanggal Bayar (hint kosong = hari ini WIB), Catatan (opsional max 300).
  - `serahkan-giro`: Nomor Giro* (placeholder `BG-001`), Tanggal Jatuh Tempo / Cair Giro* (`date`), Catatan.
  - `cairkan-giro`: Tanggal Cair Giro (hint kosong = jatuh tempo giro, tampilkan tanggalnya), Catatan.
  - `batalkan`: Alert warning "Konfirmasi pembatalan" — status kembali ke Belum Bayar, nomor giro & tanggal pembayaran dihapus; ditolak bila periode snapshot.
- **Footer:** Batal + tombol submit (label aksi; variant danger untuk batalkan, loading).
- **Sukses:** toast sesuai aksi (mis. "Termin berhasil ditandai Lunas.", "Giro berhasil diserahkan dan berstatus Giro Beredar.", "Giro berhasil dicairkan dan termin berstatus Lunas.", "Status pembayaran termin berhasil dikembalikan ke Belum Bayar."); error "Gagal memproses aksi termin" + pesan server (409/422 ditampilkan jelas).

### 7.9 Tambah / Ubah Anggota (UserDialog)

- **Trigger:** ADMIN di `/admin/users`.
- **Modal:** md; title "Tambah Anggota" / "Ubah Anggota"; desc kontekstual.
- **Fields:** Nama Lengkap* (placeholder `mis. Budi Santoso`), Username* (placeholder `mis. budi.santoso`, hint aturan), Password (tambah) / Reset Password (edit, placeholder ••••), Role Global* (select semua role), Status Akun (checkbox/switch; hint "Akun nonaktif tidak dapat login.").
- **Footer:** Batal + Simpan (loading). Error "Gagal menambah/memperbarui anggota"; toast sukses.

### 7.10 Password Sementara (TemporaryPasswordDialog)

- **Trigger:** setelah ADMIN mereset password user.
- **Modal:** title "Password Sementara"; desc "Password akun @{username} telah direset."
- **Konten:** Alert warning "Salin sekarang" (password sementara hanya tampil sekali), kotak kode password mono, tombol **Salin** (outline sm; feedback toast/berhasil).
- **Footer:** Tutup.

### 7.11 Ganti Password (ChangePasswordButton/Dialog)

- **Trigger:** tombol header "Ganti Password" (semua role).
- **Modal:** md; title "Ganti Password"; desc "Verifikasi password saat ini, lalu tentukan password baru."
- **Fields:** Password Saat Ini*, Password Baru*, Konfirmasi Password Baru* (semua type password + show/hide bila diinginkan); validasi di klien + server.
- **Feedback:** Alert success "Password berhasil diubah." atau error danger; toast sukses `Password berhasil diubah.`; error validasi toast danger + inline.
- **Footer:** Batal + Simpan (loading).

---

## 8. State & Feedback Matrix

| State               | Tampilan                                                                                           | Contoh                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Memuat data awal    | Halaman tetap terstruktur; teks "Memuat ..." di area terkait; tombol aksi loading                  | Notifikasi, snapshot, filter reload                                                                                         |
| Memuat aksi         | Tombol `loading` (spinner + disabled), Batal disabled                                              | Simpan, hapus, ajukan, bayar                                                                                                |
| Sukses              | Toast success (hijau) + data segar/refresh; bila perlu Alert success inline                        | "Proyek berhasil dibuat...", "Password berhasil diubah.", "Termin berhasil ditandai Lunas."                                 |
| Kosong              | `EmptyState` dashed + judul + penjelasan + CTA bila user berwenang                                 | "Belum ada proyek", "Belum ada item anggaran", "Belum ada tagihan", "Belum ada snapshot", "Belum ada pengingat jatuh tempo" |
| Error validasi      | `Alert danger` global + pesan di bawah field (`Field error`); input tidak hilang                   | Form tambah proyek, kontrak, PO, user                                                                                       |
| Error server/API    | `Alert danger` di card/modal + toast danger; selalu berbahasa Indonesia; fallback pesan jelas      | Gagal memuat daftar PO, gagal menyimpan, 403/409/422                                                                        |
| Peringatan          | `Alert warning` (amber) dengan ikon                                                                | Likuiditas, catatan pengadaan, defisit kas, termin belum masuk jadwal, pembatalan                                           |
| Info                | `Alert info` (sky) atau HelperBanner                                                               | Periode terkunci, snapshot immutable, lupa password                                                                         |
| Terkunci (snapshot) | Ikon kunci + badge "Periode sudah ditutup (Snapshot)" + tooltip; tombol bayar/ubah status disabled | Cash flow & termin                                                                                                          |
| Read-only           | Badge "Read-only"/"Akses baca", input disabled, tombol mutasi tidak tampil                         | Master non-admin, Closing non-finance                                                                                       |
| Terlarang           | Halaman Akses ditolak (Alert danger + tombol kembali)                                              | Finance/Admin role salah                                                                                                    |
| Defisit             | Sel merah `.deficit-cell`, badge "Defisit", Alert danger peringatan                                | Matriks cash flow                                                                                                           |
| Overdue             | Badge danger "Overdue"/"Jatuh tempo", KPI warning                                                  | Semua PO, Semua Tagihan, Notifikasi                                                                                         |

**Pola pesan error:** sebutkan apa yang gagal dan tindakan berikutnya, mis. "Gagal memuat daftar PO", "Waktu permintaan habis (15 detik)...", "Tidak dapat terhubung ke server...", "Username atau password salah. Periksa kembali isian Anda." Jangan pernah `catch` kosong.

---

## 9. Aksesibilitas (Wajib)

1. **Struktur semantik:** satu `h1` per halaman; `main#konten-utama`; skip link fokus terlihat; `nav aria-label="Navigasi samping"`; `footer`.
2. **Navigasi:** `aria-current="page"` untuk menu aktif; sidebar toggle `aria-expanded` + `aria-controls`; drawer `role="dialog" aria-modal="true"`; Escape menutup drawer dan mengembalikan fokus.
3. **Tab workspace:** `role="tablist"`, `role="tab"`, `aria-selected`, `aria-label`; dukung navigasi keyboard fokus (tab bisa diaktifkan via Enter/Space sebagai button; idealnya panah kiri/kanan jika diimplementasikan).
4. **Dialog:** `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `aria-describedby`, fokus pindah ke dialog, Escape menutup, fokus kembali ke pemicu, scroll body terkunci.
5. **Form:** setiap kontrol punya `<label>` via `Field`; required ditandai `*`; error dihubungkan secara visual dan sebisa mungkin `aria-describedby`/`aria-invalid`; placeholder bukan pengganti label.
6. **Tombol ikon saja:** wajib `aria-label` (mis. tombol tutup, toggle password, bell, collapse sidebar) dan `title`.
7. **Status & feedback:** `Alert` warning/danger `role="alert"`, info/success `role="status"`; toast danger `role="alert"` + `aria-live="assertive"`, lainnya polite; jangan hanya mengandalkan warna.
8. **Grafik:** container `role="img"` + `aria-label` deskriptif; data tabel di bawah grafik menjadi alternatif tekstual; empty state `role="status"`.
9. **Tabel:** header `<th scope="col">`/`row`; caption sr-only untuk matriks kompleks; tombol aksi punya teks (bukan ikon tanpa label).
10. **Progress:** `role="progressbar"` + `aria-valuemin/max/now/valuetext` + label.
11. **Kontras:** teks slate-900/600 di atas putih/slate-50; jangan menurunkan kontras teks penting; warna badge memiliki teks gelap di latar terang.
12. **Motion:** `prefers-reduced-motion` menonaktifkan animasi/transisi.
13. **Fokus:** semua elemen interaktif punya `focus-visible` outline; jangan `outline-none` tanpa pengganti.
14. **Target sentuh:** tombol minimal tinggi 36–40px; ikon aksi diberi padding cukup.

---

## 10. Copywriting & Bahasa

- **Bahasa:** Indonesia baku, ringkas, sopan, tanpa singkatan tidak resmi di label utama.
- **Kapitalisasi:** Judul halaman Title Case; label field Sentence case; tombol Title Case singkat; badge status sesuai label baku (`FORECAST`, `PO RESMI`, `Lunas`, `Overdue`).
- **Istilah baku:** "Proyek", "Kontrak", "Item Anggaran (PB)", "Purchase Order (PO)", "Termin", "Target MOS", "Cash In", "Cash Out", "Snapshot", "Tutup Periode", "Rencana", "Realisasi", "Rekonsiliasi CQ = 0".
- **Konfirmasi destruktif:** gunakan pertanyaan spesifik yang menyebut objek & dampak, mis. `Hapus kontrak "...?"`, `Hapus item "..." beserta N PO dan seluruh jadwal pembayarannya?`, `Keluarkan {nama} dari proyek ini?`, `Hapus {label} beserta seluruh termin/jadwal pembayarannya?`.
- **Empty state:** selalu jelaskan penyebab dan langkah berikutnya; bedakan copy untuk role berwenang vs tidak.
- **Error:** jangan menyalahkan pengguna; berikan langkah perbaikan. Contoh: "Gagal memuat ... Silakan coba lagi."; error koneksi sesuai `apiRequest`.
- **Tooltip/title:** digunakan untuk memperjelas badge/metadata (mis. "Peran efektif Anda pada proyek ini", "Rekonsiliasi total jadwal bayar terhadap nilai PO", "Periode sudah ditutup (Snapshot).").
- **Format angka:** selalu lewat formatter; jangan menulis `Rp` manual di JSX.

---

## 11. Responsif & Perilaku Khusus

- **Tabel lebar** (min-width 620–1320px) wajib dibungkus `overflow-x-auto` / `.matrix-scroll`; header tetap terbaca; jangan memaksa wrap yang merusak angka.
- **Matriks cash flow** memakai sticky kolom pertama + header sticky; scrollbar terlihat; bayangan tepi menunjukkan ada konten tersembunyi.
- **Form panjang** (New Project, PO, Billing) dipecah per section dengan judul kecil uppercase; di mobile menjadi 1 kolom.
- **Modal** di mobile: padding 4, body scroll sendiri max-h 70vh; tombol footer wrap.
- **Font size & zoom:** tidak mengunci `maximum-scale`; layout tahan zoom 200% (min-width tabel di dalam scroll).
- **Print/export:** export data memakai tombol Excel (unduh blob), bukan print halaman. File Excel memakai data server yang sama dengan tabel.
- **State collapse sidebar** disimpan di localStorage; kegagalan storage diabaikan dan fallback expanded.

---

## 12. Testing & Verifikasi QA

### 12.1 Automated (minimal)

- **UI primitives:** tombol default `type="button"`, loading guard, toast role/aria, modal fokus/Escape.
- **RBAC nav:** `visibleNavigationFor` per role; sidebar test memastikan menu terlarang tidak tampil.
- **Halaman/form:** test komponen untuk tombol & dialog penting (sudah ada pola di `__tests__` project ini: `project-member-buttons.test.tsx`, `finance-*`, `billing-*`, `procurement-buttons`, `notification-bell`, `rbac-navigation`, `sidebar`, `toast`, `button`, `portfolio-*`, `realization-matrix`, dll.).
- **Engine:** perubahan di `src/core/engine/` wajib `vitest run`; UI tidak boleh menduplikasi perhitungan.
- **Typecheck:** `tsc --noEmit`; **build:** `next build` sebelum selesai (bila diminta/task final).

### 12.2 Manual checklist per halaman

- [ ] Buka tiap route dengan role yang tepat dan role yang ditolak → tampilan sesuai matriks.
- [ ] Cek semua empty state dengan data kosong (bila memungkinkan via dev seed/fixture).
- [ ] Cek error: matikan server / kirim nilai invalid → Alert + toast + field error.
- [ ] Submit form dua kali cepat → hanya satu request (loading guard).
- [ ] Escape menutup modal; fokus kembali ke pemicu; Tab berputar di area wajar.
- [ ] Mobile 375px: drawer menu, tabel scroll, tombol tidak terpotong.
- [ ] Desktop 1440px: max-width, sidebar collapse, state collapse tersimpan setelah reload.
- [ ] Angka: format Rupiah/persen/tanggal benar; kolom rata kanan; `tabular-nums`.
- [ ] Status warna + teks tidak ambigu (defisit, overdue, lunas, forecast, terkunci).
- [ ] Grafik: aria-label, empty state, toggle tampilkan/sembunyikan, tooltip menampilkan Rupiah.
- [ ] Notification bell: unread badge, tandai dibaca (role tepat), klik item menuju tab yang benar.
- [ ] Export Excel mengunduh file valid sesuai filter aktif/role.

### 12.3 Cek dengan skill `ui-ux-pro-max`

- Jalankan pencarian skill untuk style, palet, font pairing, UX guidelines (form, table, modal, feedback, responsive, accessibility), dan bandingkan dengan implementasi.
- Validasi kontras, hierarki tipografi, konsistensi spacing/radius, dan pola interaksi terhadap rekomendasi skill.
- Catat deviasi yang disengaja (mis. palet indigo/slate dipertahankan karena brand/legacy) agar tidak "diperbaiki" sembarangan.

---

## 13. Prompt Siap Pakai untuk AI Agent di Project Lain

Salin blok berikut ke AI agent target (sesuaikan bagian `[...]`):

```text
Kamu adalah senior full-stack engineer + UI/UX designer. Aktifkan dan gunakan skill `ui-ux-pro-max` untuk memilih/memvalidasi style, palet warna, tipografi, spacing, komponen, UX guidelines, responsive, dan aksesibilitas.

TUGAS:
Buat ulang UI/UX aplikasi [NAMA PROJECT] mengikuti spesifikasi lengkap di dokumen `UI_UX_SPEC.md` (sertakan file ini di root project). Dokumen tersebut mendefinisikan:
- design token (warna, tipografi, spacing, radius, shadow, z-index, motion),
- komponen UI primitif (Button, Badge, Card, KpiCard, Alert/EmptyState, HelperBanner, Field/Input/Select/Textarea, Modal, Toast, ProgressBar, tabel, chart),
- App Shell (header, sidebar RBAC yang bisa diciutkan, drawer mobile, footer, skip link, notification bell),
- seluruh halaman & tab: [daftar route project target],
- seluruh dialog & alur form,
- matriks role/RBAC,
- state loading/kosong/error/sukses/read-only/terkunci/defisit,
- aturan format angka Indonesia, copywriting, aksesibilitas, responsif, dan checklist QA.

CARA KERJA:
1. Baca `UI_UX_SPEC.md` sampai selesai.
2. Petakan domain project: ganti nama aplikasi, route, role, label bisnis, dan aturan bisnis bila berbeda; pertahankan pola UI/UX dan kualitasnya.
3. Gunakan `ui-ux-pro-max` untuk memilih style yang sesuai (untuk aplikasi finansial/operasional: clean enterprise dashboard, light theme, aksen indigo, permukaan putih, data-dense namun terbaca) dan untuk memvalidasi keputusan desain.
4. Implementasikan berurutan: token & CSS global → komponen UI → shell & navigasi RBAC → halaman-halaman → dialog & alur → states → tes.
5. Setiap halaman wajib lengkap: heading, deskripsi, aksi sesuai role, KPI/banner bila relevan, tabel/grid dengan overflow horizontal, empty state, error state, loading state, feedback toast, dan aksesibilitas (label, aria, fokus, Escape, skip link).
6. Jangan memakai `number` untuk kalkulasi uang; gunakan engine desimal project. Jangan menaruh logika bisnis di komponen UI.
7. Jangan menyalin buta warna/route/istilah F2M; adaptasi ke brand dan domain project target, tetapi pertahankan struktur, pola komponen, state, dan standar kualitas dari `UI_UX_SPEC.md`.
8. Verifikasi: typecheck, unit/component test, build, dan cek manual keyboard/responsif. Laporkan apa yang sudah dibuat, apa yang diadaptasi, dan risiko/limitasi.

OUTPUT YANG DIHARAPKAN:
- Kode implementasi lengkap, konsisten dengan struktur project target.
- Daftar route/halaman yang selesai beserta status verifikasi.
- Catatan deviasi dari `UI_UX_SPEC.md` (jika ada) beserta alasannya.
```

---

## 14. Referensi Cepat Route & File

| Route                  | Komponen utama                                                            | Metadata title               | Role                                 |
| ---------------------- | ------------------------------------------------------------------------- | ---------------------------- | ------------------------------------ |
| `/login`               | `LoginForm`, `login/page.tsx`                                             | Masuk                        | Publik                               |
| `/`                    | `PortfolioDashboard`, `PortfolioCashFlowChart`, `PortfolioCashFlowMatrix` | F2M Alkonusa Group / default | Semua                                |
| `/daftar-proyek`       | `ProjectListCard`                                                         | Daftar Proyek                | Semua                                |
| `/projects/[id]`       | `ProjectWorkspace` + 5 tab                                                | Workspace Proyek             | Anggota/ADMIN/DIREKSI                |
| `/finance/po`          | `FinancePoView`, `FinancePoActionDialog`                                  | Semua PO                     | ADMIN, DIREKSI, KEUANGAN, PURCHASING |
| `/finance/tagihan`     | `FinanceBillingView`                                                      | Semua Tagihan                | ADMIN, DIREKSI, KEUANGAN, PIC_PROYEK |
| `/admin/users`         | `UserManagement`, `UserDialog`, `TemporaryPasswordDialog`                 | Kelola Anggota               | ADMIN                                |
| `/admin/activity-logs` | `ActivityLogViewer`                                                       | Activity Log                 | ADMIN                                |

**Komponen primitif:** `src/components/ui/{button,badge,card,kpi-card,alert,helper-banner,field,modal,toast,progress-bar}.tsx`  
**Layout:** `src/components/layout/{app-shell,app-header,sidebar,notification-bell,logout-button}.tsx`  
**Format & role:** `src/lib/format.ts`, `src/lib/roles.ts`, `src/lib/app-navigation.ts`, `src/lib/api.ts`  
**Global CSS:** `src/app/globals.css` (token font, base, `.scroll-shadow`, `.matrix-scroll`, `.sticky-col`, `.matrix-head`, `.deficit-cell`, `.toast-enter`, `.morph-blob`, `.num`)

---

## 15. Changelog

| Tanggal     | Versi | Perubahan                                                                                                                                                    |
| ----------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 30 Des 2026 | 1.0   | Dokumen awal: spesifikasi lengkap design system, shell, seluruh halaman/tab, dialog, RBAC, state, aksesibilitas, responsif, QA, dan prompt handoff AI agent. |

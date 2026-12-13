# ETERA — Enterprise Resource Planning

ETERA adalah aplikasi ERP multi-perusahaan untuk bisnis yang sedang berkembang. Inventori, penjualan, pembelian, keuangan, SDM/penggajian, tim & peran, tugas, dan laporan disatukan dalam satu dashboard. Setiap perusahaan (workspace) punya datanya sendiri dan tidak bisa melihat data perusahaan lain.

> **Status: prototipe / demo.** Seluruh data disimpan **di memori server** (tanpa database) dan akan kembali ke kondisi awal setiap kali backend dimulai ulang. Lihat bagian [Menuju produksi](#menuju-produksi).

---

## Daftar isi

1. [Fitur utama](#fitur-utama)
2. [Arsitektur](#arsitektur)
3. [Teknologi](#teknologi)
4. [Struktur proyek](#struktur-proyek)
5. [Prasyarat](#prasyarat)
6. [Instalasi & menjalankan](#instalasi--menjalankan)
7. [Variabel lingkungan](#variabel-lingkungan)
8. [Akun demo](#akun-demo)
9. [Autentikasi & sesi](#autentikasi--sesi)
10. [Peran & izin (RBAC)](#peran--izin-rbac)
11. [Referensi API backend](#referensi-api-backend)
12. [Halaman frontend](#halaman-frontend)
13. [Alur data](#alur-data)
14. [Skrip npm](#skrip-npm)
15. [Pemecahan masalah](#pemecahan-masalah)
16. [Menuju produksi](#menuju-produksi)

---

## Fitur utama

| Modul | Kemampuan |
|---|---|
| **Dashboard** | Aksi cepat, KPI bisnis, grafik penjualan, produk terlaris, stok menipis, order tertunda, faktur belum dibayar (widget tampil sesuai izin) |
| **Sales** | Pelanggan, pesanan penjualan, perubahan status, pencatatan pembayaran, alokasi gudang |
| **Purchasing** | Supplier, purchase order (PO), penerimaan barang (parsial/penuh), pembayaran tagihan supplier |
| **Inventory** | Produk, kategori & satuan, multi-gudang, penyesuaian/hitung stok, nilai stok & harga modal |
| **Finance** | Piutang & hutang (faktur/tagihan turunan otomatis), arus kas, rekening, transaksi manual |
| **HR** | Data karyawan, cuti, pembuatan akun login karyawan, reset password, penggajian bulanan |
| **Salary** | Riwayat & status gaji pribadi per bulan |
| **Team & Roles** | Anggota tim, undangan, suspend/hapus, izin per peran, peran (divisi) khusus + ketua divisi |
| **Tasks** | Penugasan ke staf; ketua divisi memantau timnya |
| **Reports** | Laporan penjualan, keuangan, dan SDM |
| **Settings** | Profil perusahaan (pajak, prefiks faktur, mata uang), notifikasi, tema warna per akun, log aktivitas, tentang |
| **Landing page** | Hero, About, Steps, Pricing & FAQ (konten dari backend, dengan cadangan statis) |
| **Sign Up** | Mendaftarkan perusahaan baru (kosong) dengan pendaftar sebagai Owner |

Semua angka (invoice, kas, stok, laporan) **diturunkan** dari catatan dasar (order, PO, pembayaran, karyawan) sehingga selalu konsisten antarhalaman.

---

## Arsitektur

```
 Browser ──► Next.js (frontend)  ──────────►  Express (backend)
             • Server Components               • x-api-key  (middleware)
             • Route Handlers (/api/*)         • x-user-email (identitas akun)
             • cookie sesi httpOnly            • RBAC + validasi
               (HMAC-SHA256)                   • Store in-memory per perusahaan
```

Prinsip penting:

- **Browser tidak pernah berbicara langsung ke backend.** Semua panggilan lewat server Next.js (Server Component atau Route Handler), sehingga `API_SECRET_KEY` tidak pernah sampai ke browser.
- **Identitas akun** ditentukan dari cookie sesi bertanda tangan di sisi server Next.js, lalu diteruskan ke backend sebagai header `x-user-email`.
- **Isolasi multi-perusahaan.** Backend memanggil `activate(workspaceId)` pada setiap request berdasarkan email, sehingga `orders`, `products`, dst. menunjuk ke data perusahaan yang benar.
- **Satu sumber data.** `src/store` menyimpan catatan dasar; `rebuild()` menurunkan sisanya.

Alur aksi tulis (contoh membuat order):

```
Komponen client → sendApi("POST","sales/orders") → /api/dashboard/[...path] (Next)
  → cek cookie sesi → fetch backend + x-api-key + x-user-email
  → backend: cek perusahaan & izin → act.createOrder() → { success, data }
  → router.refresh() → halaman mengambil ulang data dari server
```

---

## Teknologi

**Backend** (`backend/`)

- Node.js, TypeScript (`strict`, modul `NodeNext`, target ES2020)
- Express 5, CORS, dotenv
- `tsx` untuk mode pengembangan

**Frontend** (`frontend/`) — disimpulkan dari kode sumber

- Next.js (App Router; memakai `LayoutProps`, `proxy.ts`, dan Cache Components → Next.js 16)
- React 19, TypeScript
- Tailwind CSS v4 (`@import "tailwindcss"`)
- `lucide-react` (ikon), `next/font` (Geist & Geist Mono)

---

## Struktur proyek

```
.
├── backend/
│   ├── .env                      # PORT, API_SECRET_KEY (jangan di-commit)
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── server.ts             # entry point (listen 0.0.0.0)
│       ├── app.ts                # Express app, CORS, JSON 8 MB, daftar route
│       ├── middlewares/
│       │   └── apiKeyMiddleware.ts   # validasi header x-api-key
│       ├── routes/
│       │   ├── dashboardRoutes.ts    # semua endpoint dashboard (GET + mutasi)
│       │   ├── signInRoutes.ts       # login + pembatasan percobaan gagal
│       │   ├── signUpRoutes.ts       # pendaftaran perusahaan + rate limit IP
│       │   ├── heroRoutes.ts / aboutRoutes.ts / stepsRoutes.ts / pricingFaqRoutes.ts
│       │   └── userRoutes.ts         # contoh data statis
│       ├── data/dashboard/       # pembangun payload tiap halaman (GET)
│       │   ├── config.ts, defaultPermissions.ts, main.ts, finance.ts, hr.ts, ...
│       ├── store/                # sumber data tunggal + logika bisnis
│       │   ├── index.ts          # registry perusahaan, activate(), rebuild()
│       │   ├── actions.ts        # semua aksi tulis + validasi + cek izin
│       │   ├── factories.ts      # 3 perusahaan demo + blankWorkspace()
│       │   ├── accounts.ts       # Sign Up perusahaan baru
│       │   ├── credentials.ts    # password in-memory (demo)
│       │   ├── identity.ts       # skema email & ID karyawan
│       │   ├── roles.ts, taskAccess.ts, payroll*.ts, calc.ts, events.ts, ...
│       │   └── seed/             # data awal (sales, purchasing, finance, hr, inventory, members)
│       └── types/dashboard/      # tipe TypeScript per modul
│
└── frontend/
    ├── app/
    │   ├── page.tsx              # landing page
    │   ├── layout.tsx            # layout root + font
    │   ├── globals.css           # Tailwind + variabel tema
    │   ├── auth/signIn | signUp  # halaman autentikasi
    │   ├── api/
    │   │   ├── auth/signIn | signUp | signOut/route.ts
    │   │   └── dashboard/[...path]/route.ts   # proxy aksi ke backend
    │   └── dashboard/            # halaman aplikasi (lihat tabel di bawah)
    ├── components/               # komponen per modul + ui/ + sections/ + dashboard/
    ├── lib/
    │   ├── api.ts                # fetchDashboard() untuk Server Component
    │   ├── client-api.ts         # sendApi() & useApi() untuk komponen client
    │   ├── auth.ts, session-token.ts, session.ts
    │   ├── landing.ts            # fetch konten landing + fallback
    │   ├── content.ts            # konten statis cadangan
    │   ├── theme.ts, image.ts
    └── public/                   # aset statis
```

---

## Prasyarat

- **Node.js ≥ 20** dan **npm**
- Dua terminal (satu untuk backend, satu untuk frontend)

---

## Instalasi & menjalankan

### 1. Backend

```bash
cd backend
npm install
```

Buat `backend/.env`:

```env
PORT=3001
API_SECRET_KEY=ganti-dengan-string-acak-yang-panjang
# opsional: batas jumlah perusahaan (default 10)
# MAX_WORKSPACES=10
```

Jalankan:

```bash
npm run dev        # mode pengembangan (hot reload)
# atau produksi:
npm run build && npm start
```

Cek: `curl http://localhost:3001/` → `{"message":"Enterprise Management API is running!"}`

### 2. Frontend

```bash
cd frontend
npm install
```

Buat `frontend/.env.local`:

```env
API_URL=http://localhost:3001
API_SECRET_KEY=ganti-dengan-string-acak-yang-panjang   # HARUS sama dengan backend
```

Jalankan:

```bash
npm run dev        # http://localhost:3000
```

Buka `http://localhost:3000`, klik **Start Now** atau masuk lewat `/auth/signIn` dengan [akun demo](#akun-demo).

> ⚠️ **Catatan untuk repositori ini:** arsip frontend yang diterima **tidak menyertakan** `package.json`, `next.config.*`, `tsconfig.json`, dan `proxy.ts` (padahal kode merujuk ke `proxy.ts`). Sebelum `npm install` frontend, pastikan file-file tersebut ada. Jika perlu membuat dari nol:
> ```bash
> npm install next@latest react@latest react-dom@latest lucide-react
> npm install -D typescript @types/node @types/react @types/react-dom tailwindcss @tailwindcss/postcss
> ```
> lalu tambahkan skrip `dev`, `build`, `start` (`next dev|build|start`), `postcss.config.mjs` berisi plugin `@tailwindcss/postcss`, dan alias path `@/*` → `./*` di `tsconfig.json`. Folder `scripts/` pada frontend saat ini kosong.

---

## Variabel lingkungan

| Variabel | Lokasi | Wajib | Default | Keterangan |
|---|---|---|---|---|
| `PORT` | backend | Tidak | `3001` | Port Express |
| `API_SECRET_KEY` | backend | **Ya** | — | Kunci yang harus dikirim di header `x-api-key`. Tanpa ini semua `/api/*` membalas 500 |
| `MAX_WORKSPACES` | backend | Tidak | `10` | Batas total perusahaan (termasuk 3 demo) agar Sign Up tidak menghabiskan memori |
| `API_URL` | frontend | Tidak | `http://localhost:3001` | Alamat backend (hanya dibaca server Next.js) |
| `API_SECRET_KEY` | frontend | **Ya** | — | Harus identik dengan backend; juga dipakai menandatangani cookie sesi |

> Jangan pernah memberi awalan `NEXT_PUBLIC_` pada `API_SECRET_KEY`, dan jangan meng-commit file `.env`.

---

## Akun demo

Semua akun demo memakai password **`Etera123`**.

| Perusahaan | Email (Owner) | Gambaran |
|---|---|---|
| Toko Rina | `tokorina@tokorina.etera` | Kopi & teh, 12 karyawan, data dan riwayat paling lengkap |
| Kawan Group | `kawangroup@kawangroup.etera` | Distributor bahan bangunan, 8 karyawan |
| Kopi Senja Roastery | `kopisenja@kopisenja.etera` | Roastery kecil, 4 karyawan |

**Skema email:**

- Akun utama perusahaan: `<slug>@<slug>.etera` (mis. "Kawan Group" → `kawangroup@kawangroup.etera`).
- Akun karyawan: `<namadepan><IDkaryawan>@<slug>.etera`, dengan ID karyawan = `DDMMYY` tanggal bergabung + nomor urut 4 digit (mis. `susanti1110260001@kawangroup.etera`). Email karyawan lain dapat dilihat di halaman **HR** atau **Team**.

**Sign Up** membuat perusahaan baru yang kosong. Email Owner dibuat otomatis dari nama perusahaan dan ditampilkan setelah pendaftaran.

---

## Autentikasi & sesi

1. Form Sign In mengirim `POST /api/auth/signIn` (Next.js) → diteruskan ke `POST /api/signIn` (backend).
2. Jika berhasil, Next.js memasang cookie **`etera_session`**: `httpOnly`, `sameSite=lax`, `secure` di production, berisi `payload.tanda-tangan` (HMAC-SHA256 dengan `API_SECRET_KEY`).
3. Masa berlaku: **30 hari** bila "Remember me", selain itu cookie sesi (hilang saat browser ditutup, maksimal 12 jam).
4. Setiap halaman dashboard & aksi tulis memverifikasi token, lalu mengirim email ke backend lewat `x-user-email`.
5. Backend menolak (`401`) bila akun tidak ada, tidak aktif (suspend/diundang), atau perusahaannya tidak ditemukan.

Perlindungan bawaan:

- **Pembatasan login:** 5 percobaan gagal per email → terkunci 15 menit (HTTP 429).
- Perbandingan password dengan waktu konstan (`timingSafeEqual`) dan tetap dijalankan walau email tidak ada (mencegah user enumeration via timing).
- Akun yang dinonaktifkan hanya diberi tahu alasannya bila password benar.
- **Rate limit Sign Up:** 5 pendaftaran per jam per IP.
- Aturan password Sign Up: 8–100 karakter, mengandung huruf dan angka.

---

## Peran & izin (RBAC)

**Peran bawaan:** `owner`, `admin`, `hr`, `manager`, `finance`, `staff`. Owner/Admin dapat membuat peran (divisi) baru dan menunjuk ketua divisinya.

- **Owner dan Admin selalu memiliki izin penuh** dan tidak dapat diubah lewat tabel izin.
- Tiga izin wajib untuk semua akun: `dashboard:view`, `tasks:view`, `salary:view`.
- Setiap perusahaan memulai dari izin bawaan (`data/dashboard/defaultPermissions.ts`) dan Owner/Admin dapat mengubahnya di **Team & Roles**.
- Izin dapat juga diatur per akun (`member.access`) saat membuat/mengubah anggota.

Izin per modul (ringkas):

| Modul | Izin |
|---|---|
| Dashboard | `dashboard:view`, widget `kpi:*`, `chart:sales`, `products:top`, `stock:low`, `orders:pending`, `invoices:unpaid`, `activity:view`, `billing:plan`, `onboarding:view` |
| Inventory | `inventory:view`, `:manage`, `:adjust`, `:cost` |
| Sales | `sales:view`, `:create`, `:manage`, `:payment`, `:all` |
| Purchasing | `purchasing:view`, `:create`, `:manage`, `:receive`, `:payment`, `:all` |
| Finance | `finance:view`, `finance:receivables`, `finance:cashflow` |
| HR | `hr:view`, `hr:manage`, `hr:payroll` |
| Lainnya | `reports:view`, `team:manage`, `team:roles`, `settings:view`, `settings:company`, `tasks:view`, `tasks:all`, `salary:view` |

Izin ditegakkan **di server** pada setiap endpoint (GET membaca halaman → `403` bila tidak berhak; mutasi → `403`). Menu frontend hanyalah kenyamanan tampilan.

---

## Referensi API backend

Semua endpoint di bawah `/api` **wajib** header `x-api-key: <API_SECRET_KEY>`. Format respons: `{ "success": boolean, "data"?: ..., "message"?: string }`.

### Publik (hanya perlu API key)

| Method | Path | Deskripsi |
|---|---|---|
| GET | `/` | Health check (tanpa API key) |
| GET | `/api/hero` · `/api/about` · `/api/steps` · `/api/pricingFaq` | Konten landing page |
| GET | `/api/users` | Contoh data statis |
| POST | `/api/signIn` | `{ email, password }` → `{ name, email, role, company }` |
| POST | `/api/signUp` | `{ name, email, company, industry?, password }` → `201` akun Owner baru |

Industri valid pada Sign Up: `Retail`, `Food & Beverage`, `Manufacturing`, `Distribution`, `Services`, `Other`.

### Dashboard (`/api/dashboard/*`)

Membutuhkan tambahan header **`x-user-email`** milik anggota berstatus `active`; tanpa itu `401`.

**Pembacaan (GET)** — `config`, `main`, `finance`, `hr`, `inventory`, `purchasing`, `reports`, `sales`, `team`, `tasks`, `salary`, `salary/:month` (format `YYYY-MM`), `profile`, `settings`, `settings/about`, `settings/activity`, `settings/company`, `settings/notifications`, `settings/theme`, `me`.

**Penulisan**

| Modul | Endpoint | Izin |
|---|---|---|
| Sales | `POST sales/customers` | `sales:manage` |
| | `POST sales/orders` | `sales:create` |
| | `PATCH sales/orders/:id/status` | `sales:manage` |
| | `POST sales/orders/:id/payments` | `sales:payment` |
| Purchasing | `POST purchasing/suppliers` | `purchasing:manage` |
| | `POST purchasing/orders` | `purchasing:create` |
| | `PATCH purchasing/orders/:id/status` | `purchasing:manage` |
| | `POST purchasing/orders/:id/receipts` | `purchasing:receive` |
| | `POST purchasing/orders/:id/payments` | `purchasing:payment` |
| Inventory | `POST inventory/products` · `PATCH inventory/products/:id` | `inventory:manage` |
| | `POST inventory/adjustments` | `inventory:adjust` |
| Finance | `POST finance/payments` | `finance:receivables` |
| | `POST finance/transactions` | `finance:cashflow` |
| HR | `POST hr/employees` · `PATCH hr/employees/:id` | `hr:manage` |
| | `POST hr/employees/:id/reset-password` | `hr:manage` |
| | `POST hr/leaves` · `PATCH hr/leaves/:id` | `hr:manage` |
| | `POST hr/payroll/pay` | `hr:payroll` |
| Team | `PATCH` / `DELETE team/members/:id` | `team:manage` |
| | `PUT team/permissions` | `team:roles` |
| | `POST team/roles` · `PATCH`/`DELETE team/roles/:id` | `team:roles` |
| Tasks | `POST tasks` · `PATCH`/`DELETE tasks/:id` | `tasks:view` + aturan di `store/taskAccess.ts` |
| Settings | `PUT settings/company` | `settings:company` |
| Akun sendiri | `PUT me/theme`, `PATCH me/profile`, `PUT me/preferences`, `POST me/password` | akun aktif |
| | `PUT me/notifications` | `settings:view` |

Contoh:

```bash
curl -X POST http://localhost:3001/api/signIn \
  -H "x-api-key: $API_SECRET_KEY" -H "Content-Type: application/json" \
  -d '{"email":"tokorina@tokorina.etera","password":"Etera123"}'

curl http://localhost:3001/api/dashboard/main \
  -H "x-api-key: $API_SECRET_KEY" -H "x-user-email: tokorina@tokorina.etera"
```

**Kode status umum:** `400` validasi gagal · `401` API key/akun tidak valid · `403` izin kurang · `409` konflik (mis. nama perusahaan sudah dipakai) · `429` terlalu banyak percobaan · `503` kuota perusahaan penuh.

---

## Halaman frontend

| Rute | Isi |
|---|---|
| `/` | Landing page (Hero, About, Steps, Pricing, FAQ, CTA, Footer) |
| `/auth/signIn`, `/auth/signUp` | Autentikasi |
| `/dashboard/main` | Ringkasan |
| `/dashboard/sales` | Penjualan |
| `/dashboard/purchasing` | Pembelian |
| `/dashboard/inventory` | Inventori |
| `/dashboard/finance` | Keuangan |
| `/dashboard/hr` | Karyawan, cuti, payroll |
| `/dashboard/hr/employees/new`, `/dashboard/hr/employees/[id]` | Tambah/ubah karyawan |
| `/dashboard/hr/payroll/pay` | Pembayaran gaji |
| `/dashboard/salary`, `/dashboard/salary/[month]` | Gaji pribadi |
| `/dashboard/team` | Tim & peran |
| `/dashboard/tasks` | Tugas |
| `/dashboard/reports` | Laporan |
| `/dashboard/profile`, `/dashboard/profile/edit` | Profil |
| `/dashboard/settings` + `/company`, `/theme`, `/notifications`, `/activity`, `/about` | Pengaturan |
| `/test` | Halaman uji koneksi backend (`/api/users`) |

Tema: warna dikelola lewat variabel CSS (`--ink`, `--brand`, `--accent`, `--surface`, `--page`, `--line`, …) di `app/globals.css`; di dashboard nilainya ditimpa oleh tema pilihan akun (`lib/theme.ts`, mode terang/gelap).

---

## Alur data

- **Baca:** Server Component memanggil `fetchDashboard<T>(path)` (`lib/api.ts`) dengan `cache: "no-store"`.
- **Tulis:** komponen client memakai `useApi().send(method, path, body)` → `/api/dashboard/[...path]`; bila sukses, `router.refresh()` mengambil ulang data.
- **Landing:** `fetchLanding()` mengambil konten dari backend; bila backend mati/kunci salah, memakai konten bawaan `lib/content.ts` (halaman tidak crash).
- **Derivasi di backend** (`store/index.ts → rebuild()`):
  - order penjualan → faktur (Finance), pembayaran → kas masuk, order terkirim → stok keluar, penjualan → Reports & Dashboard
  - purchase order → tagihan, penerimaan → stok masuk, pembayaran supplier → kas keluar
  - karyawan (HR) → nama anggota tim
- **Waktu simulasi:** data demo dibuat untuk tanggal tetap **2026-11-27** (`store/clock.ts`); jam berjalan dari 10:45 saat server dinyalakan, zona WIB (+07:00).

---

## Skrip npm

**Backend**

| Skrip | Perintah | Fungsi |
|---|---|---|
| `npm run dev` | `tsx watch src/server.ts` | Server dev dengan auto-reload |
| `npm run build` | `tsc` | Kompilasi ke `dist/` |
| `npm start` | `node dist/server.js` | Jalankan hasil build |

**Frontend** — standar Next.js (`dev`, `build`, `start`), setelah `package.json` tersedia.

---

## Pemecahan masalah

| Gejala | Penyebab & solusi |
|---|---|
| Dashboard: "Can't load the dashboard" | Backend belum jalan / `API_URL` salah. Jalankan backend dan cek `curl localhost:3001/` |
| `401 Unauthorized: Invalid API Key` | `API_SECRET_KEY` frontend ≠ backend |
| `500 API security configuration error` | `API_SECRET_KEY` belum diisi di `backend/.env` |
| Landing page tampil tapi konten bawaan | Backend tidak terjangkau; periksa log server Next.js (`[landing] ...`) |
| Terpental ke Sign In terus | Cookie sesi tidak valid (kunci berubah) atau akun disuspend/dihapus |
| "Too many failed attempts" | Terkunci 15 menit; restart backend untuk mereset penghitung (in-memory) |
| Sign Up: "sign-ups are closed" | Batas `MAX_WORKSPACES` tercapai; naikkan nilainya atau restart backend |
| Data hilang setelah restart | Memang demikian: penyimpanan in-memory |

---

## Menuju produksi

Kode memberi catatan eksplisit tentang hal yang harus diganti sebelum dipakai sungguhan:

1. **Database** — ganti `activate(id)` dengan pengambilan data dari DB; tambahkan kolom `company_id` di setiap tabel.
2. **Password** — simpan hash (bcrypt/argon2), bukan teks biasa di `store/credentials.ts`.
3. **Sesi** — pakai library sesi/JWT terkelola dan simpan sesi di DB; backend sebaiknya memverifikasi token, bukan mempercayai `x-user-email` begitu saja.
4. **Rate limiting** — pindahkan penghitung login/sign-up (in-memory) ke penyimpanan terpusat (Redis/gateway).
5. **CORS** — saat ini `cors()` terbuka; batasi ke origin yang dipercaya (atau jaga backend hanya bisa dijangkau dari server Next.js).
6. **Rahasia** — gunakan `API_SECRET_KEY` acak yang panjang, simpan di secret manager, dan rotasi berkala.
7. **Waktu** — ganti `TODAY` tetap di `store/clock.ts` dengan tanggal sistem; hapus data/route contoh (`/api/users`, `/test`).
8. **HTTPS** — cookie `secure` aktif otomatis saat `NODE_ENV=production`; pastikan situs dilayani lewat HTTPS.

---

## Lisensi

Belum ditentukan. Tambahkan berkas `LICENSE` sesuai kebutuhan proyek.
# SirkulaBaca

**Platform digital pertukaran, jual beli, dan donasi buku berbasis ekonomi sirkular.**
*Buku Berputar, Pengetahuan Menyebar.*

SirkulaBaca mempertemukan pelajar, mahasiswa, masyarakat umum, komunitas, dan lembaga pendidikan
untuk memakai ulang buku yang masih layak baca, sehingga buku tidak berhenti di rak atau menjadi limbah.

## Fitur

| Fitur | Penjelasan |
|---|---|
| **Marketplace Buku** | Katalog buku dengan pencarian (judul, penulis, penjual), filter kategori, kondisi, lokasi, harga, dan pagination (12 buku/halaman). Mendukung jual beli COD maupun pembayaran online opsional (Midtrans Snap). |
| **Tukar Buku** | Pengguna menawarkan bukunya untuk ditukar dengan buku pengguna lain; pemilik menyetujui atau menolak. |
| **Donasi Buku** | Pengguna mendonasikan buku, pengguna/komunitas lain meminta buku beserta alasannya, dan statistik penyaluran ditampilkan secara publik. |
| **Book Point** | Daftar titik serah terima dan pengumpulan buku per kota lengkap dengan **peta interaktif** (Leaflet + OpenStreetMap); dapat dipilih saat jual beli, tukar, dan donasi. |
| **Chat Langsung** | Pesan langsung (DM) antar pengguna dengan pencarian pengguna, badge belum dibaca, tombol **Chat Penjual** di katalog, dan polling otomatis tiap 4 detik. |
| **Notifikasi & Ulasan** | Notifikasi in-app (opsional email via Resend & WhatsApp via Fonnte) serta ulasan & rating bintang untuk jual beli, tukar, dan donasi yang sudah selesai. |
| **Dashboard Pengguna** | Ringkasan aktivitas, poin kontribusi (dibatasi 50 poin/hari), reputasi/ulasan, edit & hapus buku, serta pengaturan profil. |
| **Panel Admin** | Verifikasi buku sebelum tampil, kelola Book Point beserta koordinat peta, daftar pengguna (termasuk nonaktifkan/aktifkan akun), dan statistik dampak platform. |

## Teknologi

- **Frontend:** Vue 3, Vue Router, Vite, Leaflet (OpenStreetMap)
- **Backend:** Node.js 22+, Express 5
- **Database:** PostgreSQL (lokal atau **Neon** serverless PostgreSQL untuk produksi)
- **Keamanan:** bcrypt, JWT di cookie `HttpOnly`, Helmet (CSP), express-rate-limit, `trust proxy` via env
- **Integrasi Opsional:** Resend (email HTTP API), Fonnte (WhatsApp HTTP API), Midtrans Snap (pembayaran online + webhook SHA-512)
- **Pengujian:** Node.js Test Runner (`node --test`)

## Prasyarat

- Node.js **22 atau lebih baru**
- PostgreSQL (versi 14 atau lebih baru)

## Instalasi

```bash
# 1. Pasang dependensi backend (di root proyek)
npm install

# 2. Pasang dependensi frontend
cd frontend
npm install
cd ..

# 3. Buat database
psql -U postgres -c "CREATE DATABASE sirkulabaca;"

# 4. Salin pengaturan lalu isi
copy .env.example .env        # Windows
# cp .env.example .env        # macOS / Linux
```

Buka `.env`, lalu isi:

- `DATABASE_URL`: ganti `PASSWORD_KAMU` dengan password PostgreSQL.
- `JWT_SECRET`: teks acak yang panjang (minimal 20 karakter).

```bash
# 5. Cek koneksi database, lalu buat tabel dan data awal
npm run db:check
npm run db:init
```

> `npm run db:init` **menghapus dan membuat ulang semua tabel**, lalu otomatis menjalankan `01_schema.sql`, `02_seed.sql`, serta seluruh file migrasi di `database/migrations/` (`001`–`007`). Jangan dijalankan lagi jika sudah ada data yang ingin dipertahankan.

## Menjalankan

**Mode pengembangan** (dua terminal):

```bash
# Terminal 1 (root proyek): backend di http://localhost:3000
npm run dev

# Terminal 2: frontend di http://localhost:5173
cd frontend
npm run dev
```

Buka `http://localhost:5173`. Permintaan `/api` dan `/uploads` otomatis diteruskan ke backend.

**Mode produksi** (satu server):

```bash
npm run build      # membuat frontend/dist
npm start          # server melayani API sekaligus tampilan di http://localhost:3000
```

Untuk produksi sungguhan, jalankan dengan `NODE_ENV=production`, `TRUST_PROXY=1` (jika di belakang proxy), gunakan HTTPS, dan ganti password akun contoh.

## Pengujian Otomatis

```bash
npm test
```

Menjalankan unit test & uji endpoint dasar dengan `node --test` (cookie sesi, batas poin harian, email Resend, WhatsApp Fonnte, signature Midtrans, dan proteksi auth).

## Panduan Deployment (Online)

Proyek ini dirancang agar dapat dijalankan sebagai **satu server Node.js** (`npm start` melayani API sekaligus hasil build `frontend/dist`).

### Opsi 1 — Hosting Permanen (Railway / Render + Database Neon)

1. **Siapkan database PostgreSQL di [Neon](https://neon.tech):**
   - Buat project baru di Neon (pilih region terdekat, misalnya Singapore `ap-southeast-1`).
   - Klik **Connect** dan salin connection string `DATABASE_URL` (format `postgresql://USER:PASSWORD@HOST/DB?sslmode=require`).
   - Untuk aplikasi server Node.js yang berjalan terus (`npm start`), kamu bisa memakai **pooled** connection string dari Neon.
2. **Buat Web Service Node.js** di Railway atau Render dari repositori ini (tidak perlu membuat database tambahan di Railway/Render karena sudah memakai Neon):
   - **Build Command:**
     ```bash
     npm install && npm --prefix frontend install && npm run build
     ```
   - **Start Command:**
     ```bash
     npm start
     ```
3. **Isi Environment Variables di dashboard hosting:**

   | Variabel | Wajib | Keterangan |
   |---|---|---|
   | `NODE_ENV` | Ya | Isi `production` (mengaktifkan cookie `Secure` & kebijakan produksi). |
   | `TRUST_PROXY` | Ya | Isi `1` (atau `true`) agar rate limiter membaca IP asli pengunjung. |
   | `DATABASE_URL` | Ya | Connection string PostgreSQL dari Neon (sertakan `?sslmode=require`). |
   | `JWT_SECRET` | Ya | String acak panjang (minimal 20 karakter). |
   | `APP_URL` | Disarankan | URL publik aplikasi (contoh: `https://sirkulabaca.up.railway.app`) untuk tautan di email/WA & redirect Midtrans. |
   | `RESEND_API_KEY` | Opsional | Aktifkan notifikasi email via Resend HTTP API (lebih aman daripada SMTP di hosting gratis). |
   | `EMAIL_FROM` | Opsional | Alamat pengirim email, contoh: `SirkulaBaca <onboarding@resend.dev>`. |
   | `WA_API_URL` | Opsional | Default `https://api.fonnte.com/send`. |
   | `WA_API_TOKEN` | Opsional | Aktifkan notifikasi WhatsApp via Fonnte HTTP API. |
   | `MIDTRANS_SERVER_KEY` | Opsional | Aktifkan tombol **Bayar Online** (Midtrans Snap). |
   | `MIDTRANS_CLIENT_KEY` | Opsional | Client key Midtrans (Sandbox/Production). |
   | `MIDTRANS_IS_PRODUCTION` | Opsional | `false` untuk Sandbox, `true` untuk produksi. |

4. **Inisialisasi database Neon (sekali saja):**
   Arahkan sementara `DATABASE_URL` di `.env` lokal ke URL Neon (atau lewat console hosting), lalu jalankan:
   ```bash
   npm run db:check
   npm run db:init
   ```
   Semua tabel, akun contoh, data awal, dan migrasi `001`–`007` otomatis dibuat di Neon. Setelah selesai, kembalikan `DATABASE_URL` lokal jika masih ingin memakai PostgreSQL lokal.
5. **Webhook Midtrans (bila dipakai):**
   Di dashboard Midtrans → **Settings → Configuration → Payment Notification URL**, isi:
   ```text
   https://<domain-kamu>/api/pembayaran/webhook
   ```
6. **Catatan penting:**
   - Tier gratis Neon melakukan *scale-to-zero* (tidur otomatis saat tidak ada aktivitas), jadi permintaan pertama setelah lama diam bisa terasa sedikit lebih lambat (~1–2 detik) untuk membangunkan database.
   - Pada tier gratis (Render/Railway), disk lokal bersifat sementara sehingga foto buku baru di folder `uploads/` bisa terhapus saat redeploy. Untuk penyimpanan permanen jangka panjang, gunakan cloud storage (mis. Cloudinary atau Supabase Storage).
   - Pastikan website diakses lewat **HTTPS** karena cookie `HttpOnly` memakai flag `Secure: true` saat `NODE_ENV=production`.
   - Segera ganti atau hapus akun contoh sebelum digunakan publik.

### Opsi 2 — Demo Cepat dari Laptop (Cloudflare Tunnel / ngrok)

Jika hanya butuh link HTTPS sementara saat presentasi/demo tanpa memindahkan database:

```powershell
# 1. Build & jalankan mode produksi di laptop
npm run build
npm start

# 2. Di terminal baru, ekspos port 3000 ke internet
cloudflared tunnel --url http://localhost:3000
# atau: ngrok http 3000
```

Bagikan URL `https://...` yang muncul selama laptop menyala.

## Cara Mengaktifkan Integrasi Opsional

Ketiga integrasi ini **opsional** — bila dikosongkan, website tetap berjalan normal (notifikasi tetap tampil di dalam aplikasi dan transaksi tetap bisa COD). Isi nilainya di `.env` (lokal) atau di menu **Environment Variables** hosting (Railway/Render), lalu **restart server backend**.

### 1. Notifikasi Email (Resend)

1. Daftar akun gratis di https://resend.com.
2. Buka menu **API Keys → Create API Key**, beri nama (mis. `sirkulabaca`) dengan izin *Sending access*, lalu salin key berawalan `re_...`.
3. Isi di `.env`:
   ```env
   RESEND_API_KEY=re_xxxxxxxxxxxxx
   EMAIL_FROM=SirkulaBaca <onboarding@resend.dev>
   ```
   > Dengan pengirim bawaan `onboarding@resend.dev`, email uji coba hanya bisa dikirim ke email yang terdaftar di akun Resend kamu. Verifikasi domain sendiri di menu **Domains** agar bisa mengirim ke semua pengguna.

### 2. Notifikasi WhatsApp (Fonnte)

1. Daftar akun di https://fonnte.com.
2. Buka menu **Device → Add Device**, lalu scan QR code dengan WhatsApp di HP.
3. Salin **Token** dari perangkat tersebut.
4. Isi di `.env`:
   ```env
   WA_API_URL=https://api.fonnte.com/send
   WA_API_TOKEN=token_dari_fonnte
   ```
   > Pastikan pengguna mengisi **Nomor HP** di halaman Dashboard/Profil agar pesan WhatsApp dapat dikirim.

### 3. Pembayaran Online (Midtrans Sandbox)

1. Daftar akun gratis di https://midtrans.com (tidak perlu dokumen bisnis untuk mode **Sandbox**).
2. Pastikan mode di kiri atas dashboard berada di **Sandbox** (simulasi tanpa uang sungguhan).
3. Buka **Settings → Access Keys**, lalu salin `Server Key` dan `Client Key`.
4. Isi di `.env`:
   ```env
   MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxxx
   MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxxx
   MIDTRANS_IS_PRODUCTION=false
   ```
5. Agar status otomatis berubah menjadi **Lunas (Online)** setelah pembeli selesai membayar, buka **Settings → Configuration → Payment Notification URL** dan isi:
   ```text
   https://<domain-website-kamu>/api/pembayaran/webhook
   ```
   > Saat masih di lokal, gunakan URL `https://...` dari `cloudflared tunnel` atau `ngrok`.

Jangan pernah meng-upload file `.env` ke GitHub.

## Akun Uji Coba

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@sirkulabaca.id` | `Admin12345` |
| User | `shofi@contoh.com` | `shofi123` |
| User | `salma@contoh.com` | `salma123` |
| User | `rival@contoh.com` | `rival123` |
| User | `agus@contoh.com` | `agus123` |

Akun ini hanya untuk pengembangan dan **harus dihapus atau diganti** sebelum dipakai sungguhan.

## Alur Utama

Semua jenis layanan memakai pola status yang sama:

```
Pengguna mengunggah buku  ->  Admin memverifikasi  ->  Buku tampil di katalog
                                                              |
        Peminta/pembeli mengajukan  ->  menunggu
                                          |-- ditolak / dibatalkan
                                          '-- disetujui  (buku "diproses", pengajuan lain otomatis ditolak)
                                                  |-- dibatalkan (buku kembali tersedia)
                                                  '-- selesai   (buku "selesai", poin diberikan)
```

**Aturan bisnis** (mudah diubah di kode):

| Aturan | Nilai | Lokasi |
|---|---|---|
| Biaya layanan jual beli (dibebankan ke pembeli) | 5% dari harga | `PERSEN_BIAYA_LAYANAN` di `src/routes/transaksi.js` |
| Poin jual beli selesai | +5 untuk penjual dan pembeli | `POIN_TRANSAKSI` di `src/routes/transaksi.js` |
| Poin tukar buku selesai | +10 untuk kedua pihak | `POIN_PER_PERTUKARAN` di `src/routes/pertukaran.js` |
| Poin donasi tersalurkan | +30 untuk pemberi donasi | `POIN_DONATUR` di `src/routes/donasi.js` |

Platform ini **tidak memproses pembayaran**: pembayaran dilakukan langsung saat serah terima.

## Struktur Folder

```
sirkulabaca/
├── database/            01_schema.sql (tabel), 02_seed.sql (data awal)
├── frontend/            aplikasi Vue
│   ├── public/          logo dan sampul contoh
│   └── src/
│       ├── api/         pemanggil API (satu file per fitur)
│       ├── components/  navbar, kartu buku, filter, footer
│       ├── router/      daftar halaman + penjaga halaman
│       ├── stores/      status login
│       └── views/       halaman-halaman
├── scripts/             check-db.js, init-db.js
├── src/
│   ├── db/              koneksi database & helper transaksi
│   ├── middleware/      autentikasi, penanganan error
│   ├── routes/          satu file per kelompok endpoint
│   ├── app.js           susunan Express
│   └── config.js        pengaturan dari .env
├── uploads/             foto buku yang diunggah (tidak masuk Git)
└── server.js            titik masuk server
```

## Daftar Endpoint

Semua diawali `/api`. Tanda 🔒 = wajib login, 👑 = khusus admin.

| Kelompok | Endpoint |
|---|---|
| Health | `GET /health`, `GET /health/db` |
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, 🔒`GET /auth/me`, 🔒`PATCH /auth/profil`, 🔒`PATCH /auth/password` |
| Kategori | `GET /kategori` |
| Buku | `GET /buku`, `GET /buku/opsi`, `GET /buku/:id`, 🔒`GET /buku/saya`, 🔒`POST /buku`, 🔒`PATCH /buku/:id`, 🔒`DELETE /buku/:id`, 👑`PATCH /buku/:id/verifikasi` |
| Jual beli | 🔒`GET /transaksi/saya`, 🔒`POST /transaksi`, 🔒`PATCH /transaksi/:id/{setujui,tolak,batal,selesai}` |
| Pembayaran | `GET /pembayaran/status`, 🔒`POST /pembayaran/:transaksiId/snap`, `POST /pembayaran/webhook` |
| Tukar buku | 🔒`GET /pertukaran/saya`, 🔒`POST /pertukaran`, 🔒`PATCH /pertukaran/:id/{setujui,tolak,batal,selesai}` |
| Donasi | `GET /donasi/statistik`, 🔒`GET /donasi/saya`, 🔒`POST /donasi`, 🔒`PATCH /donasi/:id/{setujui,tolak,batal,selesai}` |
| Chat | 🔒`GET /pesan/pengguna`, 🔒`GET /pesan/percakapan`, 🔒`GET /pesan/belum-dibaca`, 🔒`GET /pesan/:userId`, 🔒`POST /pesan` |
| Notifikasi | 🔒`GET /notifikasi`, 🔒`GET /notifikasi/belum-dibaca`, 🔒`PATCH /notifikasi/baca-semua`, 🔒`PATCH /notifikasi/:id/baca` |
| Ulasan | 🔒`GET /ulasan/belum`, 🔒`GET /ulasan/pengguna/:id`, 🔒`POST /ulasan` |
| Book Point | `GET /book-point` |
| Dashboard | 🔒`GET /dashboard/ringkasan` |
| Admin | 👑`GET /admin/buku`, 👑`GET /admin/pengguna`, 👑`PATCH /admin/pengguna/:id/status`, 👑`GET /admin/statistik`, 👑`POST/PUT/DELETE /admin/book-point` |

## Keamanan yang Diterapkan

- Password disimpan sebagai **hash bcrypt**, tidak pernah dikirim kembali ke browser.
- Sesi memakai **JWT di cookie `HttpOnly`** (HS256, `SameSite=Lax`, `Secure` di produksi, berlaku 7 hari); server menolak start jika `JWT_SECRET` belum diisi dengan benar.
- Akun yang dinonaktifkan admin langsung ditolak saat login maupun saat mengakses endpoint terlindungi.
- Pembatasan **50 poin/hari per pengguna** tercatat di `riwayat_poin` untuk mencegah kecurangan poin.
- Webhook pembayaran Midtrans diverifikasi dengan **signature SHA-512 constant-time** (`crypto.timingSafeEqual`).
- Semua query memakai **parameter** (aman dari SQL injection) dan semua input divalidasi di server.
- **Pembatasan hak akses**: endpoint admin hanya untuk admin; pengguna hanya bisa mengubah data miliknya; pihak luar tidak bisa melihat pengajuan atau pesan orang lain.
- **Rate limiting**: batas umum untuk API (mendukung `TRUST_PROXY`), serta batas lebih ketat untuk login, daftar, unggah, kirim pesan, dan pengajuan.
- **Unggah foto**: jenis file dicek dari isi file (bukan ekstensi), maksimal 2 MB, nama file diganti acak.
- **Transaksi database dengan penguncian baris**, sehingga satu buku tidak bisa terjual atau ditukar dua kali.
- Harga diambil dari database, bukan dari kiriman pengguna.
- Header keamanan lewat Helmet (termasuk CSP untuk tile OpenStreetMap); file `.env` tidak masuk Git.

## Keterbatasan dan Pengembangan Lanjutan

- Integrasi pembayaran online (Midtrans Snap), notifikasi email (Resend), dan WhatsApp (Fonnte) sudah tersedia di kode dan aktif otomatis setelah API key diisi di `.env` / Environment Variables hosting.
- Chat antar pengguna memakai polling otomatis tiap 4 detik (belum menggunakan WebSocket real-time penuh).
- Peta interaktif Book Point menggunakan Leaflet + OpenStreetMap dan koordinat diisi opsional oleh admin.
- Pengujian otomatis (`npm test`) mencakup unit test dan endpoint dasar; belum mencakup end-to-end dengan database uji terpisah.
- Untuk hosting di belakang reverse proxy, atur variabel `TRUST_PROXY` di `.env` (mis. `1` atau `true`) agar pembatasan per IP akurat.

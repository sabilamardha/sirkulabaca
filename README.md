# SirkulaBaca

**Platform digital pertukaran, jual beli, dan donasi buku berbasis ekonomi sirkular.**
*Buku Berputar, Pengetahuan Menyebar.*

SirkulaBaca mempertemukan pelajar, mahasiswa, masyarakat umum, komunitas, dan lembaga pendidikan
untuk memakai ulang buku yang masih layak baca, sehingga buku tidak berhenti di rak atau menjadi limbah.

## Fitur

| Fitur | Penjelasan |
|---|---|
| **Marketplace Buku** | Katalog buku dengan pencarian (judul, penulis, penjual), filter kategori, kondisi, lokasi, dan harga. Jual beli dengan serah terima langsung (COD). |
| **Tukar Buku** | Pengguna menawarkan bukunya untuk ditukar dengan buku pengguna lain; pemilik menyetujui atau menolak. |
| **Donasi Buku** | Pengguna mendonasikan buku, pengguna/komunitas lain meminta buku beserta alasannya, dan statistik penyaluran ditampilkan secara publik. |
| **Book Point** | Daftar titik serah terima dan pengumpulan buku per kota; dapat dipilih saat jual beli, tukar, dan donasi. |
| **Dashboard Pengguna** | Ringkasan aktivitas, poin kontribusi, dampak, daftar buku, dan pengaturan profil. |
| **Panel Admin** | Verifikasi buku sebelum tampil, kelola Book Point, daftar pengguna, dan statistik dampak platform. |

## Teknologi

- **Frontend:** Vue 3, Vue Router, Vite
- **Backend:** Node.js 22+, Express 5
- **Database:** PostgreSQL
- **Keamanan:** bcrypt, JWT, Helmet, express-rate-limit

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

> `npm run db:init` **menghapus dan membuat ulang semua tabel**. Jangan dijalankan lagi jika sudah ada data yang ingin dipertahankan.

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

Untuk produksi sungguhan, jalankan dengan `NODE_ENV=production`, gunakan HTTPS, dan ganti password akun contoh.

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
| Auth | `POST /auth/register`, `POST /auth/login`, 🔒`GET /auth/me`, 🔒`PATCH /auth/profil`, 🔒`PATCH /auth/password` |
| Kategori | `GET /kategori` |
| Buku | `GET /buku`, `GET /buku/opsi`, `GET /buku/:id`, 🔒`GET /buku/saya`, 🔒`POST /buku`, 🔒`DELETE /buku/:id`, 👑`PATCH /buku/:id/verifikasi` |
| Jual beli | 🔒`GET /transaksi/saya`, 🔒`POST /transaksi`, 🔒`PATCH /transaksi/:id/{setujui,tolak,batal,selesai}` |
| Tukar buku | 🔒`GET /pertukaran/saya`, 🔒`POST /pertukaran`, 🔒`PATCH /pertukaran/:id/{setujui,tolak,batal,selesai}` |
| Donasi | `GET /donasi/statistik`, 🔒`GET /donasi/saya`, 🔒`POST /donasi`, 🔒`PATCH /donasi/:id/{setujui,tolak,batal,selesai}` |
| Book Point | `GET /book-point` |
| Dashboard | 🔒`GET /dashboard/ringkasan` |
| Admin | 👑`GET /admin/buku`, 👑`GET /admin/pengguna`, 👑`GET /admin/statistik`, 👑`POST/PUT/DELETE /admin/book-point` |

## Keamanan yang Diterapkan

- Password disimpan sebagai **hash bcrypt**, tidak pernah dikirim kembali ke browser.
- Sesi memakai **JWT** (HS256, berlaku 7 hari); server menolak start jika `JWT_SECRET` belum diisi dengan benar.
- Semua query memakai **parameter** (aman dari SQL injection) dan semua input divalidasi di server.
- **Pembatasan hak akses**: endpoint admin hanya untuk admin; pengguna hanya bisa mengubah data miliknya; pihak luar tidak bisa melihat pengajuan orang lain.
- **Rate limiting**: batas umum untuk API, dan batas lebih ketat untuk login, daftar, unggah, dan pengajuan.
- **Unggah foto**: jenis file dicek dari isi file (bukan ekstensi), maksimal 2 MB, nama file diganti acak.
- **Transaksi database dengan penguncian baris**, sehingga satu buku tidak bisa terjual atau ditukar dua kali.
- Harga diambil dari database, bukan dari kiriman pengguna.
- Header keamanan lewat Helmet; file `.env` tidak masuk Git.

## Keterbatasan dan Pengembangan Lanjutan

- Belum ada pembayaran online (payment gateway) dan notifikasi (email/WhatsApp).
- Buku yang sudah diunggah belum bisa diedit, hanya dihapus.
- Belum ada chat antar pengguna, ulasan, atau rating.
- Peta Book Point masih berupa tautan ke Google Maps, belum peta interaktif.
- Token login disimpan di `localStorage`; untuk produksi lebih aman memakai cookie `HttpOnly`.
- Poin masih bisa diakali dua akun yang saling bertransaksi; perlu pembatasan poin harian.
- Admin belum bisa menonaktifkan akun, dan katalog dibatasi 50 buku per pencarian (belum ada halaman berikutnya).
- Belum ada pengujian otomatis di repositori.
- Jika dijalankan di belakang proxy (misalnya hosting), pengaturan `trust proxy` perlu ditambahkan agar pembatasan per IP akurat.

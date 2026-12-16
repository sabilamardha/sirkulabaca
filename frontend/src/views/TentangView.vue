<script setup>
const anggotaTim = [
  {
    id: 1,
    nama: 'Agusman Tri Putra',
    nim: '23367001',
    peran: 'Full-Stack Developer, Keamanan & Integrasi Fitur Lanjutan',
    kontribusi: [
      'Mengonfigurasi environment, memperbaiki bug skema notifikasi, serta mengotomatiskan eksekusi seluruh file migrasi.',
      'Pengaturan TRUST_PROXY, pembatasan poin berbasis transaksi DB, dan pagination katalog.',
      'Autentikasi JWT di cookie HttpOnly, kontrol status akun oleh admin, dan unit testing otomatis.',
      'Mengintegrasikan Peta interaktif Book Point (Leaflet & OpenStreetMap) dan pesan langsung (DM) antar pengguna.',
      'Menghubungkan payment gateway serta notifikasi otomatis via Email & WhatsApp.',
      'Pembaruan README.md serta verifikasi migrasi, build, dan pengujian berjalan sukses..',
    ],
  },
  {
    id: 2,
    nama: 'Rivaldi Firdaus Salam',
    nim: '23367047',
    peran: 'Full-Stack Developer & UI/UX Enhancement',
    kontribusi: [
      'Menambahkan ikon lonceng dan notifikasi otomatis saat status transaksi, pertukaran, atau donasi berubah/selesai.',
      'Fitur pemberian rating (1–5 bintang) dan komentar setelah aktivitas selesai (dengan validasi anti-duplikat).',
      'Menampilkan rata-rata rating, total ulasan, serta riwayat ulasan di halaman Profil Dashboard.',
      'Memperbaiki pengelolaan data jual beli, alur pembatalan tukar buku, validasi poin donasi, dan pencegahan notifikasi ganda.',
      'Merapikan tampilan form ulasan, bagian reputasi, karakter teks, serta elemen halaman transaksi, tukar, dan donasi.',
    ],
  },
  {
    id: 3,
    nama: 'Sabila Mardhatillah',
    nim: '23367048',
    peran: 'Frontend Developer, Integrasi Fitur dan Pengembangan UI',
    kontribusi: [
      'Menyusun struktur aplikasi frontend (Mengatur entry point, konfigurasi build, tipografi & gaya, serta routing halaman utama)',
      'Membangun halaman utama dan fitur inti pengguna (tukar buku, donasi buku, sistem poin, ringkasan aktivitas & login)',
      'Mengembangkan komponen UI & filter interaktif CardBuku, SearchBarBuku, FilterMarketplace.',
      'Menyusun data dummy serta mengelola aset gambar',
      'Merancang dan menambahkan halaman/komponen profil tim pengembang',
      'Memperbarui README.md',
    ],
  },
  {
    id: 4,
    nama: 'Shofi Salsabila',
    nim: '23367077',
    peran: 'Backend Developer, Integrasi Sistem & Deployment',
    kontribusi: [
      'Merancang database PostgreSQL (7 tabel dan data awal)',
      'Membangun API backend dengan Express: login/daftar, katalog buku, upload foto, jual beli, tukar buku, donasi, dan Book Point',
      'Membuat panel admin (verifikasi buku, kelola Book Point, statistik dampak) dan dashboard pengguna (poin kontribusi)',
      'Menghubungkan tampilan ke database, menggantikan data dummy',
      'Menerapkan keamanan dasar, menguji alur sistem, dan menyusun dokumentasi',
      'Meng-online-kan (deploy) website di Railway sehingga bisa diakses publik',
    ],
  },
];

function ambilInisial(nama) {
  if (!nama) return '?';
  return nama
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((bagian) => bagian[0].toUpperCase())
    .join('');
}
</script>

<template>
  <section class="profil-tim-page">
    <div class="profil-tim-container">
      <header class="profil-tim-header">
        <span class="badge">SirkulaBaca</span>
        <h1>Profil Tim Pengembang</h1>
        <p>
          Kenali anggota tim di balik pengembangan SirkulaBaca beserta peran dan kontribusi masing-masing.
        </p>
      </header>

      <div class="tim-grid">
        <article v-for="anggota in anggotaTim" :key="anggota.id" class="kartu-anggota">
          <div class="avatar-wrap">
            <div class="avatar-inisial" aria-hidden="true">
              {{ ambilInisial(anggota.nama) }}
            </div>
          </div>

          <div class="info-utama">
            <h2 class="nama-anggota">{{ anggota.nama }}</h2>
            <p class="nim-anggota">NIM: {{ anggota.nim }}</p>
            <span class="peran-badge">{{ anggota.peran }}</span>
          </div>

          <div class="kontribusi-box">
            <h3>Kontribusi</h3>
            <ul class="daftar-kontribusi">
              <li v-for="(item, idx) in anggota.kontribusi" :key="idx">
                {{ item }}
              </li>
            </ul>
          </div>
        </article>
      </div>
    </div>
  </section>
</template>

<style scoped>
.profil-tim-page {
  min-height: 75vh;
  padding: 40px 20px 64px;
  background-color: #fcf8f8;
}

.profil-tim-container {
  max-width: 1080px;
  margin: 0 auto;
}

.profil-tim-header {
  text-align: center;
  max-width: 640px;
  margin: 0 auto 36px;
}

.badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: #fee0e0;
  color: #a13d03;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 10px;
}

.profil-tim-header h1 {
  margin: 0;
  font-size: 28px;
  color: #0f172a;
}

.profil-tim-header p {
  margin: 10px 0 0;
  font-size: 15px;
  line-height: 1.6;
  color: #475569;
}

.tim-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 24px;
}

.kartu-anggota {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.04);
}

.avatar-wrap {
  margin-bottom: 14px;
}

.avatar-inisial {
  width: 84px;
  height: 84px;
  border-radius: 50%;
  background: linear-gradient(135deg, #0f172a, #0369a1);
  color: #ffffff;
  font-size: 26px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 6px 16px rgba(3, 105, 161, 0.18);
}

.nama-anggota {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}

.nim-anggota {
  margin: 4px 0 10px;
  font-size: 14px;
  color: #64748b;
}

.peran-badge {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  background-color: #f1f5f9;
  color: #334155;
  font-size: 12px;
  font-weight: 600;
}

.kontribusi-box {
  width: 100%;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #f1f5f9;
  text-align: left;
}

.kontribusi-box h3 {
  margin: 0 0 8px;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #64748b;
}

.daftar-kontribusi {
  margin: 0;
  padding-left: 18px;
  font-size: 14px;
  line-height: 1.55;
  color: #334155;
}

.daftar-kontribusi li + li {
  margin-top: 6px;
}
</style>
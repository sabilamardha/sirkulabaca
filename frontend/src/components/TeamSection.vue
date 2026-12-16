<script setup>
const timRingkas = [
  {
    id: 1,
    nama: 'Agusman Tri Putra',
    nim: '23367001',
    peran: 'Full-Stack, Keamanan & Integrasi Fitur',
    ringkasan:
      'Menangani konfigurasi sistem, keamanan & autentikasi, peta Book Point, DM, payment gateway, serta notifikasi Email & WhatsApp.',
  },
  {
    id: 2,
    nama: 'Rivaldi Firdaus Salam',
    nim: '23367047',
    peran: 'Full-Stack & UI/UX Enhancement',
    ringkasan:
      'Mengembangkan notifikasi aktivitas, sistem rating & ulasan, alur transaksi/tukar/donasi, serta penyempurnaan tampilan.',
  },
  {
    id: 3,
    nama: 'Sabila Mardhatillah',
    nim: '23367048',
    peran: 'Frontend Developer & UI',
    ringkasan:
      'Menyusun struktur frontend, halaman & fitur inti pengguna, komponen pencarian/filter buku, aset visual, serta profil tim.',
  },
  {
    id: 4,
    nama: 'Shofi Salsabila',
    nim: '23367077',
    peran: 'Backend, Integrasi & Deployment',
    ringkasan:
      'Merancang database PostgreSQL, API Express, panel admin & dashboard, integrasi data, serta deployment di Railway.',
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
  <section class="tentang-tim-section">
    <div class="tentang-tim-container">
      <div class="tentang-tim-head">
        <span class="tentang-badge">Tim Pengembang</span>
        <h2>Orang-Orang di Balik SirkulaBaca</h2>
        <p>
          Dikembangkan secara kolaboratif untuk memudahkan sirkulasi buku, donasi, dan berbagi poin baca di komunitas.
        </p>
      </div>

      <div class="tentang-tim-grid">
        <article v-for="anggota in timRingkas" :key="anggota.id" class="tentang-kartu">
          <div class="tentang-avatar" aria-hidden="true">
            {{ ambilInisial(anggota.nama) }}
          </div>
          <h3 class="tentang-nama">{{ anggota.nama }}</h3>
          <p class="tentang-nim">NIM {{ anggota.nim }}</p>
          <span class="tentang-peran">{{ anggota.peran }}</span>
          <p class="tentang-ringkasan">{{ anggota.ringkasan }}</p>
        </article>
      </div>

      <div class="tentang-tim-aksi">
        <RouterLink to="/profil-tim" class="tentang-link-detail">
          Lihat Rincian Kontribusi Lengkap
        </RouterLink>
      </div>
    </div>
  </section>
</template>

<style scoped>
.tentang-tim-section {
  padding: 56px 20px;
  background-color: #ffffff;
}

.tentang-tim-container {
  max-width: 1080px;
  margin: 0 auto;
}

.tentang-tim-head {
  text-align: center;
  max-width: 620px;
  margin: 0 auto 36px;
}

.tentang-badge {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: #fee0e0;
  color: #a13d03;
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 10px;
}

.tentang-tim-head h2 {
  margin: 0;
  font-size: 26px;
  color: #2a1d0f;
}

.tentang-tim-head p {
  margin: 10px 0 0;
  font-size: 15px;
  line-height: 1.6;
  color: #694f47;
}

.tentang-tim-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 20px;
}

.tentang-kartu {
  border: 1px solid #e2e8f0;
  border-radius: 16px;
  padding: 22px;
  background-color: #fcf8f8;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.tentang-avatar {
  width: 64px;
  height: 64px;
  border-radius: 50%;
  background: linear-gradient(135deg, #2a1a0f, #a14503);
  color: #ffffff;
  font-size: 20px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.tentang-nama {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: #2a200f;
}

.tentang-nim {
  margin: 4px 0 10px;
  font-size: 13px;
  color: #8b8164;
}

.tentang-peran {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 999px;
  background-color: #ffffff;
  border: 1px solid #e2e8f0;
  color: #554333;
  font-size: 12px;
  font-weight: 600;
}

.tentang-ringkasan {
  margin: 12px 0 0;
  font-size: 13.5px;
  line-height: 1.55;
  color: #695e47;
  text-align: left;
}

.tentang-tim-aksi {
  margin-top: 28px;
  text-align: center;
}

.tentang-link-detail {
  display: inline-block;
  padding: 10px 18px;
  border-radius: 10px;
  background-color: #0f172a;
  color: #ffffff;
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
}

.tentang-link-detail:hover {
  background-color: #a15203;
}
</style>
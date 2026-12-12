<script setup>
import { onMounted, ref } from 'vue';
import { RouterLink, useRouter } from 'vue-router';
import SearchBarBuku from '../components/SearchBarBuku.vue';
import CardBuku from '../components/CardBuku.vue';
import { ambilBuku, ambilKategori } from '../api/buku.js';
import fotoRakAsli from '../assets/rak-buku.jpg';

const router = useRouter();

const layanan = [
  { id: 'beli', label: 'Jual Beli', teks: 'Temukan buku bekas layak baca dengan harga yang lebih hemat.', aksi: 'Jelajahi Buku', ke: '/jelajahi' },
  { id: 'tukar', label: 'Tukar', teks: 'Tawarkan buku yang sudah selesai dibaca, dapatkan bacaan baru.', aksi: 'Tukar Buku', ke: '/tukar-buku' },
  { id: 'donasi', label: 'Donasi', teks: 'Salurkan buku layak baca ke komunitas yang membutuhkan.', aksi: 'Donasikan Buku', ke: '/donasi' },
];
const layananAktif = ref(layanan[0]);

const kategoriBuku = ref([]);
const bukuPilihan = ref([]);
const bukuTerbaru = ref([]);

// Ambil data dari API; kalau salah satu gagal, bagian lain tetap tampil
onMounted(async () => {
  const [kat, pilihan, terbaru] = await Promise.allSettled([
    ambilKategori(),
    ambilBuku({ unggulan: 'true', limit: 4 }),
    ambilBuku({ urut: 'terbaru', limit: 4 }),
  ]);
  if (kat.status === 'fulfilled') kategoriBuku.value = kat.value;
  if (pilihan.status === 'fulfilled') bukuPilihan.value = pilihan.value.data;
  if (terbaru.status === 'fulfilled') bukuTerbaru.value = terbaru.value.data;
});

const bukaKategori = (kategori) => {
  router.push({
    path: '/jelajahi',
    query: { kategori },
  });
};

const bukaDetail = (buku) => {
  router.push({
    path: '/jelajahi',
    query: { q: buku.judul },
  });
};
</script>

<template>
  <div class="beranda-page">
    <!-- Hero dengan siluet rak buku & foto asli -->
    <section class="hero-rak-section">
      <div class="container hero-rak-grid">
        <div class="hero-copy">
          <h1>Beri Babak Baru untuk Setiap Buku Layak Baca.</h1>
          <p>Satu tempat untuk membeli, menukar, dan mendonasikan buku bekas yang masih layak baca.</p>

          <SearchBarBuku />

          <div class="layanan-box">
            <div class="layanan-tab" role="group" aria-label="Pilih layanan">
              <button
                v-for="l in layanan"
                :key="l.id"
                type="button"
                :class="{ aktif: layananAktif.id === l.id }"
                :aria-pressed="layananAktif.id === l.id"
                @click="layananAktif = l"
              >
                {{ l.label }}
              </button>
            </div>
            <Transition name="ganti" mode="out-in">
              <div :key="layananAktif.id" class="layanan-isi">
                <span>{{ layananAktif.teks }}</span>
                <RouterLink :to="layananAktif.ke" class="btn-aksi">{{ layananAktif.aksi }} →</RouterLink>
              </div>
            </Transition>
          </div>
        </div>

        <div class="hero-visual-wrap" aria-hidden="true">
          <div class="rak-foto-mask">
            <img :src="fotoRakAsli" alt="" class="rak-foto-asli" />
            <div class="rak-foto-tint"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Bagian Kategori gaya "Explore Categories" -->
    <section class="kategori-section">
      <div class="container">
        <div class="kategori-top">
          <div>
            <h2 class="judul-kategori">Jelajahi Kategori</h2>
          </div>
          <RouterLink to="/jelajahi" class="lihat-semua-link">
            Lihat semua <span>→</span>
          </RouterLink>
        </div>

        <div class="kategori-grid-modern">
          <button
            v-for="kat in kategoriBuku"
            :key="kat.nama"
            type="button"
            class="kat-tile"
            @click="bukaKategori(kat.nama)"
          >
            <span class="kat-ikon" aria-hidden="true">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              >
                <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
              </svg>
            </span>
            <strong class="kat-judul">{{ kat.nama }}</strong>
            <span class="kat-jumlah">{{ kat.jumlah }} Buku</span>
          </button>
        </div>
      </div>
    </section>

    <!-- Susunan Buku 1: Buku Pilihan -->
    <section class="section-blok">
      <div class="container">
        <div class="section-head">
          <div>
            <h2>Buku Pilihan</h2>
            <p>Koleksi dengan kondisi terjaga yang siap berpindah ke pembaca berikutnya.</p>
          </div>
          <RouterLink to="/jelajahi" class="link-lihat">Ke marketplace →</RouterLink>
        </div>

        <div class="buku-grid">
          <CardBuku
            v-for="buku in bukuPilihan"
            :key="buku.id"
            :buku="buku"
            @pilih="bukaDetail"
          />
        </div>
      </div>
    </section>

    <!-- Kalimat / Motivasi tentang Buku dengan latar foto cerah -->
    <section class="kutipan-buku-section" aria-label="Kutipan tentang buku">
      <div class="container">
        <figure class="kutipan-inner">
          <img :src="fotoRakAsli" alt="" aria-hidden="true" class="kutipan-bg-foto" />
          <div class="kutipan-bg-overlay" aria-hidden="true"></div>
          <div class="kutipan-konten">
            <blockquote class="kutipan-teks">
              Buku yang selesai dibaca tidak pernah benar-benar diam. Ia hanya menunggu
              <em>tangan berikutnya</em> untuk membuka halaman yang sama dengan rasa ingin tahu yang baru.
            </blockquote>
            <figcaption class="kutipan-caption">
              Setiap buku yang bersirkulasi menghemat sumber daya dan membuka pintu bacaan bagi lebih banyak orang.
            </figcaption>
          </div>
        </figure>
      </div>
    </section>

    <!-- Susunan Buku 2: Buku Terbaru -->
    <section class="section-blok">
      <div class="container">
        <div class="section-head">
          <div>
            <h2>Buku Terbaru</h2>
            <p>Baru ditambahkan oleh pembaca, penjual, dan donatur.</p>
          </div>
          <RouterLink to="/jelajahi" class="link-lihat">Jelajahi semua →</RouterLink>
        </div>

        <div class="buku-grid">
          <CardBuku
            v-for="buku in bukuTerbaru"
            :key="buku.id"
            :buku="buku"
            @pilih="bukaDetail"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.beranda-page {
  --aksen-terracotta: #a95530;
  --aksen-terracotta-gelap: #8c4424;
  --teks-redup: #6b5e53;
  --garis-tipis: #e6dccb;
  background: var(--bg-utama);
  color: var(--teks-utama);
}

.container {
  max-width: 1180px;
  margin: 0 auto;
  padding: 0 20px;
}

/* Hero */
.hero-rak-section {
  padding: 36px 0 44px;
  overflow-x: clip;
}

.hero-rak-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: 24px;
  align-items: center;
}

.hero-copy {
  position: relative;
  z-index: 2;
}

.hero-copy h1 {
  margin: 0 0 14px;
  font-family: var(--font-judul);
  font-size: clamp(2rem, 3.2vw, 2.75rem);
  letter-spacing: -0.02em;
  text-wrap: balance;
  line-height: 1.15;
  font-weight: 700;
}

.hero-copy p {
  margin: 0 0 22px;
  color: var(--teks-redup);
  font-size: 1rem;
  line-height: 1.65;
  max-width: 470px;
}

.layanan-box {
  margin-top: 20px;
  padding: 8px;
  background: #fffdf9;
  border: 1px solid #e6dccb;
  border-radius: 14px;
}

.layanan-tab {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
  padding: 4px;
  background: #f3ece1;
  border-radius: 10px;
}

.layanan-tab button {
  padding: 8px;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  color: #6b5e53;
  background: transparent;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
  transition: 0.2s ease;
}

.layanan-tab button.aktif {
  background: #fff;
  color: #241e1a;
  box-shadow: 0 1px 4px rgba(36, 30, 26, 0.12);
}

.layanan-isi {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 64px;
  padding: 10px 8px 4px;
  font-size: 0.84rem;
  line-height: 1.5;
  color: #6b5e53;
}

.btn-aksi {
  flex-shrink: 0;
  padding: 10px 16px;
  background: #a95530;
  color: #fffdf9;
  border-radius: 8px;
  font-weight: 600;
  text-decoration: none;
}

.btn-aksi:hover {
  background: #8c4424;
}

.ganti-enter-active,
.ganti-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.ganti-enter-from,
.ganti-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

.hero-visual-wrap {
  position: relative;
  min-height: 430px;
  display: flex;
  align-items: center;
}

.rak-foto-mask {
  position: relative;
  width: 100%;
  height: 430px;
  border-radius: 24px;
  overflow: hidden;
  box-shadow: 0 18px 40px rgba(36, 30, 26, 0.12);
}

@supports (clip-path: path('M 0 0 L 100 0 L 100 100 L 0 100 Z')) {
  .rak-foto-mask {
    clip-path: path(
      'M 145 0 L 660 0 L 660 430 L 45 430 A 34 34 0 0 1 45 362 L 155 362 A 28 28 0 0 0 155 306 L 30 306 A 28 28 0 0 1 30 250 L 210 250 A 28 28 0 0 0 210 194 L 95 194 A 28 28 0 0 1 95 138 L 145 138 A 24 24 0 0 0 145 90 L 125 90 A 30 30 0 0 1 125 30 L 145 0 Z'
    );
  }
}

.rak-foto-asli {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.rak-foto-tint {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    90deg,
    rgba(250, 246, 240, 0.2) 0%,
    rgba(36, 30, 26, 0.05) 50%,
    rgba(36, 30, 26, 0.14) 100%
  );
  pointer-events: none;
}

/* Kategori */
.kategori-section {
  padding: 40px 0 16px;
}

.kategori-top,
.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 20px;
}

.judul-kategori,
.section-head h2 {
  margin: 0;
  font-size: 1.35rem;
  font-weight: 700;
  letter-spacing: -0.01em;
}

.section-head p {
  margin: 4px 0 0;
  color: var(--teks-redup);
  font-size: 0.88rem;
}

.lihat-semua-link,
.link-lihat {
  color: var(--aksen-terracotta);
  text-decoration: none;
  font-size: 0.85rem;
  font-weight: 600;
}

.kategori-grid-modern {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.kat-tile {
  display: grid;
  grid-template-columns: auto 1fr;
  column-gap: 14px;
  align-items: center;
  padding: 16px;
  text-align: left;
  font: inherit;
  background: #fffdf9;
  border: 1px solid var(--garis-tipis);
  border-radius: 12px;
  cursor: pointer;
  transition: border-color 0.2s ease;
}

.kat-tile:hover {
  border-color: var(--aksen-terracotta);
}

.kat-ikon {
  grid-row: span 2;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: #f6eee4;
  color: var(--aksen-terracotta);
}

.kat-judul {
  font-size: 0.92rem;
  color: var(--teks-utama);
}

.kat-jumlah {
  font-size: 0.78rem;
  color: var(--teks-redup);
}

/* Susunan buku */
.section-blok {
  padding: 32px 0;
}

.buku-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
}

/* Kutipan dengan latar foto cerah */
.kutipan-buku-section {
  padding: 24px 0;
}

.kutipan-inner {
  position: relative;
  overflow: hidden;
  margin: 0;
  padding: 52px 24px;
  text-align: center;
  background: #f8f3eb;
  color: #241e1a;
  border: 1px solid var(--garis-tipis);
  border-radius: 20px;
}

.kutipan-bg-foto {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.22;
  pointer-events: none;
}

.kutipan-bg-overlay {
  position: absolute;
  inset: 0;
  background: linear-gradient(
    180deg,
    rgba(250, 246, 240, 0.82) 0%,
    rgba(245, 239, 230, 0.88) 100%
  );
  pointer-events: none;
}

.kutipan-konten {
  position: relative;
  z-index: 1;
}

.kutipan-teks {
  max-width: 740px;
  margin: 0 auto;
  font-size: clamp(1.2rem, 2.3vw, 1.65rem);
  font-weight: 500;
  line-height: 1.55;
  letter-spacing: -0.01em;
  text-wrap: balance;
  color: var(--teks-utama);
}

.kutipan-teks em {
  font-style: normal;
  color: var(--aksen-terracotta);
  font-weight: 600;
}

.kutipan-caption {
  max-width: 560px;
  margin: 20px auto 0;
  padding-top: 18px;
  border-top: 1px solid rgba(36, 30, 26, 0.14);
  font-size: 0.86rem;
  color: var(--teks-redup);
}

.section-blok:last-child {
  padding-bottom: 64px;
}

@media (max-width: 900px) {
  .hero-rak-grid {
    grid-template-columns: 1fr;
  }

  .hero-visual-wrap {
    min-height: 280px;
  }

  .rak-foto-mask {
    height: 280px;
    clip-path: none;
    border-radius: 18px;
  }

  .kategori-grid-modern {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 560px) {
  .layanan-isi {
    flex-direction: column;
    align-items: stretch;
    text-align: center;
  }

  .kategori-grid-modern {
    grid-template-columns: 1fr;
  }
}
</style>
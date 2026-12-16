<script setup>
import { RouterLink } from 'vue-router';

const kolom = [
  {
    judul: 'Layanan',
    tautan: [
      { label: 'Jelajahi Buku', ke: '/jelajahi' },
      { label: 'Tukar Buku', ke: '/tukar-buku' },
      { label: 'Donasi', ke: '/donasi' },
    ],
  },
  {
    judul: 'Komunitas',
    tautan: [
      { label: 'Book Point', ke: '/book-point' },
      { label: 'Login', ke: '/login' },
    ],
  },
];
const tahun = new Date().getFullYear();
const keAtas = () => window.scrollTo({ top: 0, behavior: 'smooth' });
</script>

<template>
  <footer class="kaki">
    <div class="isi">
      <div class="merek">
        <strong>SirkulaBaca</strong>
        <p>Marketplace pertukaran, jual beli, dan donasi buku berbasis ekonomi sirkular.</p>
      </div>
      <nav v-for="k in kolom" :key="k.judul" :aria-label="k.judul">
        <h2>{{ k.judul }}</h2>
        <RouterLink v-for="t in k.tautan" :key="t.ke" :to="t.ke">{{ t.label }}</RouterLink>
      </nav>
    </div>
    <div class="bawah">
      <span>© {{ tahun }} SirkulaBaca</span>
      <span class="dev-by">Developed by Group 9</span>
      <button type="button" @click="keAtas">Kembali ke atas ↑</button>
    </div>
  </footer>
</template>

<style scoped>
.kaki { background: #241e1a; color: #f7f1e8; }
.isi, .bawah { max-width: 1180px; margin: 0 auto; padding-left: 20px; padding-right: 20px; }
.isi { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 32px; padding-top: 48px; padding-bottom: 36px; }
.merek strong { font-size: 1.2rem; }
.merek p { max-width: 320px; margin: 10px 0 0; font-size: 0.86rem; line-height: 1.6; color: #c9bfb2; }
h2 { margin: 0 0 12px; font-size: 0.86rem; color: #f7f1e8; }
nav { display: flex; flex-direction: column; align-items: flex-start; gap: 10px; }
nav a { font-size: 0.84rem; color: #c9bfb2; text-decoration: none; }
nav a:hover, button:hover { color: #e4a98c; }
.bawah { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; padding-top: 18px; padding-bottom: 22px; border-top: 1px solid rgba(247, 241, 232, 0.14); font-size: 0.78rem; color: #c9bfb2; }
button { padding: 0; font: inherit; color: inherit; background: none; border: 0; cursor: pointer; }
@media (max-width: 640px) {
  .isi { grid-template-columns: 1fr 1fr; }
  .merek { grid-column: 1 / -1; }
}
</style>

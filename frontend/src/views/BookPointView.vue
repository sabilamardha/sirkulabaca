<script setup>
import { computed, onMounted, ref } from 'vue';
import { ambilBookPoint } from '../api/bookPoint.js';
import PetaBookPoint from '../components/PetaBookPoint.vue';

const titikBookPoint = ref([]);
const sedangMuat = ref(true);
const galat = ref('');
const kotaDipilih = ref('Semua');
const titikFokusId = ref(null);

onMounted(async () => {
  try {
    titikBookPoint.value = await ambilBookPoint();
  } catch (err) {
    galat.value = err.message;
  } finally {
    sedangMuat.value = false;
  }
});

// Daftar kota dibentuk dari data, jadi otomatis ikut bertambah bila ada Book Point baru
const daftarKota = computed(() => ['Semua', ...new Set(titikBookPoint.value.map((t) => t.kota))]);

const titikTersaring = computed(() => {
  if (kotaDipilih.value === 'Semua') return titikBookPoint.value;
  return titikBookPoint.value.filter((item) => item.kota === kotaDipilih.value);
});

const punyaKoordinat = (point) =>
  point.latitude !== null &&
  point.longitude !== null &&
  Number.isFinite(Number(point.latitude)) &&
  Number.isFinite(Number(point.longitude));

const fokusDiPeta = (point) => {
  titikFokusId.value = null;
  requestAnimationFrame(() => {
    titikFokusId.value = point.id;
  });
  window.scrollTo({ top: 140, behavior: 'smooth' });
};

const urlPeta = (point) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(point.alamat)}`;
</script>

<template>
  <div class="container">
    <div class="page-header">
      <div class="header-utama">
        <span class="eyebrow">TITIK SIRKULASI KOMUNITAS</span>
        <h1>Book Point SirkulaBaca</h1>
        <p>
          Titik komunitas, ruang baca, dan mitra lokasi untuk penyerahan serta pengambilan buku
          secara aman dan praktis.
        </p>
      </div>

      <div class="header-meta">
        <strong>{{ titikTersaring.length }} Titik Aktif</strong>
        <span>Serah terima buku tanpa biaya tersembunyi</span>
      </div>
    </div>

    <div class="filter-bar" role="group" aria-label="Filter kota Book Point">
      <button
        v-for="kota in daftarKota"
        :key="kota"
        type="button"
        class="filter-pill"
        :class="{ aktif: kotaDipilih === kota }"
        @click="kotaDipilih = kota"
      >
        {{ kota }}
      </button>
    </div>

    <p v-if="galat" class="pesan-status" role="alert">{{ galat }}</p>
    <p v-else-if="sedangMuat" class="pesan-status">Memuat Book Point...</p>
    <p v-else-if="!titikTersaring.length" class="pesan-status">Belum ada Book Point di kota ini.</p>

    <PetaBookPoint
      v-if="!sedangMuat && !galat && titikTersaring.length"
      :points="titikTersaring"
      :fokus-id="titikFokusId"
    />

    <div class="point-grid">
      <article v-for="point in titikTersaring" :key="point.id" class="point-card">
        <div class="card-top">
          <span class="point-kota">{{ point.kota }}</span>
          <span class="point-jam">{{ point.jamBuka }}</span>
        </div>

        <h2>{{ point.nama }}</h2>

        <dl class="info-list">
          <div class="info-item">
            <dt>Alamat</dt>
            <dd>{{ point.alamat }}</dd>
          </div>
          <div class="info-item">
            <dt>Jam Operasional</dt>
            <dd>{{ point.jamBuka }}</dd>
          </div>
        </dl>

        <ul class="layanan-wrap" aria-label="Layanan">
          <li v-for="lyn in point.layanan" :key="lyn">{{ lyn }}</li>
        </ul>

        <div class="aksi-peta">
          <button
            v-if="punyaKoordinat(point)"
            type="button"
            class="btn-fokus-peta"
            @click="fokusDiPeta(point)"
          >
            Fokus di peta
          </button>
          <a
            :href="urlPeta(point)"
            target="_blank"
            rel="noopener noreferrer"
            class="peta"
          >
            <span>Google Maps</span>
            <span aria-hidden="true">→</span>
          </a>
        </div>
      </article>
    </div>
  </div>
</template>

<style scoped>
.container {
  max-width: 1180px;
  margin: 0 auto;
  padding: 36px 20px 68px;
  color: var(--teks-utama, #241e1a);
}

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  margin-bottom: 20px;
  padding-bottom: 22px;
  border-bottom: 1px solid var(--garis, #e6dccb);
}

.eyebrow {
  display: block;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: #a95530;
  margin-bottom: 6px;
}

.page-header h1 {
  margin: 0 0 8px;
  font-family: var(--font-serif, 'Newsreader', Georgia, serif);
  font-size: clamp(1.65rem, 2.6vw, 2.15rem);
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1.18;
}

.page-header p {
  margin: 0;
  color: var(--teks-sekunder, #6b5e53);
  font-size: 0.88rem;
  line-height: 1.55;
  max-width: 560px;
}

.header-meta {
  background: var(--bg-kartu, #fffdf9);
  border: 1px solid var(--garis, #e6dccb);
  border-radius: 10px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.header-meta strong {
  font-family: var(--font-serif, 'Newsreader', Georgia, serif);
  font-size: 1rem;
  font-weight: 500;
  color: #a95530;
}

.header-meta span {
  font-size: 0.75rem;
  color: var(--teks-sekunder, #6b5e53);
}

/* Filter kota */
.filter-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-bottom: 22px;
}

.filter-pill {
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid var(--garis, #e3dcd1);
  background: var(--bg-kartu, #fffdf9);
  color: var(--teks-sekunder, #6a6058);
  font-size: 0.78rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-pill:hover {
  border-color: #c86d44;
  color: var(--teks-utama, #1f1a17);
}

.filter-pill.aktif {
  background: #a95530;
  border-color: #a95530;
  color: #fffdf9;
  font-weight: 600;
}

/* Grid & Kartu */
.point-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 310px), 1fr));
  gap: 18px;
}

.point-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px;
  background: var(--bg-kartu, #fffdf9);
  border: 1px solid var(--garis, #e6dccb);
  border-radius: 14px;
  box-shadow: 0 8px 22px rgba(36, 30, 26, 0.04);
  transition: transform 0.2s ease, border-color 0.2s ease, box-shadow 0.2s ease;
}

.point-card:hover {
  transform: translateY(-2px);
  border-color: #d7c3aa;
  box-shadow: 0 14px 28px rgba(36, 30, 26, 0.08);
}

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.point-kota {
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #a95530;
  background: #f8ede6;
  padding: 4px 10px;
  border-radius: 999px;
}

.point-jam {
  font-size: 0.74rem;
  color: var(--teks-sekunder, #6b5e53);
  font-weight: 500;
}

h2 {
  margin: 0;
  font-family: var(--font-serif, 'Newsreader', Georgia, serif);
  font-size: 1.15rem;
  font-weight: 500;
  line-height: 1.3;
  color: var(--teks-utama, #1f1a17);
}

.info-list {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 0.84rem;
}

.info-item dt {
  color: #8c7f73;
  font-size: 0.7rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 2px;
}

.info-item dd {
  margin: 0;
  color: var(--teks-utama, #241e1a);
  line-height: 1.45;
}

.layanan-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 2px 0 0;
  padding: 0;
  list-style: none;
}

.layanan-wrap li {
  padding: 4px 10px;
  border-radius: 999px;
  background: var(--bg-krem, #f3ece1);
  border: 1px solid #e7ddd0;
  color: var(--teks-utama, #241e1a);
  font-size: 0.72rem;
  font-weight: 500;
}

.aksi-peta {
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid #eee6d9;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.btn-fokus-peta {
  border: 1px solid #d7c3aa;
  background: #f8ede6;
  color: #a95530;
  border-radius: 999px;
  padding: 5px 12px;
  font: inherit;
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s ease;
}

.btn-fokus-peta:hover {
  background: #f0dfd3;
}

.peta {
  margin-left: auto;
  color: #a95530;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  transition: color 0.2s ease;
}

.peta:hover {
  color: #8c4424;
}
.pesan-status {
  margin: 0 0 16px;
  font-size: 0.88rem;
  color: var(--teks-sekunder, #6b5e53);
}
</style>
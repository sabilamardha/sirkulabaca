<script setup>
import { computed, ref } from 'vue';

const pesanDonasi = ref('');
const filterStatus = ref('Semua');

const bukuDonasi = ref([
  {
    id: 201,
    judul: 'Paket Bacaan Anak Nusantara (5 Buku)',
    tujuan: 'Taman Bacaan Kampung Literasi',
    kondisi: 'Sangat Layak',
    status: 'Terbuka Diajukan',
  },
  {
    id: 202,
    judul: 'Modul Matematika & Logika Dasar',
    tujuan: 'Komunitas Belajar Remaja',
    kondisi: 'Baik',
    status: 'Tersalurkan',
  },
]);

const formDonasi = ref({
  judul: '',
  jumlah: 1,
  kondisi: 'Sangat Layak',
  tujuan: 'Book Point Pusat Literasi',
});

const daftarFilter = ['Semua', 'Terbuka Diajukan', 'Permintaan Diterima', 'Tersalurkan'];

const totalEksemplarTercatat = computed(() => {
  return bukuDonasi.value.reduce((acc, item) => {
    const match = String(item.judul).match(/\((\d+)\s*eks\.\)/i);
    return acc + (match ? Number(match[1]) : 1);
  }, 0);
});

const estimasiPoinDonasi = computed(() => totalEksemplarTercatat.value * 30);

const donasiTersaring = computed(() => {
  if (filterStatus.value === 'Semua') return bukuDonasi.value;
  return bukuDonasi.value.filter((item) => item.status === filterStatus.value);
});

const kirimDonasi = () => {
  if (!formDonasi.value.judul.trim()) return;
  const jumlahEks = Math.max(1, Number(formDonasi.value.jumlah) || 1);
  const tujuanAman = formDonasi.value.tujuan.trim() || 'Book Point Pusat Literasi';

  bukuDonasi.value.unshift({
    id: Date.now(),
    judul: `${formDonasi.value.judul.trim()} (${jumlahEks} eks.)`,
    tujuan: tujuanAman,
    kondisi: formDonasi.value.kondisi,
    status: 'Terbuka Diajukan',
  });

  formDonasi.value.judul = '';
  formDonasi.value.jumlah = 1;
  pesanDonasi.value = `Terima kasih! Donasi buku ke "${tujuanAman}" telah tercatat (+${jumlahEks * 30} estimasi poin).`;
};

const ajukanPermintaan = (item) => {
  item.status = 'Permintaan Diterima';
  pesanDonasi.value = `Permintaan untuk "${item.judul}" telah diajukan.`;
};
</script>

<template>
  <div class="container">
    <div class="page-header">
      <div class="header-kiri">
        <span class="eyebrow">GERAKAN BERBAGI BACAAN</span>
        <h1>Donasi Buku &amp; Penyaluran</h1>
        <p>
          Donasikan buku layak baca agar terus memberi manfaat, atau ajukan kebutuhan buku untuk
          komunitas dan pembaca.
        </p>
      </div>

      <div class="header-stats">
        <div class="stat-pill">
          <strong>{{ bukuDonasi.length }}</strong>
          <span>Daftar Donasi</span>
        </div>
        <div class="stat-pill aksen">
          <strong>+{{ estimasiPoinDonasi }} pts</strong>
          <span>Estimasi Poin</span>
        </div>
      </div>
    </div>

    <p v-if="pesanDonasi" class="alert-box" role="status">{{ pesanDonasi }}</p>

    <div class="donasi-grid">
      <form class="panel-card" @submit.prevent="kirimDonasi">
        <div class="panel-heading">
          <h2>Form Donasi Buku</h2>
          <span>Isi detail buku layak baca</span>
        </div>

        <label>
          Judul / Paket Buku
          <input
            v-model="formDonasi.judul"
            type="text"
            required
            placeholder="Contoh: Ensiklopedia Pengetahuan Umum"
          />
        </label>

        <div class="dua-kolom">
          <label>
            Jumlah Eksemplar
            <input v-model.number="formDonasi.jumlah" type="number" min="1" required />
          </label>

          <label>
            Kondisi Buku
            <select v-model="formDonasi.kondisi">
              <option>Sangat Layak</option>
              <option>Baik</option>
            </select>
          </label>
        </div>

        <label>
          Titik / Sasaran Penyaluran
          <input
            v-model="formDonasi.tujuan"
            type="text"
            placeholder="Contoh: Book Point Kedai Kopi Aksara"
          />
        </label>

        <button type="submit" class="btn-sage">Kirim Donasi Buku</button>
      </form>

      <section class="panel-card">
        <div class="daftar-head">
          <div>
            <h2>Daftar Donasi &amp; Informasi Penyaluran</h2>
            <span>{{ donasiTersaring.length }} item ditampilkan</span>
          </div>

          <div class="filter-chips" role="group" aria-label="Filter status donasi">
            <button
              v-for="st in daftarFilter"
              :key="st"
              type="button"
              class="chip-btn"
              :class="{ aktif: filterStatus === st }"
              @click="filterStatus = st"
            >
              {{ st }}
            </button>
          </div>
        </div>

        <div v-if="donasiTersaring.length" class="donasi-list">
          <article v-for="item in donasiTersaring" :key="item.id" class="donasi-item">
            <div class="donasi-info">
              <div class="donasi-top">
                <strong>{{ item.judul }}</strong>
                <span
                  class="status-badge"
                  :class="{
                    tersalurkan: item.status === 'Tersalurkan',
                    diterima: item.status === 'Permintaan Diterima',
                  }"
                >
                  {{ item.status }}
                </span>
              </div>
              <p>Penyaluran: {{ item.tujuan }} · Kondisi: {{ item.kondisi }}</p>
            </div>

            <button
              v-if="item.status === 'Terbuka Diajukan'"
              type="button"
              class="btn-outline"
              @click="ajukanPermintaan(item)"
            >
              Ajukan Buku
            </button>
          </article>
        </div>

        <p v-else class="kosong-teks">
          Belum ada data donasi untuk filter status "{{ filterStatus }}".
        </p>
      </section>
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
  margin-bottom: 24px;
  padding-bottom: 20px;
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
  margin: 0 0 6px;
  font-family: var(--font-serif, 'Newsreader', Georgia, serif);
  font-size: clamp(1.6rem, 2.5vw, 2.05rem);
  font-weight: 500;
  letter-spacing: -0.01em;
  line-height: 1.18;
}

.page-header p {
  margin: 0;
  color: var(--teks-sekunder, #6b5e53);
  font-size: 0.88rem;
  line-height: 1.55;
  max-width: 540px;
}

.header-stats {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.stat-pill {
  background: var(--bg-kartu, #fffdf9);
  border: 1px solid var(--garis, #e6dccb);
  border-radius: 10px;
  padding: 10px 14px;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-pill.aksen {
  background: #f8ede6;
  border-color: #e6cbb9;
}

.stat-pill strong {
  font-family: var(--font-serif, 'Newsreader', Georgia, serif);
  font-size: 1.05rem;
  font-weight: 600;
  color: #a95530;
}

.stat-pill span {
  font-size: 0.72rem;
  color: var(--teks-sekunder, #6b5e53);
}

.alert-box {
  margin: 0 0 20px;
  padding: 12px 16px;
  background: #e9f0eb;
  border: 1px solid #c5d6ca;
  border-radius: 10px;
  color: #263d2d;
  font-size: 0.86rem;
  font-weight: 500;
}

.donasi-grid {
  display: grid;
  grid-template-columns: 350px minmax(0, 1fr);
  gap: 24px;
  align-items: start;
}

.panel-card {
  display: grid;
  gap: 16px;
  padding: 22px;
  background: var(--bg-kartu, #fffdf9);
  border: 1px solid var(--garis, #e6dccb);
  border-radius: 14px;
  box-shadow: 0 8px 22px rgba(36, 30, 26, 0.04);
}

.panel-heading h2,
.daftar-head h2 {
  margin: 0 0 2px;
  font-family: var(--font-serif, 'Newsreader', Georgia, serif);
  font-size: 1.12rem;
  font-weight: 500;
}

.panel-heading span,
.daftar-head span {
  font-size: 0.75rem;
  color: var(--teks-sekunder, #6b5e53);
}

.dua-kolom {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

label {
  display: grid;
  gap: 6px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--teks-utama, #241e1a);
}

input,
select {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 10px 12px;
  border: 1px solid #dfd3c0;
  border-radius: 8px;
  background: #fff;
  color: #241e1a;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 400;
}

input:focus-visible,
select:focus-visible {
  outline: 2px solid #a95530;
  outline-offset: 1px;
}

.daftar-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  flex-wrap: wrap;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #eee6d9;
}

.filter-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.chip-btn {
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid var(--garis, #e3dcd1);
  background: var(--bg-krem, #f5efe6);
  color: var(--teks-sekunder, #6b5e53);
  font-size: 0.72rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.18s ease;
}

.chip-btn:hover {
  border-color: #a95530;
  color: var(--teks-utama, #241e1a);
}

.chip-btn.aktif {
  background: #a95530;
  border-color: #a95530;
  color: #fffdf9;
  font-weight: 600;
}

.donasi-list {
  display: grid;
}

.donasi-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  padding: 16px 0;
  border-top: 1px solid #eee6d9;
  font-size: 0.9rem;
}

.donasi-item:first-child {
  border-top: 0;
  padding-top: 4px;
}

.donasi-item:last-child {
  padding-bottom: 0;
}

.donasi-info {
  flex: 1 1 240px;
}

.donasi-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.donasi-info strong {
  font-size: 0.92rem;
  color: var(--teks-utama, #241e1a);
}

.donasi-info p {
  display: block;
  margin: 5px 0 0;
  color: #6b5e53;
  font-size: 0.8rem;
}

.status-badge {
  padding: 4px 10px;
  border-radius: 999px;
  background: #f5ede3;
  color: #8c4424;
  font-size: 0.72rem;
  font-weight: 600;
}

.status-badge.diterima {
  background: #fdf2e6;
  color: #9a531e;
}

.status-badge.tersalurkan {
  background: #e9f0eb;
  color: #355a43;
}

.btn-sage,
.btn-outline {
  border: 1px solid #a95530;
  border-radius: 8px;
  font: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.18s ease;
}

.btn-sage {
  padding: 11px 16px;
  background: #a95530;
  color: #fffdf9;
}

.btn-sage:hover {
  background: #8c4424;
}

.btn-outline {
  padding: 8px 14px;
  background: transparent;
  color: #a95530;
}

.btn-outline:hover {
  background: #f6eee4;
}

.kosong-teks {
  margin: 0;
  padding: 18px 0;
  font-size: 0.84rem;
  color: var(--teks-sekunder, #6b5e53);
}

@media (max-width: 860px) {
  .donasi-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .dua-kolom {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
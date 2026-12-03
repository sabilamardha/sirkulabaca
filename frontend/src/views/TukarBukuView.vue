<script setup>
import { computed, ref } from 'vue';

const cariIngin = ref('');
const pesanStatus = ref('');

const bukuDitawarkan = ref([
  {
    id: 101,
    judul: 'Filosofi Teras',
    kondisi: 'Baik',
    mencari: 'Buku sejarah atau esai sosial',
    pemilik: 'Nadia R.',
    status: 'Tersedia',
  },
  {
    id: 102,
    judul: 'Desain Produk Digital',
    kondisi: 'Sangat Layak',
    mencari: 'Buku manajemen atau pemasaran',
    pemilik: 'Reza K.',
    status: 'Tersedia',
  },
]);

const formTukar = ref({
  judul: '',
  kondisi: 'Sangat Layak',
  mencari: '',
});

const daftarTersedia = computed(() => {
  const k = cariIngin.value.trim().toLowerCase();
  if (!k) return bukuDitawarkan.value;
  return bukuDitawarkan.value.filter(
    (b) => b.judul.toLowerCase().includes(k) || b.mencari.toLowerCase().includes(k)
  );
});

const tambahPenawaranTukar = () => {
  if (!formTukar.value.judul.trim()) return;
  bukuDitawarkan.value.unshift({
    id: Date.now(),
    judul: formTukar.value.judul.trim(),
    kondisi: formTukar.value.kondisi,
    mencari: formTukar.value.mencari.trim() || 'Terbuka untuk diskusi pertukaran',
    pemilik: 'Kamu (Pengguna)',
    status: 'Tersedia',
  });
  formTukar.value.judul = '';
  formTukar.value.mencari = '';
  pesanStatus.value = 'Buku tawaran pertukaran berhasil ditambahkan ke daftar.';
};

const ajukanPertukaran = (item) => {
  item.status = 'Menunggu Persetujuan';
  pesanStatus.value = `Pengajuan tukar untuk "${item.judul}" telah dikirim ke ${item.pemilik}.`;
};
</script>

<template>
  <div class="container">
    <div class="page-header">
      <h1>Tukar Buku (Book Exchange)</h1>
      <p>Unggah buku yang ingin kamu tukarkan, cari buku incaran, dan ajukan pertukaran.</p>
    </div>

    <p v-if="pesanStatus" class="alert-box">{{ pesanStatus }}</p>

    <div class="tukar-grid">
      <form class="panel-card" @submit.prevent="tambahPenawaranTukar">
        <h2>Unggah Buku untuk Ditukar</h2>

        <label>
          Judul Buku yang Ditawarkan
          <input v-model="formTukar.judul" type="text" required placeholder="Contoh: Atomic Habits" />
        </label>

        <label>
          Kondisi Buku
          <select v-model="formTukar.kondisi">
            <option>Sangat Layak</option>
            <option>Baik</option>
            <option>Ada Catatan</option>
          </select>
        </label>

        <label>
          Buku / Topik yang Diinginkan
          <input
            v-model="formTukar.mencari"
            type="text"
            placeholder="Contoh: Novel sastra atau buku desain"
          />
        </label>

        <button type="submit" class="btn-utama">Publikasikan Tawaran Tukar</button>
      </form>

      <section class="panel-card">
        <div class="daftar-head">
          <h2>Cari Buku yang Diinginkan</h2>
          <input
            v-model="cariIngin"
            type="search"
            placeholder="Cari judul atau buku incaran..."
          />
        </div>

        <div class="list-tukar">
          <p v-if="!daftarTersedia.length">Tidak ada buku yang cocok dengan pencarian.</p>
          <article v-for="item in daftarTersedia" :key="item.id" class="tukar-item">
            <div>
              <strong>{{ item.judul }}</strong>
              <p>Kondisi: {{ item.kondisi }} · Pemilik: {{ item.pemilik }}</p>
              <small>Mencari: {{ item.mencari }}</small>
            </div>
            <div class="tukar-aksi">
              <span class="status-badge">{{ item.status }}</span>
              <button
                type="button"
                class="btn-sekunder"
                :disabled="item.status !== 'Tersedia'"
                @click="ajukanPertukaran(item)"
              >
                {{ item.status === 'Tersedia' ? 'Ajukan Tukar' : 'Diajukan' }}
              </button>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 1180px; margin: 0 auto; padding: 32px 20px 64px; color: #241e1a; }
.page-header { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #e6dccb; }
.page-header h1 { margin: 0 0 6px; font-size: 1.6rem; letter-spacing: -0.01em; }
.page-header p { margin: 0; color: #6b5e53; font-size: 0.88rem; }
.alert-box { margin: 0 0 20px; padding: 12px 16px; background: #e9f0eb; border: 1px solid #c5d6ca; border-radius: 10px; color: #263d2d; font-size: 0.86rem; }
.tukar-grid, .donasi-grid { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 24px; align-items: start; }
.panel-card { display: grid; gap: 16px; padding: 22px; background: #fffdf9; border: 1px solid #e6dccb; border-radius: 12px; }
.panel-card h2 { margin: 0; font-size: 1.05rem; }
label { display: grid; gap: 6px; font-size: 0.8rem; font-weight: 600; }
input, select { box-sizing: border-box; width: 100%; min-width: 0; padding: 10px 12px; border: 1px solid #dfd3c0; border-radius: 8px; background: #fff; color: #241e1a; font: inherit; font-size: 0.86rem; font-weight: 400; }
input:focus-visible, select:focus-visible { outline: 2px solid #a95530; outline-offset: 1px; }
.daftar-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.daftar-head input { max-width: 260px; }
.list-tukar, .donasi-list { display: grid; }
.tukar-item, .donasi-item { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 16px 0; border-top: 1px solid #eee6d9; font-size: 0.9rem; }
.tukar-item:last-child, .donasi-item:last-child { padding-bottom: 0; }
.tukar-item p, .tukar-item small, .donasi-item p, .donasi-item small { display: block; margin: 4px 0 0; color: #6b5e53; font-size: 0.8rem; }
.donasi-item .status-teks { color: #476a54; font-weight: 600; }
.tukar-aksi { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.status-badge { padding: 4px 10px; border-radius: 999px; background: #e9f0eb; color: #355a43; font-size: 0.72rem; font-weight: 600; }
.btn-utama, .btn-sage, .btn-sekunder, .btn-outline { border: 1px solid #a95530; border-radius: 8px; font: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
.btn-utama, .btn-sage { padding: 11px 16px; background: #a95530; color: #fffdf9; }
.btn-utama:hover, .btn-sage:hover { background: #8c4424; }
.btn-sekunder, .btn-outline { padding: 8px 14px; background: transparent; color: #a95530; }
.btn-sekunder:hover:not(:disabled), .btn-outline:hover { background: #f6eee4; }
.btn-sekunder:disabled { border-color: #dfd3c0; color: #8c7f73; cursor: default; }
@media (max-width: 860px) {
  .tukar-grid, .donasi-grid { grid-template-columns: minmax(0, 1fr); }
  .daftar-head input { max-width: none; }
}
</style>

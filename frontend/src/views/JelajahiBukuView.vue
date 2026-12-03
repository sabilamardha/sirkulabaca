<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import CardBuku from '../components/CardBuku.vue';
import FilterMarketplace from '../components/FilterMarketplace.vue';
import { DATA_BUKU, KATEGORI_BUKU } from '../data/bukuDummy';

const route = useRoute();

const buatFilterAwal = () => ({
  q: typeof route.query.q === 'string' ? route.query.q : '',
  kategori: typeof route.query.kategori === 'string' ? route.query.kategori : '',
  hargaMaks: '',
  kondisi: '',
  lokasi: '',
});

const filter = ref(buatFilterAwal());
const bukuTerpilih = ref(null);
const pesanAksi = ref('');

watch(
  () => route.query,
  (q) => {
    filter.value = {
      ...filter.value,
      q: typeof q.q === 'string' ? q.q : filter.value.q,
      kategori: typeof q.kategori === 'string' ? q.kategori : filter.value.kategori,
    };
  }
);

const namaKategori = computed(() => KATEGORI_BUKU.map((k) => k.nama));
const daftarKondisi = computed(() => [...new Set(DATA_BUKU.map((b) => b.kondisi))]);
const daftarLokasi = computed(() => [...new Set(DATA_BUKU.map((b) => b.lokasi))]);

const hasilBuku = computed(() => {
  const kata = filter.value.q.trim().toLowerCase();
  const maxHarga = filter.value.hargaMaks === '' ? null : Number(filter.value.hargaMaks);

  return DATA_BUKU.filter((buku) => {
    const cocokKata =
      !kata ||
      buku.judul.toLowerCase().includes(kata) ||
      buku.penulis.toLowerCase().includes(kata) ||
      buku.penjual.toLowerCase().includes(kata);

    const cocokKategori = !filter.value.kategori || buku.kategori === filter.value.kategori;
    const cocokKondisi = !filter.value.kondisi || buku.kondisi === filter.value.kondisi;
    const cocokLokasi = !filter.value.lokasi || buku.lokasi === filter.value.lokasi;
    const cocokHarga = maxHarga === null || Number(buku.harga) <= maxHarga;

    return cocokKata && cocokKategori && cocokKondisi && cocokLokasi && cocokHarga;
  });
});

const resetFilter = () => {
  filter.value = {
    q: '',
    kategori: '',
    hargaMaks: '',
    kondisi: '',
    lokasi: '',
  };
};

const formatRupiah = (angka) => {
  if (!angka || angka === 0) return 'Gratis / Donasi';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(angka);
};

const ajukanMinat = (buku) => {
  pesanAksi.value = `Permintaan untuk "${buku.judul}" (${buku.penjual}) telah dicatat sebagai simulasi alur transaksi.`;
};
</script>

<template>
  <div class="marketplace-page">
    <div class="container">
      <div class="page-header">
        <h1>Jelajahi Marketplace Buku</h1>
        <p>
          Temukan buku bekas layak pakai berdasarkan kategori, harga, kondisi, dan lokasi
          penjual.
        </p>
      </div>

      <p v-if="pesanAksi" class="alert-info">{{ pesanAksi }}</p>

      <div class="marketplace-layout">
        <FilterMarketplace
          v-model:filter="filter"
          :daftar-kategori="namaKategori"
          :daftar-kondisi="daftarKondisi"
          :daftar-lokasi="daftarLokasi"
          @reset="resetFilter"
        />

        <section class="katalog-area">
          <div class="katalog-meta">
            <span>Menampilkan <strong>{{ hasilBuku.length }}</strong> buku</span>
          </div>

          <div v-if="hasilBuku.length" class="buku-grid">
            <CardBuku
              v-for="buku in hasilBuku"
              :key="buku.id"
              :buku="buku"
              @pilih="bukuTerpilih = $event"
            />
          </div>

          <div v-else class="kosong-box">
            <h3>Buku tidak ditemukan</h3>
            <p>Coba ubah kata kunci pencarian atau reset filter untuk melihat rak lengkap.</p>
            <button type="button" class="btn-utama" @click="resetFilter">Tampilkan Semua</button>
          </div>
        </section>
      </div>

      <div v-if="bukuTerpilih" class="modal-backdrop" @click.self="bukuTerpilih = null">
        <div class="modal-card">
          <button type="button" class="modal-close" @click="bukuTerpilih = null">✕</button>
          <div class="modal-grid">
            <img :src="bukuTerpilih.foto" :alt="bukuTerpilih.judul" class="modal-foto" />
            <div class="modal-info">
              <span class="modal-tag">{{ bukuTerpilih.kategori }} · {{ bukuTerpilih.lokasi }}</span>
              <h2>{{ bukuTerpilih.judul }}</h2>
              <p class="modal-penulis">Penulis: {{ bukuTerpilih.penulis }}</p>
              <p class="modal-harga">{{ formatRupiah(bukuTerpilih.harga) }}</p>
              <ul class="modal-detail">
                <li><strong>Kondisi:</strong> {{ bukuTerpilih.kondisi }}</li>
                <li><strong>Penjual / Pemilik:</strong> {{ bukuTerpilih.penjual }}</li>
                <li><strong>Jenis Layanan:</strong> {{ bukuTerpilih.tipe.toUpperCase() }}</li>
              </ul>
              <button type="button" class="btn-utama" @click="ajukanMinat(bukuTerpilih)">
                Ajukan Transaksi / Minat
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 1180px; margin: 0 auto; padding: 32px 20px 64px; }
.page-header { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #e6dccb; }
.page-header h1 { margin: 0 0 6px; font-size: 1.6rem; letter-spacing: -0.01em; }
.page-header p, .katalog-meta, .modal-penulis { color: #6b5e53; font-size: 0.88rem; }
.page-header p { margin: 0; }
.alert-info { background: #f3ece1; border: 1px solid #d8c8b0; padding: 12px 16px; border-radius: 10px; font-size: 0.86rem; }
.marketplace-layout { display: grid; grid-template-columns: 250px minmax(0, 1fr); gap: 24px; align-items: start; }
.marketplace-layout :deep(input:not([type='checkbox'], [type='radio'], [type='range'])),
.marketplace-layout :deep(select) { width: 100%; font: inherit; font-size: 0.84rem; border-radius: 8px; }
.katalog-meta { margin-bottom: 14px; }
.buku-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 16px; }
.kosong-box { background: #fffdf9; border: 1px solid #e6dccb; border-radius: 12px; padding: 36px 24px; text-align: center; }
.btn-utama { background: #a95530; color: #fffdf9; border: 0; border-radius: 8px; padding: 10px 16px; font: inherit; font-size: 0.86rem; font-weight: 600; cursor: pointer; }
.modal-backdrop { position: fixed; inset: 0; background: rgba(36, 30, 26, 0.5); display: grid; place-items: center; padding: 16px; z-index: 40; }
.modal-card { position: relative; background: #fffdf9; border-radius: 16px; max-width: 640px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 24px; }
.modal-close { position: absolute; top: 12px; right: 12px; z-index: 1; width: 32px; height: 32px; border: 0; border-radius: 50%; background: #f3ece1; cursor: pointer; }
.modal-grid { display: grid; grid-template-columns: 200px minmax(0, 1fr); gap: 22px; }
.modal-foto { width: 100%; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 10px; }
.modal-tag { display: block; padding-right: 36px; font-size: 0.78rem; font-weight: 600; color: #8a5a3c; }
.modal-info h2 { margin: 6px 0; font-size: 1.3rem; }
.modal-penulis { margin: 0 0 10px; }
.modal-harga { margin: 0 0 12px; font-size: 1.15rem; font-weight: 700; color: #a95530; }
.modal-detail { list-style: none; padding: 0; margin: 0 0 18px; display: grid; gap: 6px; font-size: 0.86rem; }
@media (max-width: 860px) {
  .marketplace-layout, .modal-grid { grid-template-columns: minmax(0, 1fr); }
  .modal-foto { max-width: 200px; }
}
@media (max-width: 420px) {
  .buku-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
}
</style>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import CardBuku from '../components/CardBuku.vue';
import FilterMarketplace from '../components/FilterMarketplace.vue';
import { ambilBuku, ambilKategori, ambilOpsi, labelHarga } from '../api/buku.js';
import { ajukanBeli } from '../api/transaksi.js';
import { ambilBookPoint } from '../api/bookPoint.js';
import { sudahLogin, penggunaSaatIni } from '../stores/auth.js';

const route = useRoute();
const router = useRouter();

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

// Pembelian
const bookPointId = ref('');
const daftarBookPoint = ref([]);
const sedangKirim = ref(false);
const galatModal = ref('');

// Data dari API
const LIMIT_PER_HALAMAN = 12;
const hasilBuku = ref([]);
const totalBuku = ref(0);
const halaman = ref(1);
const sedangMuat = ref(true);
const galat = ref('');
const namaKategori = ref([]);
const daftarKondisi = ref([]);
const daftarLokasi = ref([]);

const totalHalaman = computed(() => Math.max(1, Math.ceil(totalBuku.value / LIMIT_PER_HALAMAN)));
const awalRentang = computed(() => (totalBuku.value === 0 ? 0 : (halaman.value - 1) * LIMIT_PER_HALAMAN + 1));
const akhirRentang = computed(() => Math.min(totalBuku.value, halaman.value * LIMIT_PER_HALAMAN));

// Penanda request terbaru: hasil request lama diabaikan supaya tampilan tidak tertukar
let nomorMuat = 0;
const muatBuku = async () => {
  const saya = ++nomorMuat;
  sedangMuat.value = true;
  galat.value = '';
  try {
    const hasil = await ambilBuku({ ...filter.value, limit: LIMIT_PER_HALAMAN, halaman: halaman.value });
    if (saya === nomorMuat) {
      hasilBuku.value = hasil.data;
      totalBuku.value = hasil.total ?? hasil.data.length;
    }
  } catch (err) {
    if (saya === nomorMuat) galat.value = err.message;
  } finally {
    if (saya === nomorMuat) sedangMuat.value = false;
  }
};

const pindahHalaman = (ke) => {
  if (ke < 1 || ke > totalHalaman.value || ke === halaman.value) return;
  halaman.value = ke;
  muatBuku();
  window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Tunggu 300 ms setelah berhenti mengetik, baru cari ke server
let timer;
watch(
  filter,
  () => {
    clearTimeout(timer);
    halaman.value = 1;
    timer = setTimeout(muatBuku, 300);
  },
  { deep: true }
);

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

onMounted(async () => {
  muatBuku();
  ambilBookPoint()
    .then((semua) => {
      // untuk jual beli hanya Book Point yang melayani pengambilan/COD
      daftarBookPoint.value = semua.filter((b) => b.layanan.includes('Pengambilan COD'));
    })
    .catch(() => {}); // opsional, abaikan bila gagal
  const [kat, opsi] = await Promise.allSettled([ambilKategori(), ambilOpsi()]);
  if (kat.status === 'fulfilled') namaKategori.value = kat.value.map((k) => k.nama);
  if (opsi.status === 'fulfilled') {
    daftarKondisi.value = opsi.value.kondisi;
    daftarLokasi.value = opsi.value.lokasi;
  }
});

onUnmounted(() => clearTimeout(timer));

const resetFilter = () => {
  filter.value = { q: '', kategori: '', hargaMaks: '', kondisi: '', lokasi: '' };
};

const pilihBuku = (buku) => {
  bukuTerpilih.value = buku;
  bookPointId.value = '';
  galatModal.value = '';
};

const teksTombol = (buku) => {
  if (buku.tipe === 'tukar') return 'Lihat di Tukar Buku';
  if (buku.tipe === 'donasi') return 'Lihat di Donasi';
  return 'Ajukan Beli';
};

const chatPenjual = (buku) => {
  if (!sudahLogin.value) return router.push({ name: 'login', query: { next: `/chat?dengan=${buku.pemilik_id}` } });
  bukuTerpilih.value = null;
  router.push({ name: 'chat', query: { dengan: buku.pemilik_id } });
};

const aksiUtama = async (buku) => {
  // Buku tukar & donasi diproses di halamannya masing-masing
  if (buku.tipe === 'tukar') return router.push('/tukar-buku');
  if (buku.tipe === 'donasi') return router.push('/donasi');
  if (!sudahLogin.value) return router.push({ name: 'login', query: { next: '/jelajahi' } });

  sedangKirim.value = true;
  galatModal.value = '';
  try {
    await ajukanBeli({ buku_id: buku.id, book_point_id: bookPointId.value });
    pesanAksi.value = `Pesanan untuk "${buku.judul}" sudah dikirim ke ${buku.penjual}. Pantau statusnya di halaman Pesanan.`;
    bukuTerpilih.value = null;
    await muatBuku();
  } catch (err) {
    galatModal.value = err.message;
  } finally {
    sedangKirim.value = false;
  }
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
      <p v-if="galat" class="alert-info" role="alert">{{ galat }}</p>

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
            <span v-if="sedangMuat">Memuat buku...</span>
            <span v-else-if="totalBuku === 0">Menampilkan <strong>0</strong> buku</span>
            <span v-else>
              Menampilkan <strong>{{ awalRentang }}–{{ akhirRentang }}</strong> dari
              <strong>{{ totalBuku }}</strong> buku
            </span>
          </div>

          <div v-if="hasilBuku.length" class="buku-grid">
            <CardBuku
              v-for="buku in hasilBuku"
              :key="buku.id"
              :buku="buku"
              @pilih="pilihBuku($event)"
            />
          </div>

          <div v-if="totalHalaman > 1 && hasilBuku.length" class="paginasi" role="navigation" aria-label="Navigasi halaman katalog">
            <button
              type="button"
              class="btn-halaman"
              :disabled="halaman <= 1 || sedangMuat"
              @click="pindahHalaman(halaman - 1)"
            >
              ← Sebelumnya
            </button>
            <span class="info-halaman">
              Halaman <strong>{{ halaman }}</strong> dari <strong>{{ totalHalaman }}</strong>
            </span>
            <button
              type="button"
              class="btn-halaman"
              :disabled="halaman >= totalHalaman || sedangMuat"
              @click="pindahHalaman(halaman + 1)"
            >
              Berikutnya →
            </button>
          </div>

          <div v-else-if="!sedangMuat && !galat" class="kosong-box">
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
              <p class="modal-harga">{{ labelHarga(bukuTerpilih) }}</p>
              <ul class="modal-detail">
                <li><strong>Kondisi:</strong> {{ bukuTerpilih.kondisi }}</li>
                <li><strong>Penjual / Pemilik:</strong> {{ bukuTerpilih.penjual }}</li>
                <li><strong>Jenis Layanan:</strong> {{ bukuTerpilih.tipe.toUpperCase() }}</li>
                <li v-if="bukuTerpilih.deskripsi"><strong>Catatan:</strong> {{ bukuTerpilih.deskripsi }}</li>
              </ul>
              <template v-if="bukuTerpilih.tipe === 'jual' && sudahLogin && bukuTerpilih.pemilik_id !== penggunaSaatIni.id">
                <label v-if="daftarBookPoint.length" class="modal-field">
                  Lokasi serah terima (opsional)
                  <select v-model="bookPointId">
                    <option value="">Belum ditentukan</option>
                    <option v-for="bp in daftarBookPoint" :key="bp.id" :value="bp.id">{{ bp.nama }} ({{ bp.kota }})</option>
                  </select>
                </label>
                <p class="modal-catatan">Pembayaran dilakukan langsung saat serah terima. Biaya layanan platform ditampilkan di halaman Pesanan.</p>
              </template>
              <p v-if="galatModal" class="modal-galat" role="alert">{{ galatModal }}</p>
              <p v-if="sudahLogin && bukuTerpilih.pemilik_id === penggunaSaatIni.id" class="modal-catatan">Ini bukumu sendiri.</p>
              <p v-if="sudahLogin && bukuTerpilih.pemilik_id === penggunaSaatIni.id" class="modal-catatan">Ini bukumu sendiri.</p>
              <div v-else class="modal-aksi">
                <button
                  type="button"
                  class="btn-utama"
                  :disabled="sedangKirim"
                  @click="aksiUtama(bukuTerpilih)"
                >
                  {{ sedangKirim ? 'Mengirim...' : teksTombol(bukuTerpilih) }}
                </button>
                <button
                  type="button"
                  class="btn-chat-modal"
                  @click="chatPenjual(bukuTerpilih)"
                >
                  Chat Penjual
                </button>
              </div>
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
.modal-field { display: grid; gap: 6px; margin-bottom: 12px; font-size: 0.8rem; font-weight: 600; }
.modal-field select { padding: 9px 11px; border: 1px solid #dfd3c0; border-radius: 8px; background: #fff; font: inherit; font-size: 0.86rem; font-weight: 400; }
.modal-catatan { margin: 0 0 12px; font-size: 0.8rem; color: #6b5e53; }
.modal-galat { margin: 0 0 12px; padding: 9px 12px; border-radius: 8px; background: #fbe9e4; color: #8a2f18; font-size: 0.82rem; }
.btn-utama:disabled { opacity: 0.6; cursor: wait; }
.modal-aksi { display: flex; gap: 10px; flex-wrap: wrap; }
.btn-chat-modal {
  background: #f8ede6;
  color: #a95530;
  border: 1px solid #d7c3aa;
  border-radius: 8px;
  padding: 10px 16px;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
}
.btn-chat-modal:hover { background: #f0dfd3; }
.paginasi {
  margin-top: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-wrap: wrap;
}
.btn-halaman {
  background: #fffdf9;
  color: #241e1a;
  border: 1px solid #dfd3c0;
  border-radius: 8px;
  padding: 8px 14px;
  font: inherit;
  font-size: 0.84rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, background 0.2s ease;
}
.btn-halaman:hover:not(:disabled) { border-color: #a95530; background: #f8ede6; }
.btn-halaman:disabled { opacity: 0.45; cursor: not-allowed; }
.info-halaman { font-size: 0.86rem; color: #6b5e53; }
</style>

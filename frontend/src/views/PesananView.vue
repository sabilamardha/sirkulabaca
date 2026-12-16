<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { transaksiSaya, ubahTransaksi } from '../api/transaksi.js';
import { buatPembayaranSnap } from '../api/pembayaran.js';
import { ambilUlasanBelum, kirimUlasanTransaksi } from '../api/ulasan.js';
import fotoRakAsli from '../assets/rak-buku.jpg';

const masuk = ref([]);
const keluar = ref([]);
const tabAktif = ref('keluar');
const sedangMuat = ref(true);
const pesanError = ref('');
const ulasanBelum = ref([]);
const ulasanTerbuka = ref(null);
const ratingDraft = ref(5);
const komentarDraft = ref('');
const sedangKirimUlasan = ref(false);
const sedangBayarId = ref(null);

const labelBayar = {
  belum_bayar: 'COD / Belum dibayar',
  menunggu: 'Menunggu pembayaran',
  lunas: 'Lunas (Online)',
  gagal: 'Pembayaran gagal',
  kadaluarsa: 'Pembayaran kedaluwarsa',
};

const bayarOnline = async (t) => {
  pesanError.value = '';
  sedangBayarId.value = t.id;
  try {
    const hasil = await buatPembayaranSnap(t.id);
    window.open(hasil.redirect_url, '_blank', 'noopener,noreferrer');
    await muat();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangBayarId.value = null;
  }
};

const labelStatus = {
  menunggu: 'Menunggu persetujuan',
  disetujui: 'Disetujui, silakan serah terima',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  selesai: 'Selesai',
};

const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

const daftar = computed(() => (tabAktif.value === 'masuk' ? masuk.value : keluar.value));

const muat = async () => {
  try {
    const [data, ulasan] = await Promise.all([
      transaksiSaya(),
      ambilUlasanBelum(),
    ]);

    masuk.value = data.masuk;
    keluar.value = data.keluar;
    ulasanBelum.value = ulasan.data.filter((item) => item.jenis === 'transaksi');
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangMuat.value = false;
  }
};

const bisaDiulas = (transaksi) =>
  transaksi.status === 'selesai' &&
  ulasanBelum.value.some(
    (item) => item.aktivitas_id === transaksi.id
  );

const bukaFormUlasan = (transaksi) => {
  ulasanTerbuka.value = transaksi.id;
  ratingDraft.value = 5;
  komentarDraft.value = '';
  pesanError.value = '';
};

const kirimUlasan = async (transaksi) => {
  pesanError.value = '';
  sedangKirimUlasan.value = true;

  try {
    await kirimUlasanTransaksi(transaksi.id, {
      rating: ratingDraft.value,
      komentar: komentarDraft.value,
    });

    ulasanTerbuka.value = null;
    await muat();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangKirimUlasan.value = false;
  }
};
onMounted(muat);

const KONFIRMASI = {
  tolak: 'Tolak pesanan ini?',
  batal: 'Batalkan pesanan ini?',
  selesai: 'Tandai pesanan ini selesai (buku sudah diserahterimakan dan dibayar)?',
};

const aksi = async (item, nama) => {
  if (KONFIRMASI[nama] && !window.confirm(KONFIRMASI[nama])) return;
  pesanError.value = '';
  try {
    await ubahTransaksi(item.id, nama);
  } catch (err) {
    pesanError.value = err.message;
  }
  await muat(); // selalu segarkan, data bisa berubah di sisi lain
};
</script>

<template>
  <div class="container">
    <div class="page-header">
      <h1>Pesanan Jual Beli</h1>
      <p>Pantau pembelian bukumu dan pesanan yang masuk untuk bukumu. Pembayaran dilakukan langsung saat serah terima.</p>
    </div>

    <p v-if="pesanError" class="alert-error" role="alert">{{ pesanError }}</p>

    <section class="panel-card">
      <div class="daftar-head">
        <h2>Daftar Pesanan</h2>
        <div class="tab-row" role="tablist">
          <button type="button" role="tab" class="tab" :class="{ aktif: tabAktif === 'keluar' }" :aria-selected="tabAktif === 'keluar'" @click="tabAktif = 'keluar'">
            Pembelianku ({{ keluar.length }})
          </button>
          <button type="button" role="tab" class="tab" :class="{ aktif: tabAktif === 'masuk' }" :aria-selected="tabAktif === 'masuk'" @click="tabAktif = 'masuk'">
            Pesanan masuk ({{ masuk.length }})
          </button>
        </div>
      </div>

      <p v-if="sedangMuat" class="teks-kecil">Memuat pesanan...</p>
      <p v-else-if="!daftar.length" class="teks-kecil">
        {{ tabAktif === 'masuk' ? 'Belum ada pesanan untuk bukumu.' : 'Kamu belum membeli buku.' }}
        <RouterLink v-if="tabAktif === 'keluar'" to="/jelajahi">Jelajahi buku</RouterLink>
      </p>

      <div class="list">
        <article v-for="t in daftar" :key="t.id" class="item">
          <div class="info">
            <img :src="t.buku_foto || fotoRakAsli" :alt="t.buku_judul" class="mini-foto" />
            <div>
              <strong>{{ t.buku_judul }}</strong>
              <p>
                <template v-if="t.peran === 'penjual'">Pembeli: {{ t.pembeli_nama }}</template>
                <template v-else>Penjual: {{ t.penjual_nama }}</template>
              </p>
              <small>
                Harga {{ rupiah(t.harga) }} + biaya layanan {{ rupiah(t.biaya_layanan) }}
                = <strong>{{ rupiah(t.harga + t.biaya_layanan) }}</strong>
              </small>
              <small v-if="t.book_point_nama">Serah terima di: {{ t.book_point_nama }} ({{ t.book_point_kota }})</small>
            </div>
          </div>
          <div class="aksi">
            <span class="badge" :class="`status-${t.status}`">{{ labelStatus[t.status] }}</span>
            <span
              v-if="t.metode_pembayaran === 'online' || t.status_pembayaran === 'lunas'"
              class="badge"
              :class="`bayar-${t.status_pembayaran}`"
            >
              {{ labelBayar[t.status_pembayaran] }}
            </span>
            <template v-if="t.status === 'menunggu' && t.peran === 'penjual'">
              <button type="button" class="btn-sekunder" @click="aksi(t, 'setujui')">Setujui</button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="aksi(t, 'tolak')">Tolak</button>
            </template>
            <button v-if="t.status === 'menunggu' && t.peran === 'pembeli'" type="button" class="btn-sekunder btn-bahaya" @click="aksi(t, 'batal')">
              Batalkan
            </button>
            <template v-if="t.status === 'disetujui'">
              <button
                v-if="t.peran === 'pembeli' && t.status_pembayaran !== 'lunas'"
                type="button"
                class="btn-sekunder"
                :disabled="sedangBayarId === t.id"
                @click="bayarOnline(t)"
              >
                {{ sedangBayarId === t.id ? 'Membuka...' : (t.status_pembayaran === 'menunggu' ? 'Lanjutkan Bayar' : 'Bayar Online') }}
              </button>
              <button type="button" class="btn-sekunder" @click="aksi(t, 'selesai')">Tandai Selesai</button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="aksi(t, 'batal')">Batalkan</button>
            </template>
          </div>

          <form
            v-if="bisaDiulas(t) && ulasanTerbuka === t.id"
            class="form-ulasan"
            @submit.prevent="kirimUlasan(t)"
          >
            <strong>Beri ulasan untuk transaksi ini</strong>
            <p class="teks-kecil">Bagaimana pengalamanmu bertransaksi dengan pengguna ini?</p>

            <div class="pilihan-rating" aria-label="Pilih rating">
              <button
                v-for="nilai in [1, 2, 3, 4, 5]"
                :key="nilai"
                type="button"
                class="bintang"
                :class="{ dipilih: nilai <= ratingDraft }"
                :aria-label="`${nilai} bintang`"
                :aria-pressed="ratingDraft === nilai"
                @click="ratingDraft = nilai"
              >&#9733;</button>
            </div>

            <textarea
              v-model="komentarDraft"
              maxlength="1000"
              rows="3"
              placeholder="Tulis pengalamanmu (opsional, maksimal 1.000 karakter)"
            ></textarea>

            <small class="teks-kecil">{{ komentarDraft.length }}/1000 karakter</small>

            <div class="aksi">
              <button type="submit" class="btn-sekunder" :disabled="sedangKirimUlasan">
                {{ sedangKirimUlasan ? 'Mengirim...' : 'Kirim Ulasan' }}
              </button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="ulasanTerbuka = null">
                Batal
              </button>
            </div>
          </form>

          <button
            v-else-if="bisaDiulas(t)"
            type="button"
            class="btn-sekunder"
            @click="bukaFormUlasan(t)"
          >
            Beri Ulasan
          </button>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.container { max-width: 1000px; margin: 0 auto; padding: 32px 20px 64px; color: #241e1a; }
.page-header { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #e6dccb; }
.page-header h1 { margin: 0 0 6px; font-size: 1.6rem; letter-spacing: -0.01em; }
.page-header p { margin: 0; color: #6b5e53; font-size: 0.88rem; }
.alert-error { margin: 0 0 20px; padding: 12px 16px; background: #fbe9e4; border: 1px solid #e3b5a8; border-radius: 10px; color: #8a2f18; font-size: 0.86rem; }
.panel-card { display: grid; gap: 16px; padding: 22px; background: #fffdf9; border: 1px solid #e6dccb; border-radius: 12px; }
.panel-card h2 { margin: 0; font-size: 1.05rem; }
.teks-kecil { margin: 0; color: #6b5e53; font-size: 0.84rem; }
.teks-kecil a { color: #a95530; font-weight: 600; }
.daftar-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.tab-row { display: flex; gap: 6px; flex-wrap: wrap; }
.tab { padding: 7px 14px; border: 1px solid #dfd3c0; border-radius: 999px; background: #fff; font: inherit; font-size: 0.8rem; cursor: pointer; }
.tab.aktif { background: #a95530; border-color: #a95530; color: #fffdf9; font-weight: 600; }
.list { display: grid; }
.item { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 16px 0; border-top: 1px solid #eee6d9; font-size: 0.9rem; }
.item p, .item small { display: block; margin: 4px 0 0; color: #6b5e53; font-size: 0.8rem; }
.info { display: flex; gap: 12px; align-items: center; min-width: 0; }
.mini-foto { width: 44px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 6px; flex: none; }
.aksi { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
.badge { padding: 4px 10px; border-radius: 999px; background: #e9f0eb; color: #355a43; font-size: 0.72rem; font-weight: 600; }
.status-menunggu { background: #f6ecd2; color: #7a5a12; }
.status-ditolak, .status-dibatalkan { background: #f6dcd5; color: #8a2f18; }
.bayar-lunas { background: #e3f3e8; color: #1e6b3a; }
.bayar-menunggu { background: #fff1dc; color: #9a5b13; }
.bayar-gagal, .bayar-kadaluarsa { background: #fce8e6; color: #a1322b; }
.btn-sekunder { padding: 8px 14px; border: 1px solid #a95530; border-radius: 8px; background: transparent; color: #a95530; font: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
.btn-sekunder:hover { background: #f6eee4; }
.btn-bahaya { border-color: #c98b7a; color: #8a2f18; }
.form-ulasan {
  display: grid;
  gap: 10px;
  width: 100%;
  padding: 16px;
  background: #faf5ed;
  border: 1px solid #e6dccb;
  border-radius: 10px;
}
.form-ulasan > strong { font-size: 0.92rem; }
.pilihan-rating { display: flex; gap: 5px; }
.bintang {
  padding: 2px 5px;
  border: 0;
  background: transparent;
  color: #c9bca9;
  font-size: 1.8rem;
  cursor: pointer;
}
.bintang.dipilih { color: #e3a52f; }
.form-ulasan textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 10px;
  border: 1px solid #dfd3c0;
  border-radius: 8px;
  background: #fffdf9;
  color: #241e1a;
  font: inherit;
  font-size: 0.85rem;
  resize: vertical;
}
.form-ulasan textarea:focus {
  outline: 2px solid #a95530;
  outline-offset: 1px;
}
.btn-sekunder:disabled { opacity: 0.6; cursor: not-allowed; }
</style>

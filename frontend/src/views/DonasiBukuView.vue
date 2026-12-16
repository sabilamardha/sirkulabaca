<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { ambilBuku } from '../api/buku.js';
import { ambilStatistikDonasi, donasiSaya, mintaDonasi, ubahDonasi } from '../api/donasi.js';
import { ambilBookPoint } from '../api/bookPoint.js';
import { ambilUlasanBelum, kirimUlasanDonasi } from '../api/ulasan.js';
import { sudahLogin, penggunaSaatIni } from '../stores/auth.js';

const cari = ref('');
const daftarBuku = ref([]);
const sedangMuat = ref(true);
const statistik = ref({ buku_tersalurkan: 0, donatur: 0, tersedia: 0, terbaru: [] });
const masuk = ref([]);
const keluar = ref([]);
const tabAktif = ref('masuk');
const pesanError = ref('');
const pesanSukses = ref('');
const ulasanBelum = ref([]);
const ulasanTerbuka = ref(null);
const ratingDraft = ref(5);
const komentarDraft = ref('');
const sedangKirimUlasan = ref(false);

// Jendela "Minta Buku"
const bukuDiminta = ref(null);
const alasan = ref('');
const bookPointId = ref('');
const daftarBookPoint = ref([]);
const sedangKirim = ref(false);

const labelStatus = {
  menunggu: 'Menunggu persetujuan',
  disetujui: 'Disetujui, silakan serah terima',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  selesai: 'Tersalurkan',
};

const daftarPermintaan = computed(() => (tabAktif.value === 'masuk' ? masuk.value : keluar.value));

let nomorMuat = 0;
const muatBuku = async () => {
  const saya = ++nomorMuat;
  sedangMuat.value = true;
  try {
    const hasil = await ambilBuku({ tipe: 'donasi', q: cari.value, limit: 50 });
    if (saya === nomorMuat) daftarBuku.value = hasil.data;
  } catch (err) {
    if (saya === nomorMuat) pesanError.value = err.message;
  } finally {
    if (saya === nomorMuat) sedangMuat.value = false;
  }
};

const muatStatistik = async () => {
  try {
    statistik.value = await ambilStatistikDonasi();
  } catch {
    // statistik hanya pelengkap, abaikan bila gagal
  }
};

const muatPermintaan = async () => {
  if (!sudahLogin.value) return;
  try {
    const [data, ulasan] = await Promise.all([
      donasiSaya(),
      ambilUlasanBelum(),
    ]);
    masuk.value = data.masuk;
    keluar.value = data.keluar;
    ulasanBelum.value = ulasan.data.filter((item) => item.jenis === 'donasi');
  } catch (err) {
    pesanError.value = err.message;
  }
};

const bisaDiulas = (donasi) =>
  donasi.status === 'selesai' &&
  ulasanBelum.value.some((item) => item.aktivitas_id === donasi.id);

const bukaFormUlasan = (donasi) => {
  ulasanTerbuka.value = donasi.id;
  ratingDraft.value = 5;
  komentarDraft.value = '';
  pesanError.value = '';
  pesanSukses.value = '';
};

const kirimUlasan = async (donasi) => {
  pesanError.value = '';
  pesanSukses.value = '';
  sedangKirimUlasan.value = true;

  try {
    await kirimUlasanDonasi(donasi.id, {
      rating: ratingDraft.value,
      komentar: komentarDraft.value,
    });

    ulasanTerbuka.value = null;
    pesanSukses.value = 'Ulasan donasi berhasil dikirim.';
    await muatPermintaan();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangKirimUlasan.value = false;
  }
};

const muatSemua = () => Promise.all([muatBuku(), muatStatistik(), muatPermintaan()]);

let timer;
watch(cari, () => {
  clearTimeout(timer);
  timer = setTimeout(muatBuku, 300);
});
onUnmounted(() => clearTimeout(timer));
onMounted(async () => {
  muatSemua();
  try {
    // hanya Book Point yang melayani donasi
    daftarBookPoint.value = (await ambilBookPoint()).filter((b) => b.layanan.some((l) => l.includes('Donasi')));
  } catch {
    // Book Point opsional, form tetap bisa dipakai tanpanya
  }
});

const bukaMinta = (buku) => {
  pesanError.value = '';
  pesanSukses.value = '';
  alasan.value = '';
  bookPointId.value = '';
  bukuDiminta.value = buku;
};

const kirimPermintaan = async () => {
  sedangKirim.value = true;
  pesanError.value = '';
  try {
    await mintaDonasi({ buku_id: bukuDiminta.value.id, alasan: alasan.value, book_point_id: bookPointId.value });
    pesanSukses.value = `Permintaan untuk "${bukuDiminta.value.judul}" sudah dikirim ke ${bukuDiminta.value.penjual}.`;
    bukuDiminta.value = null;
    tabAktif.value = 'keluar';
    await muatSemua();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangKirim.value = false;
  }
};

const KONFIRMASI = {
  tolak: 'Tolak permintaan ini?',
  batal: 'Batalkan permintaan ini?',
  selesai: 'Tandai donasi ini sudah tersalurkan (buku sudah diserahkan)?',
};

const aksi = async (item, nama) => {
  if (KONFIRMASI[nama] && !window.confirm(KONFIRMASI[nama])) return;
  pesanError.value = '';
  pesanSukses.value = '';
  try {
    await ubahDonasi(item.id, nama);
    await muatSemua();
  } catch (err) {
    pesanError.value = err.message;
    await muatPermintaan();
  }
};
</script>

<template>
  <div class="container">
    <div class="page-header">
      <div class="header-kiri">
        <span class="eyebrow">GERAKAN BERBAGI BACAAN</span>
        <h1>Donasi Buku &amp; Penyaluran</h1>
        <p>
          Donasikan buku layak baca agar terus memberi manfaat, atau ajukan permintaan buku untuk
          kebutuhan belajar dan komunitasmu.
        </p>
      </div>

      <div class="header-stats">
        <div class="stat-pill">
          <strong>{{ statistik.tersedia }}</strong>
          <span>Buku Tersedia</span>
        </div>
        <div class="stat-pill">
          <strong>{{ statistik.buku_tersalurkan }}</strong>
          <span>Buku Tersalurkan</span>
        </div>
        <div class="stat-pill aksen">
          <strong>{{ statistik.donatur }}</strong>
          <span>Donatur</span>
        </div>
      </div>
    </div>

    <p v-if="pesanSukses" class="alert-box" role="status">{{ pesanSukses }}</p>
    <p v-if="pesanError" class="alert-box alert-error" role="alert">{{ pesanError }}</p>

    <div class="donasi-grid">
      <aside class="kolom-kiri">
        <section class="panel-card">
          <h2>Donasikan Bukumu</h2>
          <p class="teks-kecil">
            Unggah buku dengan jenis layanan <strong>Donasi</strong>. Setelah disetujui admin, bukumu
            bisa diminta pengguna lain. Setiap buku yang tersalurkan memberimu
            <strong>+30 poin</strong> kontribusi.
          </p>
          <RouterLink :to="{ path: '/jual-buku', query: { tipe: 'donasi' } }" class="btn-utama tautan-btn">
            Unggah Buku untuk Donasi
          </RouterLink>
        </section>

        <section class="panel-card">
          <h2>Informasi Penyaluran</h2>
          <p v-if="!statistik.terbaru.length" class="teks-kecil">Belum ada buku yang tersalurkan.</p>
          <ul v-else class="list-penyaluran">
            <li v-for="(t, i) in statistik.terbaru" :key="i">
              <strong>{{ t.judul }}</strong>
              <span>Tersalurkan dari {{ t.lokasi }}</span>
            </li>
          </ul>
        </section>
      </aside>

      <section class="panel-card">
        <div class="daftar-head">
          <h2>Buku Donasi Tersedia</h2>
          <input v-model="cari" type="search" placeholder="Cari judul, penulis, atau pemberi..." aria-label="Cari buku donasi" />
        </div>

        <div class="list-donasi">
          <p v-if="sedangMuat" class="teks-kecil">Memuat buku...</p>
          <p v-else-if="!daftarBuku.length" class="teks-kecil">Belum ada buku donasi yang tersedia.</p>
          <article v-for="item in daftarBuku" :key="item.id" class="donasi-item">
            <div class="item-info">
              <img :src="item.foto" :alt="item.judul" class="mini-foto" />
              <div>
                <strong>{{ item.judul }}</strong>
                <p>{{ item.penulis }} &#183; Kondisi: {{ item.kondisi }}</p>
                <small>Pemberi: {{ item.penjual }} &#183; {{ item.lokasi }}</small>
              </div>
            </div>
            <div class="item-aksi">
              <span v-if="sudahLogin && item.pemilik_id === penggunaSaatIni.id" class="status-badge">Bukumu</span>
              <RouterLink v-else-if="!sudahLogin" :to="{ name: 'login', query: { next: '/donasi' } }" class="btn-sekunder tautan-btn">
                Login untuk meminta
              </RouterLink>
              <button v-else type="button" class="btn-sekunder" @click="bukaMinta(item)">Minta Buku</button>
            </div>
          </article>
        </div>
      </section>
    </div>

    <section v-if="sudahLogin" class="panel-card bagian-permintaan">
      <div class="daftar-head">
        <h2>Permintaan Donasi</h2>
        <div class="tab-row" role="tablist">
          <button type="button" role="tab" class="tab" :class="{ aktif: tabAktif === 'masuk' }" :aria-selected="tabAktif === 'masuk'" @click="tabAktif = 'masuk'">
            Untuk bukuku ({{ masuk.length }})
          </button>
          <button type="button" role="tab" class="tab" :class="{ aktif: tabAktif === 'keluar' }" :aria-selected="tabAktif === 'keluar'" @click="tabAktif = 'keluar'">
            Saya ajukan ({{ keluar.length }})
          </button>
        </div>
      </div>

      <p v-if="!daftarPermintaan.length" class="teks-kecil">
        {{ tabAktif === 'masuk' ? 'Belum ada yang meminta bukumu.' : 'Kamu belum meminta buku donasi.' }}
      </p>

      <div class="list-donasi">
        <article v-for="d in daftarPermintaan" :key="d.id" class="donasi-item">
          <div>
            <strong>
              <template v-if="d.peran === 'pemilik'">{{ d.peminta_nama }} meminta "{{ d.buku_judul }}"</template>
              <template v-else>Kamu meminta "{{ d.buku_judul }}"</template>
            </strong>
            <p v-if="d.peran === 'peminta'">Pemberi: {{ d.pemilik_nama }}</p>
            <small>Alasan: {{ d.alasan }}</small>
            <small v-if="d.book_point_nama">Serah terima di: {{ d.book_point_nama }} ({{ d.book_point_kota }})</small>
          </div>
          <div class="item-aksi">
            <span class="status-badge" :class="`status-${d.status}`">{{ labelStatus[d.status] }}</span>
            <template v-if="d.status === 'menunggu' && d.peran === 'pemilik'">
              <button type="button" class="btn-sekunder" @click="aksi(d, 'setujui')">Setujui</button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="aksi(d, 'tolak')">Tolak</button>
            </template>
            <button v-if="d.status === 'menunggu' && d.peran === 'peminta'" type="button" class="btn-sekunder btn-bahaya" @click="aksi(d, 'batal')">
              Batalkan
            </button>
            <template v-if="d.status === 'disetujui'">
              <button type="button" class="btn-sekunder" @click="aksi(d, 'selesai')">Tandai Tersalurkan</button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="aksi(d, 'batal')">Batalkan</button>
            </template>
          </div>

          <form
            v-if="bisaDiulas(d) && ulasanTerbuka === d.id"
            class="form-ulasan"
            @submit.prevent="kirimUlasan(d)"
          >
            <strong>Beri ulasan untuk donasi ini</strong>
            <p class="teks-kecil">Bagaimana pengalamanmu dengan pengguna ini?</p>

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

            <div class="item-aksi">
              <button type="submit" class="btn-sekunder" :disabled="sedangKirimUlasan">
                {{ sedangKirimUlasan ? 'Mengirim...' : 'Kirim Ulasan' }}
              </button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="ulasanTerbuka = null">
                Batal
              </button>
            </div>
          </form>

          <button
            v-else-if="bisaDiulas(d)"
            type="button"
            class="btn-sekunder"
            @click="bukaFormUlasan(d)"
          >
            Beri Ulasan
          </button>
        </article>
      </div>
    </section>

    <div v-if="bukuDiminta" class="modal-backdrop" @click.self="bukuDiminta = null">
      <form class="modal-card" @submit.prevent="kirimPermintaan">
        <button type="button" class="modal-close" aria-label="Tutup" @click="bukuDiminta = null">&#215;</button>
        <h2>Minta Buku Donasi</h2>
        <p class="teks-kecil">
          Kamu meminta <strong>{{ bukuDiminta.judul }}</strong> dari {{ bukuDiminta.penjual }}.
        </p>
        <label>
          Alasan / kebutuhan
          <textarea v-model="alasan" rows="4" required minlength="5" maxlength="500" placeholder="Contoh: Untuk koleksi taman bacaan di kampung kami."></textarea>
        </label>
        <label v-if="daftarBookPoint.length">
          Lokasi serah terima (opsional)
          <select v-model="bookPointId">
            <option value="">Belum ditentukan</option>
            <option v-for="bp in daftarBookPoint" :key="bp.id" :value="bp.id">{{ bp.nama }} ({{ bp.kota }})</option>
          </select>
        </label>
        <button type="submit" class="btn-utama" :disabled="sedangKirim">
          {{ sedangKirim ? 'Mengirim...' : 'Kirim Permintaan' }}
        </button>
      </form>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 1180px; margin: 0 auto; padding: 36px 20px 68px; color: var(--teks-utama, #241e1a); }
.page-header { display: flex; align-items: flex-end; justify-content: space-between; gap: 20px; flex-wrap: wrap; margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid var(--garis, #e6dccb); }
.eyebrow { display: block; font-size: 0.68rem; font-weight: 600; letter-spacing: 0.16em; color: #a95530; margin-bottom: 6px; }
.page-header h1 { margin: 0 0 6px; font-family: var(--font-serif, 'Newsreader', Georgia, serif); font-size: clamp(1.6rem, 2.5vw, 2.05rem); font-weight: 500; letter-spacing: -0.01em; line-height: 1.18; }
.page-header p { margin: 0; color: var(--teks-sekunder, #6b5e53); font-size: 0.88rem; line-height: 1.55; max-width: 540px; }
.header-stats { display: flex; gap: 10px; flex-wrap: wrap; }
.stat-pill { background: var(--bg-kartu, #fffdf9); border: 1px solid var(--garis, #e6dccb); border-radius: 10px; padding: 10px 14px; display: flex; flex-direction: column; gap: 2px; }
.stat-pill.aksen { background: #f8ede6; border-color: #e6cbb9; }
.stat-pill strong { font-family: var(--font-serif, 'Newsreader', Georgia, serif); font-size: 1.05rem; font-weight: 600; color: #a95530; }
.stat-pill span { font-size: 0.72rem; color: var(--teks-sekunder, #6b5e53); }

.alert-box { margin: 0 0 20px; padding: 12px 16px; background: #e9f0eb; border: 1px solid #c5d6ca; border-radius: 10px; color: #263d2d; font-size: 0.86rem; }
.alert-error { background: #fbe9e4; border-color: #e3b5a8; color: #8a2f18; }

.donasi-grid { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 24px; align-items: start; }
.kolom-kiri { display: grid; gap: 24px; }
.panel-card { display: grid; gap: 16px; padding: 22px; background: #fffdf9; border: 1px solid #e6dccb; border-radius: 12px; }
.panel-card h2 { margin: 0; font-size: 1.05rem; }
.bagian-permintaan { margin-top: 24px; }
.teks-kecil { margin: 0; color: #6b5e53; font-size: 0.84rem; line-height: 1.5; }
.list-penyaluran { list-style: none; margin: 0; padding: 0; display: grid; gap: 12px; }
.list-penyaluran li { display: grid; gap: 2px; font-size: 0.86rem; }
.list-penyaluran span { color: #6b5e53; font-size: 0.78rem; }

label { display: grid; gap: 6px; font-size: 0.8rem; font-weight: 600; }
input, select, textarea { box-sizing: border-box; width: 100%; min-width: 0; padding: 10px 12px; border: 1px solid #dfd3c0; border-radius: 8px; background: #fff; color: #241e1a; font: inherit; font-size: 0.86rem; font-weight: 400; }
input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid #a95530; outline-offset: 1px; }
.daftar-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.daftar-head input { max-width: 260px; }

.list-donasi { display: grid; }
.donasi-item { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 16px 0; border-top: 1px solid #eee6d9; font-size: 0.9rem; }
.donasi-item:last-child { padding-bottom: 0; }
.donasi-item p, .donasi-item small { display: block; margin: 4px 0 0; color: #6b5e53; font-size: 0.8rem; }
.item-info { display: flex; gap: 12px; align-items: center; min-width: 0; }
.mini-foto { width: 44px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 6px; flex: none; }
.item-aksi { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }

.status-badge { padding: 4px 10px; border-radius: 999px; background: #e9f0eb; color: #355a43; font-size: 0.72rem; font-weight: 600; }
.status-menunggu { background: #f6ecd2; color: #7a5a12; }
.status-ditolak, .status-dibatalkan { background: #f6dcd5; color: #8a2f18; }

.btn-utama, .btn-sekunder { border: 1px solid #a95530; border-radius: 8px; font: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
.btn-utama { padding: 11px 16px; background: #a95530; color: #fffdf9; }
.btn-utama:hover { background: #8c4424; }
.btn-utama:disabled { opacity: 0.6; cursor: wait; }
.btn-sekunder { padding: 8px 14px; background: transparent; color: #a95530; }
.btn-sekunder:hover { background: #f6eee4; }
.btn-bahaya { border-color: #c98b7a; color: #8a2f18; }
.tautan-btn { display: inline-block; text-align: center; text-decoration: none; }

.tab-row { display: flex; gap: 6px; flex-wrap: wrap; }
.tab { padding: 7px 14px; border: 1px solid #dfd3c0; border-radius: 999px; background: #fff; font: inherit; font-size: 0.8rem; cursor: pointer; }
.tab.aktif { background: #a95530; border-color: #a95530; color: #fffdf9; font-weight: 600; }

.modal-backdrop { position: fixed; inset: 0; background: rgba(36, 30, 26, 0.5); display: grid; place-items: center; padding: 16px; z-index: 40; }
.modal-card { position: relative; display: grid; gap: 14px; background: #fffdf9; border-radius: 16px; max-width: 460px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 24px; }
.modal-card h2 { margin: 0; font-size: 1.15rem; padding-right: 32px; }
.modal-close { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border: 0; border-radius: 50%; background: #f3ece1; cursor: pointer; }

@media (max-width: 860px) {
  .donasi-grid { grid-template-columns: minmax(0, 1fr); }
  .daftar-head input { max-width: none; }
}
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
.form-ulasan button:disabled { opacity: 0.6; cursor: not-allowed; }
</style>

<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { ambilBuku, bukuSaya } from '../api/buku.js';
import { ajukanTukar, pertukaranSaya, ubahPertukaran } from '../api/pertukaran.js';
import { ambilUlasanBelum, kirimUlasanPertukaran } from '../api/ulasan.js';
import { ambilBookPoint } from '../api/bookPoint.js';
import { sudahLogin, penggunaSaatIni } from '../stores/auth.js';

const cari = ref('');
const daftarBuku = ref([]);
const sedangMuat = ref(true);
const pesanError = ref('');
const pesanSukses = ref('');
const ulasanBelum = ref([]);
const ulasanTerbuka = ref(null);
const ratingDraft = ref(5);
const komentarDraft = ref('');
const sedangKirimUlasan = ref(false);

// Buku milikku yang boleh ditawarkan (jenis tukar, tersedia, sudah disetujui admin)
const bukuTawaran = ref([]);
const masuk = ref([]);
const keluar = ref([]);
const tabAktif = ref('masuk');

// Jendela "Ajukan Tukar"
const bukuDiminta = ref(null);
const pilihanSaya = ref('');
const pesan = ref('');
const bookPointId = ref('');
const daftarBookPoint = ref([]);
const sedangKirim = ref(false);

const labelStatus = {
  menunggu: 'Menunggu persetujuan',
  disetujui: 'Disetujui, silakan serah terima',
  ditolak: 'Ditolak',
  dibatalkan: 'Dibatalkan',
  selesai: 'Selesai',
};

const daftarPengajuan = computed(() => (tabAktif.value === 'masuk' ? masuk.value : keluar.value));

let nomorMuat = 0;
const muatBuku = async () => {
  const saya = ++nomorMuat;
  sedangMuat.value = true;
  try {
    const hasil = await ambilBuku({ tipe: 'tukar', q: cari.value, limit: 50 });
    if (saya === nomorMuat) daftarBuku.value = hasil.data;
  } catch (err) {
    if (saya === nomorMuat) pesanError.value = err.message;
  } finally {
    if (saya === nomorMuat) sedangMuat.value = false;
  }
};

const muatDataSaya = async () => {
  if (!sudahLogin.value) return;
  try {
    const [buku, tukar, ulasan] = await Promise.all([
      bukuSaya(),
      pertukaranSaya(),
      ambilUlasanBelum(),
    ]);
    bukuTawaran.value = buku.filter(
      (b) => b.tipe === 'tukar' && b.status === 'tersedia' && b.status_verifikasi === 'disetujui'
    );
    masuk.value = tukar.masuk;
    keluar.value = tukar.keluar;
    ulasanBelum.value = ulasan.data.filter((item) => item.jenis === 'pertukaran');
  } catch (err) {
    pesanError.value = err.message;
  }
};

const bisaDiulas = (pertukaran) =>
  pertukaran.status === 'selesai' &&
  ulasanBelum.value.some(
    (item) => item.aktivitas_id === pertukaran.id
  );

const bukaFormUlasan = (pertukaran) => {
  ulasanTerbuka.value = pertukaran.id;
  ratingDraft.value = 5;
  komentarDraft.value = '';
  pesanError.value = '';
  pesanSukses.value = '';
};

const kirimUlasan = async (pertukaran) => {
  pesanError.value = '';
  pesanSukses.value = '';
  sedangKirimUlasan.value = true;

  try {
    await kirimUlasanPertukaran(pertukaran.id, {
      rating: ratingDraft.value,
      komentar: komentarDraft.value,
    });

    ulasanTerbuka.value = null;
    pesanSukses.value = 'Ulasan pertukaran berhasil dikirim.';
    await muatDataSaya();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangKirimUlasan.value = false;
  }
};

let timer;
watch(cari, () => {
  clearTimeout(timer);
  timer = setTimeout(muatBuku, 300);
});
onUnmounted(() => clearTimeout(timer));

onMounted(async () => {
  muatBuku();
  muatDataSaya();
  try {
    // hanya Book Point yang melayani titik tukar buku
    daftarBookPoint.value = (await ambilBookPoint()).filter((b) => b.layanan.includes('Titik Tukar Buku'));
  } catch {
    // Book Point opsional, form tetap bisa dipakai tanpanya
  }
});

const bukaAjukan = (buku) => {
  pesanError.value = '';
  pesanSukses.value = '';
  pilihanSaya.value = bukuTawaran.value[0]?.id ?? '';
  pesan.value = '';
  bookPointId.value = '';
  bukuDiminta.value = buku;
};

const kirimAjuan = async () => {
  sedangKirim.value = true;
  pesanError.value = '';
  try {
    await ajukanTukar({
      buku_diminta_id: bukuDiminta.value.id,
      buku_ditawarkan_id: pilihanSaya.value,
      pesan: pesan.value,
      book_point_id: bookPointId.value,
    });
    pesanSukses.value = `Pengajuan tukar untuk "${bukuDiminta.value.judul}" sudah dikirim ke ${bukuDiminta.value.penjual}.`;
    bukuDiminta.value = null;
    tabAktif.value = 'keluar';
    await Promise.all([muatDataSaya(), muatBuku()]);
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangKirim.value = false;
  }
};

const KONFIRMASI = {
  tolak: 'Tolak pengajuan ini?',
  batal: 'Batalkan pengajuan ini?',
  selesai: 'Tandai pertukaran ini sudah selesai (buku sudah diserahterimakan)?',
};

const aksi = async (item, nama) => {
  if (KONFIRMASI[nama] && !window.confirm(KONFIRMASI[nama])) return;
  pesanError.value = '';
  pesanSukses.value = '';
  try {
    await ubahPertukaran(item.id, nama);
    await Promise.all([muatDataSaya(), muatBuku()]);
  } catch (err) {
    pesanError.value = err.message;
    await muatDataSaya(); // data bisa saja sudah berubah di sisi lain
  }
};
</script>

<template>
  <div class="container">
    <div class="page-header">
      <h1>Tukar Buku (Book Exchange)</h1>
      <p>Unggah buku yang ingin kamu tukarkan, cari buku incaran, dan ajukan pertukaran.</p>
    </div>

    <p v-if="pesanSukses" class="alert-box" role="status">{{ pesanSukses }}</p>
    <p v-if="pesanError" class="alert-box alert-error" role="alert">{{ pesanError }}</p>

    <div class="tukar-grid">
      <section class="panel-card">
        <h2>Tawarkan Bukumu</h2>
        <p class="teks-kecil">
          Unggah buku dengan jenis layanan <strong>Tukar</strong>. Setelah disetujui admin, bukumu
          muncul di daftar dan bisa dipakai untuk menawar buku lain.
        </p>
        <RouterLink :to="{ path: '/jual-buku', query: { tipe: 'tukar' } }" class="btn-utama tautan-btn">
          Unggah Buku untuk Ditukar
        </RouterLink>
        <p v-if="sudahLogin" class="teks-kecil">
          Buku tukar yang siap kamu tawarkan: <strong>{{ bukuTawaran.length }}</strong>
        </p>
      </section>

      <section class="panel-card">
        <div class="daftar-head">
          <h2>Cari Buku yang Diinginkan</h2>
          <input v-model="cari" type="search" placeholder="Cari judul, penulis, atau pemilik..." aria-label="Cari buku tukar" />
        </div>

        <div class="list-tukar">
          <p v-if="sedangMuat" class="teks-kecil">Memuat buku...</p>
          <p v-else-if="!daftarBuku.length" class="teks-kecil">Belum ada buku tukar yang cocok.</p>
          <article v-for="item in daftarBuku" :key="item.id" class="tukar-item">
            <div class="tukar-info">
              <img :src="item.foto" :alt="item.judul" class="mini-foto" />
              <div>
                <strong>{{ item.judul }}</strong>
                <p>{{ item.penulis }} &#183; Kondisi: {{ item.kondisi }}</p>
                <small>Pemilik: {{ item.penjual }} &#183; {{ item.lokasi }}</small>
              </div>
            </div>
            <div class="tukar-aksi">
              <span v-if="sudahLogin && item.pemilik_id === penggunaSaatIni.id" class="status-badge">Bukumu</span>
              <RouterLink v-else-if="!sudahLogin" :to="{ name: 'login', query: { next: '/tukar-buku' } }" class="btn-sekunder tautan-btn">
                Login untuk menukar
              </RouterLink>
              <button v-else type="button" class="btn-sekunder" @click="bukaAjukan(item)">Ajukan Tukar</button>
            </div>
          </article>
        </div>
      </section>
    </div>

    <section v-if="sudahLogin" class="panel-card bagian-pengajuan">
      <div class="daftar-head">
        <h2>Pengajuan Tukar</h2>
        <div class="tab-row" role="tablist">
          <button type="button" role="tab" class="tab" :class="{ aktif: tabAktif === 'masuk' }" :aria-selected="tabAktif === 'masuk'" @click="tabAktif = 'masuk'">
            Masuk ({{ masuk.length }})
          </button>
          <button type="button" role="tab" class="tab" :class="{ aktif: tabAktif === 'keluar' }" :aria-selected="tabAktif === 'keluar'" @click="tabAktif = 'keluar'">
            Saya ajukan ({{ keluar.length }})
          </button>
        </div>
      </div>

      <p v-if="!daftarPengajuan.length" class="teks-kecil">
        {{ tabAktif === 'masuk' ? 'Belum ada yang mengajukan tukar untuk bukumu.' : 'Kamu belum mengajukan pertukaran.' }}
      </p>

      <div class="list-tukar">
        <article v-for="p in daftarPengajuan" :key="p.id" class="tukar-item">
          <div>
            <strong>
              <template v-if="p.peran === 'pemilik'">{{ p.peminta_nama }} menawarkan "{{ p.ditawarkan_judul }}"</template>
              <template v-else>Kamu menawarkan "{{ p.ditawarkan_judul }}"</template>
            </strong>
            <p>
              <template v-if="p.peran === 'pemilik'">untuk bukumu "{{ p.diminta_judul }}"</template>
              <template v-else>untuk "{{ p.diminta_judul }}" milik {{ p.pemilik_nama }}</template>
            </p>
            <small v-if="p.pesan">Pesan: {{ p.pesan }}</small>
            <small v-if="p.book_point_nama">Serah terima di: {{ p.book_point_nama }} ({{ p.book_point_kota }})</small>
          </div>
          <div class="tukar-aksi">
            <span class="status-badge" :class="`status-${p.status}`">{{ labelStatus[p.status] }}</span>
            <template v-if="p.status === 'menunggu' && p.peran === 'pemilik'">
              <button type="button" class="btn-sekunder" @click="aksi(p, 'setujui')">Setujui</button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="aksi(p, 'tolak')">Tolak</button>
            </template>
            <button v-if="p.status === 'menunggu' && p.peran === 'peminta'" type="button" class="btn-sekunder btn-bahaya" @click="aksi(p, 'batal')">
              Batalkan
            </button>
            <template v-if="p.status === 'disetujui'">
              <button type="button" class="btn-sekunder" @click="aksi(p, 'selesai')">Tandai Selesai</button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="aksi(p, 'batal')">Batalkan</button>
            </template>
          </div>

          <form
            v-if="bisaDiulas(p) && ulasanTerbuka === p.id"
            class="form-ulasan"
            @submit.prevent="kirimUlasan(p)"
          >
            <strong>Beri ulasan untuk pertukaran ini</strong>
            <p class="teks-kecil">Bagaimana pengalamanmu bertukar buku dengan pengguna ini?</p>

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

            <div class="tukar-aksi">
              <button type="submit" class="btn-sekunder" :disabled="sedangKirimUlasan">
                {{ sedangKirimUlasan ? 'Mengirim...' : 'Kirim Ulasan' }}
              </button>
              <button type="button" class="btn-sekunder btn-bahaya" @click="ulasanTerbuka = null">
                Batal
              </button>
            </div>
          </form>

          <button
            v-else-if="bisaDiulas(p)"
            type="button"
            class="btn-sekunder"
            @click="bukaFormUlasan(p)"
          >
            Beri Ulasan
          </button>
        </article>
      </div>
    </section>

    <div v-if="bukuDiminta" class="modal-backdrop" @click.self="bukuDiminta = null">
      <form class="modal-card" @submit.prevent="kirimAjuan">
        <button type="button" class="modal-close" aria-label="Tutup" @click="bukuDiminta = null">&#215;</button>
        <h2>Ajukan Tukar</h2>
        <p class="teks-kecil">
          Kamu meminta <strong>{{ bukuDiminta.judul }}</strong> milik {{ bukuDiminta.penjual }}.
        </p>

        <template v-if="bukuTawaran.length">
          <label>
            Buku yang kamu tawarkan
            <select v-model="pilihanSaya" required>
              <option v-for="b in bukuTawaran" :key="b.id" :value="b.id">{{ b.judul }}</option>
            </select>
          </label>
          <label v-if="daftarBookPoint.length">
            Lokasi serah terima (opsional)
            <select v-model="bookPointId">
              <option value="">Belum ditentukan, atur lewat pesan</option>
              <option v-for="bp in daftarBookPoint" :key="bp.id" :value="bp.id">{{ bp.nama }} ({{ bp.kota }})</option>
            </select>
          </label>
          <label>
            Pesan (opsional)
            <textarea v-model="pesan" rows="3" maxlength="500" placeholder="Contoh: Boleh COD di Padang?"></textarea>
          </label>
          <button type="submit" class="btn-utama" :disabled="sedangKirim">
            {{ sedangKirim ? 'Mengirim...' : 'Kirim Pengajuan' }}
          </button>
        </template>
        <template v-else>
          <p class="alert-box">
            Kamu belum punya buku tukar yang sudah disetujui admin. Unggah dulu bukumu dengan jenis
            layanan Tukar, lalu tunggu verifikasi.
          </p>
          <RouterLink :to="{ path: '/jual-buku', query: { tipe: 'tukar' } }" class="btn-utama tautan-btn">
            Unggah Buku untuk Ditukar
          </RouterLink>
        </template>
      </form>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 1180px; margin: 0 auto; padding: 32px 20px 64px; color: #241e1a; }
.page-header { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #e6dccb; }
.page-header h1 { margin: 0 0 6px; font-size: 1.6rem; letter-spacing: -0.01em; }
.page-header p { margin: 0; color: #6b5e53; font-size: 0.88rem; }
.alert-box { margin: 0 0 20px; padding: 12px 16px; background: #e9f0eb; border: 1px solid #c5d6ca; border-radius: 10px; color: #263d2d; font-size: 0.86rem; }
.alert-error { background: #fbe9e4; border-color: #e3b5a8; color: #8a2f18; }
.tukar-grid { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 24px; align-items: start; }
.panel-card { display: grid; gap: 16px; padding: 22px; background: #fffdf9; border: 1px solid #e6dccb; border-radius: 12px; }
.panel-card h2 { margin: 0; font-size: 1.05rem; }
.bagian-pengajuan { margin-top: 24px; }
.teks-kecil { margin: 0; color: #6b5e53; font-size: 0.84rem; line-height: 1.5; }
label { display: grid; gap: 6px; font-size: 0.8rem; font-weight: 600; }
input, select, textarea { box-sizing: border-box; width: 100%; min-width: 0; padding: 10px 12px; border: 1px solid #dfd3c0; border-radius: 8px; background: #fff; color: #241e1a; font: inherit; font-size: 0.86rem; font-weight: 400; }
input:focus-visible, select:focus-visible, textarea:focus-visible { outline: 2px solid #a95530; outline-offset: 1px; }
.daftar-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
.daftar-head input { max-width: 260px; }
.list-tukar { display: grid; }
.tukar-item { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; padding: 16px 0; border-top: 1px solid #eee6d9; font-size: 0.9rem; }
.tukar-item:last-child { padding-bottom: 0; }
.tukar-item p, .tukar-item small { display: block; margin: 4px 0 0; color: #6b5e53; font-size: 0.8rem; }
.tukar-info { display: flex; gap: 12px; align-items: center; min-width: 0; }
.mini-foto { width: 44px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 6px; flex: none; }
.tukar-aksi { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; }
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
.tab-row { display: flex; gap: 6px; }
.tab { padding: 7px 14px; border: 1px solid #dfd3c0; border-radius: 999px; background: #fff; font: inherit; font-size: 0.8rem; cursor: pointer; }
.tab.aktif { background: #a95530; border-color: #a95530; color: #fffdf9; font-weight: 600; }
.modal-backdrop { position: fixed; inset: 0; background: rgba(36, 30, 26, 0.5); display: grid; place-items: center; padding: 16px; z-index: 40; }
.modal-card { position: relative; display: grid; gap: 14px; background: #fffdf9; border-radius: 16px; max-width: 460px; width: 100%; max-height: 90vh; overflow-y: auto; padding: 24px; }
.modal-card h2 { margin: 0; font-size: 1.15rem; padding-right: 32px; }
.modal-close { position: absolute; top: 12px; right: 12px; width: 32px; height: 32px; border: 0; border-radius: 50%; background: #f3ece1; cursor: pointer; }
@media (max-width: 860px) {
  .tukar-grid { grid-template-columns: minmax(0, 1fr); }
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

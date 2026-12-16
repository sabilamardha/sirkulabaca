<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import {
  ambilPengguna,
  ambilStatistikAdmin,
  bukuUntukVerifikasi,
  hapusBookPoint,
  tambahBookPoint,
  ubahBookPoint,
  ubahStatusPengguna,
  verifikasiBuku,
} from '../api/admin.js';
import { ambilBookPoint } from '../api/bookPoint.js';
import { labelHarga } from '../api/buku.js';

const tabAktif = ref('verifikasi');
const pesanError = ref('');
const pesanSukses = ref('');

const statistik = ref(null);
const bukuList = ref([]);
const filterVerifikasi = ref('menunggu');
const sedangMuatBuku = ref(true);
const penggunaList = ref([]);
const bookPointList = ref([]);

const LAYANAN = ['Titik Tukar Buku', 'Drop-off Donasi', 'Pengambilan Donasi', 'Pengambilan COD'];
const formKosong = () => ({ id: null, nama: '', kota: '', alamat: '', jam_buka: '', latitude: '', longitude: '', layanan: [] });
const formBP = ref(formKosong());

const menu = computed(() => [
  { id: 'verifikasi', label: 'Verifikasi Buku', jumlah: statistik.value?.buku_menunggu },
  { id: 'bookpoint', label: 'Book Point' },
  { id: 'pengguna', label: 'Pengguna' },
  { id: 'statistik', label: 'Statistik' },
]);

const rupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

const tanggal = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

const lapor = (fn) => async (...args) => {
  pesanError.value = '';
  pesanSukses.value = '';
  try {
    await fn(...args);
  } catch (err) {
    pesanError.value = err.message;
  }
};

const muatStatistik = async () => {
  statistik.value = await ambilStatistikAdmin();
};

const toggleStatusPengguna = lapor(async (u) => {
  const target = !u.aktif;
  await ubahStatusPengguna(u.id, target);
  u.aktif = target;
  pesanSukses.value = target
    ? `Akun ${u.nama} kembali aktif.`
    : `Akun ${u.nama} berhasil dinonaktifkan.`;
});

const muatBuku = async () => {
  sedangMuatBuku.value = true;
  try {
    bukuList.value = await bukuUntukVerifikasi(filterVerifikasi.value);
  } finally {
    sedangMuatBuku.value = false;
  }
};

const muatBookPoint = async () => {
  bookPointList.value = await ambilBookPoint();
};

onMounted(
  lapor(async () => {
    await Promise.all([muatStatistik(), muatBuku(), muatBookPoint(), ambilPengguna().then((d) => (penggunaList.value = d))]);
  })
);

watch(filterVerifikasi, lapor(muatBuku));

const putuskan = lapor(async (buku, status) => {
  await verifikasiBuku(buku.id, status);
  pesanSukses.value = `"${buku.judul}" ${status === 'disetujui' ? 'disetujui dan kini tampil di katalog' : 'ditolak'}.`;
  await Promise.all([muatBuku(), muatStatistik()]);
});

const edit = (bp) => {
  formBP.value = {
    id: bp.id,
    nama: bp.nama,
    kota: bp.kota,
    alamat: bp.alamat,
    jam_buka: bp.jam_buka ?? '',
    latitude: bp.latitude ?? '',
    longitude: bp.longitude ?? '',
    layanan: [...bp.layanan],
  };
  pesanError.value = '';
  pesanSukses.value = '';
};

const batalEdit = () => {
  formBP.value = formKosong();
};

const simpanBP = lapor(async () => {
  const { id, ...data } = formBP.value;
  if (id) await ubahBookPoint(id, data);
  else await tambahBookPoint(data);
  pesanSukses.value = id ? 'Book Point diperbarui.' : 'Book Point ditambahkan.';
  formBP.value = formKosong();
  await muatBookPoint();
});

const hapusBP = lapor(async (bp) => {
  if (!window.confirm(`Hapus "${bp.nama}"?`)) return;
  await hapusBookPoint(bp.id);
  pesanSukses.value = 'Book Point dihapus.';
  if (formBP.value.id === bp.id) formBP.value = formKosong();
  await muatBookPoint();
});

const kartuStatistik = computed(() => {
  const s = statistik.value;
  if (!s) return [];
  return [
    { label: 'Pengguna terdaftar', nilai: s.pengguna },
    { label: 'Buku di platform', nilai: s.buku_total },
    { label: 'Buku menunggu verifikasi', nilai: s.buku_menunggu },
    { label: 'Buku di katalog', nilai: s.buku_disetujui },
    { label: 'Jual beli selesai', nilai: s.transaksi_selesai },
    { label: 'Pertukaran selesai', nilai: s.pertukaran_selesai },
    { label: 'Donasi tersalurkan', nilai: s.donasi_selesai },
    { label: 'Buku digunakan kembali', nilai: s.buku_digunakan_kembali, aksen: true },
    { label: 'Pendapatan biaya layanan', nilai: rupiah(s.pendapatan_layanan) },
  ];
});
</script>

<template>
  <div class="container">
    <div class="page-header">
      <span class="eyebrow">PANEL ADMIN</span>
      <h1>Kelola SirkulaBaca</h1>
      <p>Verifikasi buku yang diunggah, kelola Book Point, pantau pengguna, dan lihat dampak platform.</p>
    </div>

    <div class="tab-row" role="tablist" aria-label="Menu admin">
      <button
        v-for="m in menu"
        :key="m.id"
        type="button"
        role="tab"
        class="tab"
        :class="{ aktif: tabAktif === m.id }"
        :aria-selected="tabAktif === m.id"
        @click="tabAktif = m.id"
      >
        {{ m.label }}
        <span v-if="m.jumlah" class="hitung">{{ m.jumlah }}</span>
      </button>
    </div>

    <p v-if="pesanSukses" class="notif notif-sukses" role="status">{{ pesanSukses }}</p>
    <p v-if="pesanError" class="notif notif-error" role="alert">{{ pesanError }}</p>

    <!-- VERIFIKASI BUKU -->
    <section v-if="tabAktif === 'verifikasi'" class="panel">
      <div class="panel-head">
        <h2>Verifikasi Buku</h2>
        <div class="chip-row">
          <button
            v-for="f in ['menunggu', 'disetujui', 'ditolak']"
            :key="f"
            type="button"
            class="chip"
            :class="{ aktif: filterVerifikasi === f }"
            @click="filterVerifikasi = f"
          >
            {{ f }}
          </button>
        </div>
      </div>

      <p v-if="sedangMuatBuku" class="redup">Memuat...</p>
      <p v-else-if="!bukuList.length" class="redup">Tidak ada buku dengan status "{{ filterVerifikasi }}".</p>

      <div class="daftar">
        <article v-for="b in bukuList" :key="b.id" class="kartu-buku">
          <img :src="b.foto" :alt="b.judul" class="foto" />
          <div class="detail">
            <strong>{{ b.judul }}</strong>
            <span class="redup">{{ b.penulis }} · {{ b.kategori }}</span>
            <span>
              {{ b.tipe.toUpperCase() }} · {{ labelHarga(b) }} · Kondisi: {{ b.kondisi }} · {{ b.lokasi }}
            </span>
            <span class="redup">Diunggah {{ b.penjual }} ({{ b.email_pemilik }}) pada {{ tanggal(b.dibuat_pada) }}</span>
            <span v-if="b.deskripsi" class="catatan">Catatan: {{ b.deskripsi }}</span>
          </div>
          <div class="aksi">
            <button v-if="b.status_verifikasi !== 'disetujui'" type="button" class="btn-utama" @click="putuskan(b, 'disetujui')">
              Setujui
            </button>
            <button v-if="b.status_verifikasi === 'menunggu'" type="button" class="btn-bahaya" @click="putuskan(b, 'ditolak')">
              Tolak
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- BOOK POINT -->
    <section v-else-if="tabAktif === 'bookpoint'" class="grid-bp">
      <form class="panel form-bp" @submit.prevent="simpanBP">
        <h2>{{ formBP.id ? 'Ubah Book Point' : 'Tambah Book Point' }}</h2>
        <label>
          Nama
          <input v-model="formBP.nama" type="text" required minlength="3" maxlength="150" />
        </label>
        <label>
          Kota
          <input v-model="formBP.kota" type="text" required minlength="2" maxlength="80" />
        </label>
        <label>
          Alamat
          <input v-model="formBP.alamat" type="text" required minlength="5" maxlength="300" />
        </label>
        <label>
          Jam buka
          <input v-model="formBP.jam_buka" type="text" maxlength="50" placeholder="09.00 – 21.00 WIB" />
        </label>
        <div class="koordinat-grid">
          <label>
            Latitude (opsional)
            <input v-model="formBP.latitude" type="number" step="any" min="-90" max="90" placeholder="-0.9167" />
          </label>
          <label>
            Longitude (opsional)
            <input v-model="formBP.longitude" type="number" step="any" min="-180" max="180" placeholder="100.3543" />
          </label>
        </div>
        <fieldset>
          <legend>Layanan</legend>
          <label v-for="l in LAYANAN" :key="l" class="cek">
            <input v-model="formBP.layanan" type="checkbox" :value="l" />
            {{ l }}
          </label>
        </fieldset>
        <div class="aksi-form">
          <button type="submit" class="btn-utama" :disabled="!formBP.layanan.length">Simpan</button>
          <button v-if="formBP.id" type="button" class="btn-sekunder" @click="batalEdit">Batal</button>
        </div>
      </form>

      <div class="panel">
        <h2>Daftar Book Point ({{ bookPointList.length }})</h2>
        <ul class="daftar-bp">
          <li v-for="bp in bookPointList" :key="bp.id">
            <div>
              <strong>{{ bp.nama }}</strong>
              <span class="redup">{{ bp.alamat }} · {{ bp.jamBuka || '-' }}</span>
              <span class="redup">{{ bp.layanan.join(', ') }}</span>
            </div>
            <div class="aksi">
              <button type="button" class="btn-sekunder" @click="edit(bp)">Ubah</button>
              <button type="button" class="btn-bahaya" @click="hapusBP(bp)">Hapus</button>
            </div>
          </li>
        </ul>
      </div>
    </section>

    <!-- PENGGUNA -->
    <section v-else-if="tabAktif === 'pengguna'" class="panel">
      <h2>Pengguna ({{ penggunaList.length }})</h2>
      <div class="tabel-bungkus">
        <table>
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Peran</th>
              <th>Status</th>
              <th>Kota</th>
              <th>Buku</th>
              <th>Poin</th>
              <th>Bergabung</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in penggunaList" :key="u.id">
              <td>{{ u.nama }}</td>
              <td>{{ u.email }}</td>
              <td>
                <span class="badge" :class="{ admin: u.peran === 'admin' }">{{ u.peran }}</span>
              </td>
              <td>
                <span class="badge" :class="{ nonaktif: !u.aktif }">
                  {{ u.aktif ? 'Aktif' : 'Nonaktif' }}
                </span>
              </td>
              <td>{{ u.kota || '-' }}</td>
              <td>{{ u.jumlah_buku }}</td>
              <td>{{ u.poin }}</td>
              <td>{{ tanggal(u.dibuat_pada) }}</td>
              <td>
                <button
                  v-if="u.peran !== 'admin'"
                  type="button"
                  class="btn-sekunder"
                  @click="toggleStatusPengguna(u)"
                >
                  {{ u.aktif ? 'Nonaktifkan' : 'Aktifkan' }}
                </button>
                <span v-else class="redup">-</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- STATISTIK -->
    <section v-else class="panel">
      <h2>Statistik Aktivitas &amp; Dampak</h2>
      <p v-if="!statistik" class="redup">Memuat...</p>
      <div class="kartu-statistik">
        <div v-for="k in kartuStatistik" :key="k.label" class="stat" :class="{ aksen: k.aksen }">
          <strong>{{ k.nilai }}</strong>
          <span>{{ k.label }}</span>
        </div>
      </div>
      <p class="redup catatan-kecil">
        "Buku digunakan kembali" = jual beli selesai + 2 buku per pertukaran selesai + donasi tersalurkan.
      </p>
    </section>
  </div>
</template>

<style scoped>
.container { max-width: 1180px; margin: 0 auto; padding: 32px 20px 64px; color: #241e1a; }
.page-header { margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #e6dccb; }
.eyebrow { display: block; font-size: 0.68rem; font-weight: 600; letter-spacing: 0.16em; color: #a95530; margin-bottom: 6px; }
.page-header h1 { margin: 0 0 6px; font-size: 1.6rem; letter-spacing: -0.01em; }
.page-header p { margin: 0; color: #6b5e53; font-size: 0.88rem; }

.tab-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px; }
.tab { display: inline-flex; align-items: center; gap: 8px; padding: 8px 16px; border: 1px solid #dfd3c0; border-radius: 999px; background: #fff; font: inherit; font-size: 0.84rem; cursor: pointer; }
.tab.aktif { background: #a95530; border-color: #a95530; color: #fffdf9; font-weight: 600; }
.hitung { min-width: 20px; padding: 1px 6px; border-radius: 999px; background: #c86d44; color: #fffdf9; font-size: 0.72rem; font-weight: 700; text-align: center; }
.tab.aktif .hitung { background: #fffdf9; color: #a95530; }

.notif { padding: 12px 16px; border-radius: 10px; font-size: 0.86rem; margin: 0 0 16px; border: 1px solid; }
.notif-error { background: #fbe9e4; border-color: #e3b5a8; color: #8a2f18; }
.notif-sukses { background: #e8f1e6; border-color: #b9d3b3; color: #2f5a2a; }

.panel { background: #fffdf9; border: 1px solid #e6dccb; border-radius: 12px; padding: 22px; }
.panel h2 { margin: 0 0 14px; font-size: 1.05rem; }
.panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 6px; }
.panel-head h2 { margin: 0; }
.redup { color: #6b5e53; font-size: 0.82rem; }
.chip-row { display: flex; gap: 6px; }
.chip { padding: 6px 14px; border: 1px solid #dfd3c0; border-radius: 999px; background: #fff; font: inherit; font-size: 0.8rem; text-transform: capitalize; cursor: pointer; }
.chip.aktif { background: #f6eee4; border-color: #a95530; color: #a95530; font-weight: 600; }

.daftar { display: grid; }
.kartu-buku { display: grid; grid-template-columns: 72px minmax(0, 1fr) auto; gap: 16px; align-items: center; padding: 16px 0; border-top: 1px solid #eee6d9; }
.foto { width: 72px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 8px; }
.detail { display: grid; gap: 3px; font-size: 0.86rem; min-width: 0; }
.catatan { font-size: 0.82rem; }
.aksi { display: flex; gap: 8px; flex-wrap: wrap; }

.btn-utama, .btn-sekunder, .btn-bahaya { padding: 8px 16px; border: 1px solid #a95530; border-radius: 8px; font: inherit; font-size: 0.82rem; font-weight: 600; cursor: pointer; }
.btn-utama { background: #a95530; color: #fffdf9; }
.btn-utama:hover { background: #8c4424; }
.btn-utama:disabled { opacity: 0.5; cursor: not-allowed; }
.btn-sekunder { background: transparent; color: #a95530; }
.btn-sekunder:hover { background: #f6eee4; }
.btn-bahaya { background: transparent; border-color: #c98b7a; color: #8a2f18; }
.btn-bahaya:hover { background: #fbe9e4; }

.grid-bp { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: 24px; align-items: start; }
.form-bp { display: grid; gap: 14px; }
.form-bp label { display: grid; gap: 6px; font-size: 0.8rem; font-weight: 600; }
.form-bp input[type='text'] { box-sizing: border-box; width: 100%; padding: 9px 11px; border: 1px solid #dfd3c0; border-radius: 8px; background: #fff; font: inherit; font-size: 0.86rem; font-weight: 400; }
.form-bp input:focus-visible { outline: 2px solid #a95530; outline-offset: 1px; }
fieldset { margin: 0; padding: 12px; border: 1px solid #dfd3c0; border-radius: 8px; display: grid; gap: 8px; }
legend { padding: 0 6px; font-size: 0.8rem; font-weight: 600; }
.cek { display: flex !important; align-items: center; gap: 8px !important; font-weight: 400 !important; }
.aksi-form { display: flex; gap: 8px; }
.koordinat-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.daftar-bp { list-style: none; margin: 0; padding: 0; display: grid; }
.daftar-bp li { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding: 14px 0; border-top: 1px solid #eee6d9; font-size: 0.88rem; }
.daftar-bp li div:first-child { display: grid; gap: 2px; min-width: 0; }

.tabel-bungkus { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.86rem; }
th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #eee6d9; white-space: nowrap; }
th { font-size: 0.74rem; text-transform: uppercase; letter-spacing: 0.06em; color: #6b5e53; }
.badge { padding: 3px 10px; border-radius: 999px; background: #e9f0eb; color: #355a43; font-size: 0.74rem; font-weight: 600; }
.badge.admin { background: #f8ede6; color: #a95530; }
.badge.nonaktif { background: #fbe9e4; color: #8a2f18; }

.kartu-statistik { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.stat { display: grid; gap: 4px; padding: 16px; border: 1px solid #e6dccb; border-radius: 10px; background: #fff; }
.stat.aksen { background: #f8ede6; border-color: #e6cbb9; }
.stat strong { font-size: 1.4rem; color: #a95530; }
.stat span { font-size: 0.78rem; color: #6b5e53; }
.catatan-kecil { margin: 14px 0 0; }

@media (max-width: 860px) {
  .grid-bp { grid-template-columns: minmax(0, 1fr); }
  .kartu-buku { grid-template-columns: 60px minmax(0, 1fr); }
  .kartu-buku .aksi { grid-column: 1 / -1; }
}
</style>

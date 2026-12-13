<script setup>
import { computed, onMounted, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { ambilRingkasan, gantiPassword, ubahProfil } from '../api/dashboard.js';
import { ambilUlasanPengguna } from '../api/ulasan.js';
import { bukuSaya, hapusBuku, labelHarga } from '../api/buku.js';
import { penggunaSaatIni, perbaruiPengguna, segarkanPengguna } from '../stores/auth.js';

const tabAktif = ref('ringkasan');
const ringkasan = ref(null);
const reputasi = ref(null);
const bukuku = ref([]);
const pesanError = ref('');
const pesanSukses = ref('');

const profil = ref({
  nama: penggunaSaatIni.value?.nama ?? '',
  kota: penggunaSaatIni.value?.kota ?? '',
  no_hp: penggunaSaatIni.value?.no_hp ?? '',
});
const sandi = ref({ password_lama: '', password_baru: '' });
const sedangSimpan = ref(false);

const menu = [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'buku', label: 'Buku Saya' },
  { id: 'profil', label: 'Profil' },
];

const JENIS = { jual: 'Jual beli', tukar: 'Tukar buku', donasi: 'Donasi' };
const PERAN = {
  penjual: 'Sebagai penjual',
  pembeli: 'Sebagai pembeli',
  pemilik: 'Sebagai pemilik buku',
  peminta: 'Sebagai peminta',
};
const LABEL_VERIFIKASI = {
  menunggu: 'Menunggu verifikasi admin',
  disetujui: 'Disetujui',
  ditolak: 'Ditolak admin',
};

const tanggal = (iso) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

const perluTindakan = computed(() => {
  const r = ringkasan.value;
  if (!r) return [];
  return [
    { label: 'Pesanan jual beli menunggu jawabanmu', jumlah: r.pesanan_perlu_tindakan, ke: '/pesanan' },
    { label: 'Pengajuan tukar menunggu jawabanmu', jumlah: r.tukar_perlu_tindakan, ke: '/tukar-buku' },
    { label: 'Permintaan donasi menunggu jawabanmu', jumlah: r.donasi_perlu_tindakan, ke: '/donasi' },
    { label: 'Buku menunggu verifikasi admin', jumlah: r.buku_menunggu_verifikasi, ke: null },
  ].filter((x) => x.jumlah > 0);
});

const kartuUtama = computed(() => {
  const r = ringkasan.value;
  if (!r) return [];
  return [
    { label: 'Poin kontribusi', nilai: r.poin, aksen: true },
    { label: 'Buku yang kamu salurkan', nilai: r.buku_disalurkan },
    { label: 'Buku bekas yang kamu terima', nilai: r.buku_diterima },
    { label: 'Buku tampil di katalog', nilai: r.buku_tampil },
  ];
});

const lapor = (fn) => async (...args) => {
  pesanError.value = '';
  pesanSukses.value = '';
  try {
    await fn(...args);
  } catch (err) {
    pesanError.value = err.message;
  }
};

const muatRingkasan = async () => {
  ringkasan.value = await ambilRingkasan();
};
const muatBuku = async () => {
  bukuku.value = await bukuSaya();
};
const muatUlasan = async () => {
  const hasil = await ambilUlasanPengguna(penggunaSaatIni.value.id);
  reputasi.value = hasil.data;
};

onMounted(
  lapor(async () => {
    await Promise.all([muatRingkasan(), muatBuku(), segarkanPengguna(), muatUlasan()]);
  })
);

const hapus = lapor(async (buku) => {
  if (!window.confirm(`Hapus "${buku.judul}"?`)) return;
  await hapusBuku(buku.id);
  await Promise.all([muatBuku(), muatRingkasan()]);
  pesanSukses.value = 'Buku dihapus.';
});

const simpanProfil = lapor(async () => {
  sedangSimpan.value = true;
  try {
    const { pengguna } = await ubahProfil(profil.value);
    perbaruiPengguna(pengguna);
    pesanSukses.value = 'Profil diperbarui.';
  } finally {
    sedangSimpan.value = false;
  }
});

const simpanSandi = lapor(async () => {
  sedangSimpan.value = true;
  try {
    await gantiPassword(sandi.value);
    sandi.value = { password_lama: '', password_baru: '' };
    pesanSukses.value = 'Password berhasil diganti.';
  } finally {
    sedangSimpan.value = false;
  }
});
</script>

<template>
  <div class="container">
    <div class="page-header">
      <span class="eyebrow">DASHBOARD</span>
      <h1>Halo, {{ penggunaSaatIni.nama }}</h1>
      <p>Pantau aktivitas bukumu, poin kontribusi, dan dampak yang sudah kamu buat.</p>
    </div>

    <div class="tab-row" role="tablist" aria-label="Menu dashboard">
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
      </button>
    </div>

    <p v-if="pesanSukses" class="notif notif-sukses" role="status">{{ pesanSukses }}</p>
    <p v-if="pesanError" class="notif notif-error" role="alert">{{ pesanError }}</p>

    <!-- RINGKASAN -->
    <div v-if="tabAktif === 'ringkasan'" class="susun">
      <p v-if="!ringkasan && !pesanError" class="redup">Memuat ringkasan...</p>

      <template v-if="ringkasan">
        <div class="kartu-statistik">
          <div v-for="k in kartuUtama" :key="k.label" class="stat" :class="{ aksen: k.aksen }">
            <strong>{{ k.nilai }}</strong>
            <span>{{ k.label }}</span>
          </div>
        </div>

        <div class="dua-kolom">
          <section class="panel">
            <h2>Perlu tindakanmu</h2>
            <p v-if="!perluTindakan.length" class="redup">Tidak ada yang menunggu jawabanmu.</p>
            <ul v-else class="daftar-tindakan">
              <li v-for="t in perluTindakan" :key="t.label">
                <span><strong>{{ t.jumlah }}</strong> {{ t.label }}</span>
                <RouterLink v-if="t.ke" :to="t.ke" class="tautan">Buka</RouterLink>
              </li>
            </ul>

            <h2 class="sub">Aktivitas selesai</h2>
            <ul class="daftar-angka">
              <li><span>Buku terjual</span><strong>{{ ringkasan.terjual }}</strong></li>
              <li><span>Buku dibeli</span><strong>{{ ringkasan.dibeli }}</strong></li>
              <li><span>Pertukaran selesai</span><strong>{{ ringkasan.pertukaran_selesai }}</strong></li>
              <li><span>Donasi disalurkan</span><strong>{{ ringkasan.donasi_disalurkan }}</strong></li>
              <li><span>Donasi diterima</span><strong>{{ ringkasan.donasi_diterima }}</strong></li>
            </ul>
          </section>

          <section class="panel">
            <h2>Aktivitas terbaru</h2>
            <p v-if="!ringkasan.aktivitas.length" class="redup">
              Belum ada aktivitas. Mulai dengan
              <RouterLink to="/jual-buku" class="tautan">mengunggah buku</RouterLink>.
            </p>
            <ul v-else class="daftar-aktivitas">
              <li v-for="a in ringkasan.aktivitas" :key="`${a.jenis}-${a.id}`">
                <div>
                  <strong>{{ a.judul }}</strong>
                  <span class="redup">{{ JENIS[a.jenis] }} &#183; {{ PERAN[a.peran] }} &#183; {{ tanggal(a.dibuat_pada) }}</span>
                </div>
                <span class="badge" :class="`status-${a.status}`">{{ a.status }}</span>
              </li>
            </ul>
          </section>
        </div>

        <section class="panel">
          <h2>Cara mendapat poin</h2>
          <ul class="daftar-angka">
            <li><span>Pertukaran buku selesai (kedua pihak)</span><strong>+10</strong></li>
            <li><span>Donasi tersalurkan (pemberi donasi)</span><strong>+30</strong></li>
            <li><span>Jual beli selesai (penjual dan pembeli)</span><strong>+5</strong></li>
          </ul>
          <p class="redup kecil">Poin bertambah saat pesanan atau pengajuan ditandai selesai.</p>
        </section>
      </template>
    </div>

    <!-- BUKU SAYA -->
    <section v-else-if="tabAktif === 'buku'" class="panel">
      <div class="panel-head">
        <h2>Buku yang kamu unggah ({{ bukuku.length }})</h2>
        <RouterLink to="/jual-buku" class="btn-utama tombol-tautan">Unggah Buku</RouterLink>
      </div>
      <p v-if="!bukuku.length" class="redup">Belum ada buku.</p>
      <ul class="daftar-buku">
        <li v-for="b in bukuku" :key="b.id">
          <img :src="b.foto" :alt="b.judul" />
          <div class="info">
            <strong>{{ b.judul }}</strong>
            <span class="redup">{{ b.penulis }} &#183; {{ b.tipe.toUpperCase() }} &#183; {{ labelHarga(b) }}</span>
            <span class="baris-badge">
              <span class="badge" :class="`verif-${b.status_verifikasi}`">{{ LABEL_VERIFIKASI[b.status_verifikasi] }}</span>
              <span class="badge netral">{{ b.status }}</span>
            </span>
          </div>
          <button
            type="button"
            class="btn-bahaya"
            :disabled="b.status !== 'tersedia'"
            :title="b.status !== 'tersedia' ? 'Buku yang sedang diproses atau sudah selesai tidak bisa dihapus' : ''"
            @click="hapus(b)"
          >
            Hapus
          </button>
        </li>
      </ul>
    </section>

    <!-- PROFIL -->
    <div v-else class="susun">
      <section class="panel panel-reputasi">
        <h2>Reputasi Pengguna</h2>

        <template v-if="reputasi">
          <div class="ringkasan-reputasi">
            <div class="nilai-rating">
              <strong>{{ reputasi.ringkasan.rata_rata_rating }}</strong>
              <span>&#9733; dari 5</span>
            </div>
            <div class="jumlah-ulasan">
              <strong>{{ reputasi.ringkasan.jumlah_ulasan }}</strong>
              <span>Ulasan diterima</span>
            </div>
          </div>

          <h3>Ulasan Terbaru</h3>
          <p v-if="!reputasi.ulasan.length" class="redup">
            Belum ada ulasan dari pengguna lain.
          </p>

          <ul v-else class="daftar-ulasan">
            <li v-for="u in reputasi.ulasan" :key="u.id">
              <div class="ulasan-head">
                <strong>{{ u.nama_pengulas }}</strong>
                <span class="rating-ulasan"><span v-for="nilai in u.rating" :key="nilai">&#9733;</span></span>
              </div>
              <p v-if="u.komentar">{{ u.komentar }}</p>
              <p v-else class="redup">Tidak ada komentar.</p>
              <small class="redup">
                {{ { transaksi: 'Jual beli', pertukaran: 'Pertukaran buku', donasi: 'Donasi' }[u.jenis_aktivitas] }}
                &#183; {{ tanggal(u.dibuat_pada) }}
              </small>
            </li>
          </ul>
        </template>

        <p v-else class="redup">Memuat reputasi pengguna...</p>
      </section>

      <div class="dua-kolom">
      <form class="panel form" @submit.prevent="simpanProfil">
        <h2>Data Profil</h2>
        <label>
          Email
          <input :value="penggunaSaatIni.email" type="email" disabled />
        </label>
        <label>
          Nama
          <input v-model="profil.nama" type="text" required minlength="2" maxlength="100" />
        </label>
        <label>
          Kota
          <input v-model="profil.kota" type="text" maxlength="80" />
        </label>
        <label>
          Nomor HP
          <input v-model="profil.no_hp" type="tel" placeholder="081234567890" />
        </label>
        <button type="submit" class="btn-utama" :disabled="sedangSimpan">Simpan Profil</button>
      </form>

      <form class="panel form" @submit.prevent="simpanSandi">
        <h2>Ganti Password</h2>
        <label>
          Password lama
          <input v-model="sandi.password_lama" type="password" required autocomplete="current-password" />
        </label>
        <label>
          Password baru (minimal 8 karakter)
          <input v-model="sandi.password_baru" type="password" required minlength="8" maxlength="72" autocomplete="new-password" />
        </label>
        <button type="submit" class="btn-utama" :disabled="sedangSimpan">Ganti Password</button>
      </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 1180px; margin: 0 auto; padding: 32px 20px 64px; color: #241e1a; }
.page-header { margin-bottom: 20px; padding-bottom: 20px; border-bottom: 1px solid #e6dccb; }
.eyebrow { display: block; font-size: 0.68rem; font-weight: 600; letter-spacing: 0.16em; color: #a95530; margin-bottom: 6px; }
.page-header h1 { margin: 0 0 6px; font-size: 1.6rem; letter-spacing: -0.01em; }
.page-header p { margin: 0; color: #6b5e53; font-size: 0.88rem; }

.tab-row { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 20px; }
.tab { padding: 8px 16px; border: 1px solid #dfd3c0; border-radius: 999px; background: #fff; font: inherit; font-size: 0.84rem; cursor: pointer; }
.tab.aktif { background: #a95530; border-color: #a95530; color: #fffdf9; font-weight: 600; }

.notif { padding: 12px 16px; border-radius: 10px; font-size: 0.86rem; margin: 0 0 16px; border: 1px solid; }
.notif-error { background: #fbe9e4; border-color: #e3b5a8; color: #8a2f18; }
.notif-sukses { background: #e8f1e6; border-color: #b9d3b3; color: #2f5a2a; }

.susun { display: grid; gap: 24px; }
.dua-kolom { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; align-items: start; }
.panel { background: #fffdf9; border: 1px solid #e6dccb; border-radius: 12px; padding: 22px; }
.panel h2 { margin: 0 0 14px; font-size: 1.05rem; }
.panel h2.sub { margin-top: 22px; }
.panel-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 8px; }
.panel-head h2 { margin: 0; }
.redup { color: #6b5e53; font-size: 0.82rem; }
.kecil { margin: 12px 0 0; }
.tautan { color: #a95530; font-weight: 600; text-decoration: none; }
.tautan:hover { text-decoration: underline; }

.kartu-statistik { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 12px; }
.stat { display: grid; gap: 4px; padding: 16px; border: 1px solid #e6dccb; border-radius: 10px; background: #fff; }
.stat.aksen { background: #f8ede6; border-color: #e6cbb9; }
.stat strong { font-size: 1.6rem; color: #a95530; }
.stat span { font-size: 0.78rem; color: #6b5e53; }

.daftar-tindakan, .daftar-angka, .daftar-aktivitas, .daftar-buku { list-style: none; margin: 0; padding: 0; display: grid; }
.daftar-tindakan li, .daftar-angka li, .daftar-aktivitas li { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid #eee6d9; font-size: 0.88rem; }
.daftar-tindakan li:first-child, .daftar-angka li:first-child, .daftar-aktivitas li:first-child { border-top: 0; }
.daftar-aktivitas li div { display: grid; gap: 2px; min-width: 0; }

.badge { padding: 3px 10px; border-radius: 999px; background: #e9f0eb; color: #355a43; font-size: 0.72rem; font-weight: 600; white-space: nowrap; }
.status-menunggu, .verif-menunggu { background: #f6ecd2; color: #7a5a12; }
.status-ditolak, .status-dibatalkan, .verif-ditolak { background: #f6dcd5; color: #8a2f18; }
.badge.netral { background: #efe8dc; color: #5b4f44; }
.baris-badge { display: flex; gap: 6px; flex-wrap: wrap; }

.daftar-buku li { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; gap: 14px; align-items: center; padding: 14px 0; border-top: 1px solid #eee6d9; }
.daftar-buku img { width: 52px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 6px; }
.info { display: grid; gap: 4px; min-width: 0; font-size: 0.88rem; }

.form { display: grid; gap: 14px; }
.form label { display: grid; gap: 6px; font-size: 0.8rem; font-weight: 600; }
.form input { box-sizing: border-box; width: 100%; padding: 10px 12px; border: 1px solid #dfd3c0; border-radius: 8px; background: #fff; color: #241e1a; font: inherit; font-size: 0.86rem; font-weight: 400; }
.form input:disabled { background: #f3ece1; color: #6b5e53; }
.form input:focus-visible { outline: 2px solid #a95530; outline-offset: 1px; }

.btn-utama { align-self: flex-start; padding: 10px 18px; border: 1px solid #a95530; border-radius: 8px; background: #a95530; color: #fffdf9; font: inherit; font-size: 0.84rem; font-weight: 600; cursor: pointer; }
.btn-utama:hover { background: #8c4424; }
.btn-utama:disabled { opacity: 0.6; cursor: wait; }
.tombol-tautan { text-decoration: none; display: inline-block; }
.btn-bahaya { padding: 7px 14px; border: 1px solid #c98b7a; border-radius: 8px; background: transparent; color: #8a2f18; font: inherit; font-size: 0.8rem; font-weight: 600; cursor: pointer; }
.btn-bahaya:hover:not(:disabled) { background: #fbe9e4; }
.btn-bahaya:disabled { opacity: 0.4; cursor: not-allowed; }

@media (max-width: 860px) {
  .dua-kolom { grid-template-columns: minmax(0, 1fr); }
}

.panel-reputasi { display: grid; gap: 16px; }
.panel-reputasi h2, .panel-reputasi h3 { margin: 0; }
.panel-reputasi h3 { font-size: 0.95rem; }
.ringkasan-reputasi {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.nilai-rating, .jumlah-ulasan {
  display: grid;
  gap: 3px;
  min-width: 130px;
  padding: 14px 18px;
  border: 1px solid #e6dccb;
  border-radius: 10px;
  background: #fff;
}
.nilai-rating strong { color: #a95530; font-size: 1.8rem; }
.nilai-rating span { color: #e3a52f; font-size: 0.85rem; }
.jumlah-ulasan strong { font-size: 1.5rem; color: #a95530; }
.jumlah-ulasan span { color: #6b5e53; font-size: 0.8rem; }
.daftar-ulasan {
  display: grid;
  gap: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
.daftar-ulasan li {
  display: grid;
  gap: 6px;
  padding: 14px 0;
  border-top: 1px solid #eee6d9;
}
.ulasan-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.rating-ulasan { color: #e3a52f; letter-spacing: 2px; }
.daftar-ulasan p { margin: 0; font-size: 0.88rem; line-height: 1.5; }
.daftar-ulasan small { font-size: 0.75rem; }
</style>

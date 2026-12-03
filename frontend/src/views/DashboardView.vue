<script setup>
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';

const tabAktif = ref('ringkasan');
const kataCari = ref('');

const dampak = ref({
  poinKontribusi: 640,
  bukuDisalurkan: 38,
  co2TerhematKg: 95,
  tingkatVerifikasi: 94,
});

const bukuDijual = ref([
  { id: 'J-01', judul: 'Seni Berdamai dengan Waktu', kategori: 'Pengembangan Diri', harga: 'Rp 45.000', kondisi: 'Sangat Layak', statusVerifikasi: 'Terverifikasi' },
  { id: 'J-02', judul: 'Dasar Sistem Basis Data', kategori: 'Akademik & Sains', harga: 'Rp 55.000', kondisi: 'Ada Catatan', statusVerifikasi: 'Menunggu Cek' },
]);

const bukuDitukar = ref([
  { id: 'T-01', beriBuku: 'Catatan dari Kota Hujan', mintaBuku: 'Ruang, Cahaya, dan Material', mitra: 'Bagas Kurniawan', status: 'Menunggu Serah Terima' },
  { id: 'T-02', beriBuku: 'Membangun Usaha Kecil Berkelanjutan', mintaBuku: 'Etika & Ekonomi Sirkular', mitra: 'Ayu Lestari', status: 'Selesai' },
]);

const riwayatDonasi = ref([
  { id: 'D-01', judul: 'Kancil & Kebun Jagung (3 Eksemplar)', tujuan: 'Book Point Air Tawar', tanggal: '28 Nov 2026', poin: '+120 pts', status: 'Tersalurkan' },
  { id: 'D-02', judul: 'Paket Bacaan Anak & Remaja', tujuan: 'Rumah Baca Komunitas', tanggal: '14 Nov 2026', poin: '+90 pts', status: 'Tersalurkan' },
]);

const daftarPesanan = ref([
  { kode: 'ORD-8821', item: 'Seni Berdamai dengan Waktu', pembeli: 'Raka Pratama', metode: 'Book Point', status: 'Dikemas' },
  { kode: 'ORD-8834', item: 'Catatan dari Kota Hujan', pembeli: 'Nadia Kusuma', metode: 'Kurir Lokal', status: 'Menunggu Konfirmasi' },
]);

const daftarPengguna = ref([
  { id: 'USR-101', nama: 'Raka Pratama', peran: 'Anggota Aktif', bukuDiajukan: 6, statusAkun: 'Terverifikasi' },
  { id: 'USR-102', nama: 'Dina Maharani', peran: 'Kurator / Penjual', bukuDiajukan: 9, statusAkun: 'Perlu Review' },
  { id: 'USR-103', nama: 'Komunitas Rumah Baca', peran: 'Mitra Donasi', bukuDiajukan: 14, statusAkun: 'Terverifikasi' },
]);

// Pencarian berlaku untuk semua daftar
const saring = (daftar, kunci) => {
  const q = kataCari.value.trim().toLowerCase();
  if (!q) return daftar;
  return daftar.filter((d) => kunci.some((k) => d[k].toLowerCase().includes(q)));
};

const jualTampil = computed(() => saring(bukuDijual.value, ['judul', 'kategori']));
const tukarTampil = computed(() => saring(bukuDitukar.value, ['beriBuku', 'mintaBuku', 'mitra']));
const donasiTampil = computed(() => saring(riwayatDonasi.value, ['judul', 'tujuan']));
const pesananTampil = computed(() => saring(daftarPesanan.value, ['item', 'kode', 'pembeli']));
const penggunaTampil = computed(() => saring(daftarPengguna.value, ['nama', 'peran']));

const jumlahPesananAktif = computed(
  () => daftarPesanan.value.filter((p) => p.status !== 'Selesai').length
);

const menu = computed(() => [
  { id: 'ringkasan', label: 'Ringkasan' },
  { id: 'sirkulasi', label: 'Jual, Tukar & Donasi' },
  { id: 'pesanan', label: 'Pesanan', jumlah: jumlahPesananAktif.value },
  { id: 'pengguna', label: 'Pengguna & Verifikasi' },
]);

const kpi = computed(() => [
  { label: 'Poin kontribusi', nilai: dampak.value.poinKontribusi },
  { label: 'Buku disalurkan', nilai: dampak.value.bukuDisalurkan },
  { label: 'Lolos verifikasi', nilai: `${dampak.value.tingkatVerifikasi}%` },
  { label: 'Karbon ditekan (estimasi)', nilai: `${dampak.value.co2TerhematKg} kg` },
]);

const aktivitas = computed(() => [
  { label: 'Buku dijual', nilai: `${bukuDijual.value.length} judul` },
  { label: 'Buku ditukar', nilai: `${bukuDitukar.value.length} transaksi` },
  { label: 'Donasi', nilai: `${riwayatDonasi.value.length} penyaluran` },
]);

const verifikasiBuku = (id) => {
  const buku = bukuDijual.value.find((b) => b.id === id);
  if (buku && buku.statusVerifikasi !== 'Terverifikasi') {
    buku.statusVerifikasi = 'Terverifikasi';
    dampak.value.poinKontribusi += 25;
  }
};

const majukanPesanan = (kode) => {
  const order = daftarPesanan.value.find((p) => p.kode === kode);
  if (!order) return;
  if (order.status === 'Menunggu Konfirmasi') {
    order.status = 'Dikemas';
  } else if (order.status === 'Dikemas') {
    order.status = 'Selesai';
    dampak.value.bukuDisalurkan += 1;
    dampak.value.poinKontribusi += 30;
  }
};

const verifikasiPengguna = (id) => {
  const user = daftarPengguna.value.find((u) => u.id === id);
  if (user) user.statusAkun = 'Terverifikasi';
};

const sukses = (status) => ['Terverifikasi', 'Tersalurkan', 'Selesai'].includes(status);
</script>

<template>
  <div class="dash">
    <aside class="sisi">
      <nav class="menu" aria-label="Menu dashboard">
        <button
          v-for="m in menu"
          :key="m.id"
          type="button"
          class="menu-item"
          :class="{ aktif: tabAktif === m.id }"
          @click="tabAktif = m.id"
        >
          <span>{{ m.label }}</span>
          <span v-if="m.jumlah" class="hitung">{{ m.jumlah }}</span>
        </button>
      </nav>
      <nav class="menu menu-bawah" aria-label="Tautan lain">
        <RouterLink to="/" class="menu-item">Beranda</RouterLink>
        <RouterLink to="/jelajahi" class="menu-item">Jelajahi Buku</RouterLink>
        <RouterLink to="/book-point" class="menu-item">Book Point</RouterLink>
        <RouterLink to="/login" class="menu-item">Halaman Login</RouterLink>
      </nav>
    </aside>

    <main class="konten">
      <header class="kepala">
        <div>
          <h1>Halo, Sabila!</h1>
          <p class="redup">Berikut aktivitas bukumu di SirkulaBaca.</p>
        </div>
        <div class="alat">
          <input v-model="kataCari" type="search" class="cari" placeholder="Cari di dashboard..." aria-label="Cari di dashboard" />
          <RouterLink to="/tukar-buku" class="btn">+ Tukar Buku</RouterLink>
        </div>
      </header>

      <template v-if="tabAktif === 'ringkasan'">
        <section class="kpi kartu">
          <div v-for="k in kpi" :key="k.label">
            <span class="redup">{{ k.label }}</span>
            <strong>{{ k.nilai }}</strong>
          </div>
        </section>

        <div class="dua">
          <section class="kartu">
            <div class="judul">
              <h2>Pesanan terbaru</h2>
              <button type="button" class="tautan" @click="tabAktif = 'pesanan'">Lihat semua</button>
            </div>
            <ul>
              <li v-for="p in pesananTampil.slice(0, 3)" :key="p.kode">
                <div>
                  <strong>{{ p.item }}</strong>
                  <p class="redup">{{ p.kode }} · {{ p.pembeli }}</p>
                </div>
                <span class="status" :class="{ ok: sukses(p.status) }">{{ p.status }}</span>
              </li>
              <li v-if="!pesananTampil.length" class="redup">Tidak ada hasil.</li>
            </ul>
          </section>

          <section class="kartu">
            <div class="judul">
              <h2>Aktivitas</h2>
              <button type="button" class="tautan" @click="tabAktif = 'sirkulasi'">Lihat detail</button>
            </div>
            <ul>
              <li v-for="a in aktivitas" :key="a.label">
                <span>{{ a.label }}</span>
                <strong>{{ a.nilai }}</strong>
              </li>
            </ul>
          </section>
        </div>
      </template>

      <template v-else-if="tabAktif === 'sirkulasi'">
        <section class="kartu">
          <h2>Buku yang dijual</h2>
          <ul>
            <li v-for="b in jualTampil" :key="b.id">
              <div>
                <strong>{{ b.judul }}</strong>
                <p class="redup">{{ b.kategori }} · {{ b.kondisi }} · {{ b.harga }}</p>
              </div>
              <span v-if="sukses(b.statusVerifikasi)" class="status ok">{{ b.statusVerifikasi }}</span>
              <div v-else class="aksi">
                <span class="status">{{ b.statusVerifikasi }}</span>
                <button type="button" class="btn kecil" @click="verifikasiBuku(b.id)">Verifikasi</button>
              </div>
            </li>
            <li v-if="!jualTampil.length" class="redup">Tidak ada hasil.</li>
          </ul>
        </section>

        <section class="kartu">
          <h2>Buku yang ditukar</h2>
          <ul>
            <li v-for="t in tukarTampil" :key="t.id">
              <div>
                <strong>{{ t.beriBuku }}</strong>
                <p class="redup">Ditukar dengan {{ t.mintaBuku }} · {{ t.mitra }}</p>
              </div>
              <span class="status" :class="{ ok: sukses(t.status) }">{{ t.status }}</span>
            </li>
            <li v-if="!tukarTampil.length" class="redup">Tidak ada hasil.</li>
          </ul>
        </section>

        <section class="kartu">
          <h2>Riwayat donasi</h2>
          <ul>
            <li v-for="d in donasiTampil" :key="d.id">
              <div>
                <strong>{{ d.judul }}</strong>
                <p class="redup">{{ d.tujuan }} · {{ d.tanggal }} · {{ d.poin }}</p>
              </div>
              <span class="status" :class="{ ok: sukses(d.status) }">{{ d.status }}</span>
            </li>
            <li v-if="!donasiTampil.length" class="redup">Tidak ada hasil.</li>
          </ul>
        </section>
      </template>

      <section v-else-if="tabAktif === 'pesanan'" class="kartu">
        <h2>Daftar pesanan</h2>
        <ul>
          <li v-for="p in pesananTampil" :key="p.kode">
            <div>
              <strong>{{ p.item }}</strong>
              <p class="redup">{{ p.kode }} · {{ p.pembeli }} · {{ p.metode }}</p>
            </div>
            <div class="aksi">
              <span class="status" :class="{ ok: sukses(p.status) }">{{ p.status }}</span>
              <button v-if="!sukses(p.status)" type="button" class="btn kecil" @click="majukanPesanan(p.kode)">
                Perbarui status
              </button>
            </div>
          </li>
          <li v-if="!pesananTampil.length" class="redup">Tidak ada hasil.</li>
        </ul>
      </section>

      <section v-else class="kartu">
        <h2>Pengguna &amp; verifikasi</h2>
        <ul>
          <li v-for="u in penggunaTampil" :key="u.id">
            <div>
              <strong>{{ u.nama }}</strong>
              <p class="redup">{{ u.peran }} · {{ u.bukuDiajukan }} buku diajukan</p>
            </div>
            <div class="aksi">
              <span class="status" :class="{ ok: sukses(u.statusAkun) }">{{ u.statusAkun }}</span>
              <button v-if="!sukses(u.statusAkun)" type="button" class="btn kecil" @click="verifikasiPengguna(u.id)">
                Verifikasi
              </button>
            </div>
          </li>
          <li v-if="!penggunaTampil.length" class="redup">Tidak ada hasil.</li>
        </ul>
      </section>
    </main>
  </div>
</template>

<style scoped>
.dash {
  max-width: 1120px;
  min-height: calc(100vh - 76px);
  margin: 0 auto;
  padding: 32px 24px 64px;
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr);
  gap: 40px;
  align-items: start;
  color: var(--teks-utama);
}

.sisi {
  position: sticky;
  top: 24px;
}

.menu {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-bawah {
  margin-top: 20px;
  padding-top: 20px;
  border-top: 1px solid var(--garis);
}

.menu-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 9px 12px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--teks-sekunder);
  font: inherit;
  font-size: 0.86rem;
  text-align: left;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}

.menu-item:hover,
.menu-item.aktif {
  background: #fffdf9;
  color: var(--teks-utama);
}

.menu-item.aktif {
  font-weight: 600;
  box-shadow: inset 3px 0 0 #c86d44;
}

.hitung {
  font-size: 0.72rem;
  color: #a95530;
}

.konten {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.kepala,
.alat,
.judul,
.aksi {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.kepala,
.judul {
  justify-content: space-between;
}

h1,
h2 {
  margin: 0;
  font-family: var(--font-serif);
}

h1 {
  font-size: 1.9rem;
}

h2 {
  font-size: 1.1rem;
}

p {
  margin: 4px 0 0;
}

.redup {
  color: var(--teks-sekunder);
  font-size: 0.8rem;
}

.cari {
  min-width: 220px;
  padding: 9px 14px;
  border: 1px solid var(--garis);
  border-radius: 8px;
  background: #fffdf9;
  color: inherit;
  font-size: 0.82rem;
}

.cari:focus {
  border-color: #c86d44;
}

.btn {
  padding: 9px 16px;
  border: 0;
  border-radius: 8px;
  background: #a95530;
  color: #fffdf9;
  font-size: 0.82rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
}

.btn:hover {
  background: #8c4424;
}

.btn.kecil {
  padding: 5px 11px;
  font-size: 0.74rem;
}

.tautan {
  border: 0;
  background: none;
  padding: 0;
  color: #a95530;
  font-size: 0.78rem;
  cursor: pointer;
}

.kartu {
  background: #fffdf9;
  border: 1px solid var(--garis);
  border-radius: 12px;
  padding: 22px 24px;
}

.kpi {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;
}

.kpi strong {
  display: block;
  margin-top: 6px;
  font-family: var(--font-serif);
  font-size: 1.7rem;
  font-weight: 500;
}

.dua {
  display: grid;
  grid-template-columns: 3fr 2fr;
  gap: 24px;
}

ul {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
}

li {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 0;
  font-size: 0.86rem;
}

li + li {
  border-top: 1px solid var(--garis);
}

li:last-child {
  padding-bottom: 0;
}

.status {
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--bg-krem);
  color: var(--teks-sekunder);
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}

.status.ok {
  background: #e7f1eb;
  color: #2c5c40;
}

@media (max-width: 860px) {
  .dash {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
    padding: 20px 16px 48px;
  }

  .sisi {
    position: static;
    min-width: 0;
  }

  .menu {
    flex-direction: row;
    overflow-x: auto;
  }

  .menu-bawah {
    margin-top: 8px;
    padding-top: 8px;
  }

  .kpi {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .dua {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>

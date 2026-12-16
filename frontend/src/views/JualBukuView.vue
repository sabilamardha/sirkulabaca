
<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import {
  ambilKategori,
  bukuSaya,
  hapusBuku,
  labelHarga,
  tambahBuku,
  ubahBuku,
} from '../api/buku.js';
import { penggunaSaatIni } from '../stores/auth.js';

const route = useRoute();

const KONDISI = ['Sangat Layak', 'Baik', 'Ada Catatan'];

const JENIS = [
  { nilai: 'jual', label: 'Jual' },
  { nilai: 'tukar', label: 'Tukar' },
  { nilai: 'donasi', label: 'Donasi' },
];

const TIPE_FOTO = ['image/jpeg', 'image/png', 'image/webp'];
const MAKS_FOTO = 2 * 1024 * 1024;

const form = ref({
  judul: '',
  penulis: '',
  kategori_id: '',
  kondisi: 'Baik',
  tipe: ['jual', 'tukar', 'donasi'].includes(route.query.tipe)
    ? route.query.tipe
    : 'jual',
  harga: '',
  lokasi: penggunaSaatIni.value?.kota ?? '',
  deskripsi: '',
});

const berkasFoto = ref(null);
const pratinjau = ref('');
const fotoSaatIni = ref('');
const inputFoto = ref(null);
const bukuDiedit = ref(null);

const daftarKategori = ref([]);
const bukuku = ref([]);
const pesanError = ref('');
const pesanSukses = ref('');
const sedangKirim = ref(false);
const sedangMuat = ref(true);

const labelStatus = {
  menunggu: 'Menunggu verifikasi admin',
  disetujui: 'Tampil di katalog',
  ditolak: 'Ditolak admin',
};

const perluHarga = computed(() => form.value.tipe === 'jual');

const muatBukuku = async () => {
  try {
    bukuku.value = await bukuSaya();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangMuat.value = false;
  }
};

onMounted(async () => {
  muatBukuku();

  try {
    daftarKategori.value = await ambilKategori();
  } catch (err) {
    pesanError.value = err.message;
  }
});

const bersihkanPratinjau = () => {
  if (pratinjau.value) URL.revokeObjectURL(pratinjau.value);
  pratinjau.value = '';
};

onUnmounted(bersihkanPratinjau);

const pilihFoto = (e) => {
  pesanError.value = '';

  const berkas = e.target.files?.[0];

  bersihkanPratinjau();
  berkasFoto.value = null;

  if (!berkas) return;

  if (!TIPE_FOTO.includes(berkas.type)) {
    pesanError.value = 'Foto harus berformat JPG, PNG, atau WEBP.';
    e.target.value = '';
    return;
  }

  if (berkas.size > MAKS_FOTO) {
    pesanError.value = 'Ukuran foto maksimal 2 MB.';
    e.target.value = '';
    return;
  }

  berkasFoto.value = berkas;
  pratinjau.value = URL.createObjectURL(berkas);
};

const kosongkanForm = () => {
  form.value = {
    ...form.value,
    judul: '',
    penulis: '',
    kategori_id: '',
    kondisi: 'Baik',
    harga: '',
    deskripsi: '',
  };

  bukuDiedit.value = null;
  fotoSaatIni.value = '';
  berkasFoto.value = null;

  bersihkanPratinjau();

  if (inputFoto.value) inputFoto.value.value = '';
};

const mulaiEdit = (buku) => {
  pesanError.value = '';
  pesanSukses.value = '';

  bersihkanPratinjau();

  bukuDiedit.value = buku;
  fotoSaatIni.value = buku.foto;

  berkasFoto.value = null;

  if (inputFoto.value) inputFoto.value.value = '';

  form.value = {
    judul: buku.judul,
    penulis: buku.penulis,
    kategori_id: buku.kategori_id,
    kondisi: buku.kondisi,
    tipe: buku.tipe,
    harga: buku.harga ?? '',
    lokasi: buku.lokasi ?? '',
    deskripsi: buku.deskripsi ?? '',
  };

  window.scrollTo({ top: 0, behavior: 'smooth' });
};

const batalEdit = () => {
  kosongkanForm();
  pesanError.value = '';
  pesanSukses.value = '';
};

const kirim = async () => {
  pesanError.value = '';
  pesanSukses.value = '';

  if (!bukuDiedit.value && !berkasFoto.value) {
    pesanError.value = 'Foto buku wajib diunggah.';
    return;
  }

  const data = new FormData();

  for (const [kunci, nilai] of Object.entries(form.value)) {
    if (kunci === 'harga' && !perluHarga.value) continue;
    data.append(kunci, nilai);
  }

  if (berkasFoto.value) {
    data.append('foto', berkasFoto.value);
  }

  sedangKirim.value = true;

  try {
    if (bukuDiedit.value) {
      await ubahBuku(bukuDiedit.value.id, data);

      pesanSukses.value =
        'Perubahan buku berhasil disimpan dan menunggu verifikasi admin.';
    } else {
      await tambahBuku(data);

      pesanSukses.value =
        'Buku berhasil diunggah dan sedang menunggu verifikasi admin.';
    }

    kosongkanForm();
    await muatBukuku();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangKirim.value = false;
  }
};

const hapus = async (buku) => {
  if (!window.confirm(`Hapus "${buku.judul}"?`)) return;

  pesanError.value = '';
  pesanSukses.value = '';

  try {
    await hapusBuku(buku.id);

    bukuku.value = bukuku.value.filter((b) => b.id !== buku.id);

    if (bukuDiedit.value?.id === buku.id) {
      kosongkanForm();
    }
  } catch (err) {
    pesanError.value = err.message;
  }
};
</script>


<template>
  <div class="jual-page">
    <div class="container">
      <div class="page-header">
        <h1>{{ bukuDiedit ? 'Edit Buku' : 'Unggah Buku' }}</h1>
        <p>
          Jual, tukar, atau donasikan buku yang sudah selesai kamu baca. Setiap buku diperiksa
          admin dulu sebelum tampil di katalog.
        </p>
      </div>

      <p v-if="pesanError" class="notif notif-error" role="alert">{{ pesanError }}</p>
      <p v-if="pesanSukses" class="notif notif-sukses" role="status">{{ pesanSukses }}</p>

      <div class="layout">
        <form class="kartu form" @submit.prevent="kirim">
          <div class="baris">
            <div class="kolom">
              <label for="jb-judul">Judul buku</label>
              <input id="jb-judul" v-model="form.judul" type="text" required minlength="2" maxlength="200" />
            </div>
            <div class="kolom">
              <label for="jb-penulis">Penulis</label>
              <input id="jb-penulis" v-model="form.penulis" type="text" required minlength="2" maxlength="150" />
            </div>
          </div>

          <div class="baris">
            <div class="kolom">
              <label for="jb-kategori">Kategori</label>
              <select id="jb-kategori" v-model="form.kategori_id" required>
                <option value="" disabled>Pilih kategori</option>
                <option v-for="k in daftarKategori" :key="k.id" :value="k.id">{{ k.nama }}</option>
              </select>
            </div>
            <div class="kolom">
              <label for="jb-kondisi">Kondisi</label>
              <select id="jb-kondisi" v-model="form.kondisi" required>
                <option v-for="k in KONDISI" :key="k" :value="k">{{ k }}</option>
              </select>
            </div>
          </div>

          <div class="kolom">
            <span class="label-teks">Jenis layanan</span>
            <div class="pilihan-jenis" role="radiogroup" aria-label="Jenis layanan">
              <label v-for="j in JENIS" :key="j.nilai" class="chip" :class="{ aktif: form.tipe === j.nilai }">
                <input v-model="form.tipe" type="radio" name="jb-tipe" :value="j.nilai" />
                {{ j.label }}
              </label>
            </div>
          </div>

          <div class="baris">
            <div v-if="perluHarga" class="kolom">
              <label for="jb-harga">Harga (Rp)</label>
              <input id="jb-harga" v-model="form.harga" type="number" required min="1000" max="10000000" step="500" />
            </div>
            <div class="kolom">
              <label for="jb-lokasi">Kota / lokasi</label>
              <input id="jb-lokasi" v-model="form.lokasi" type="text" required minlength="2" maxlength="80" />
            </div>
          </div>

          <div class="kolom">
            <label for="jb-deskripsi">Catatan kondisi (opsional)</label>
            <textarea id="jb-deskripsi" v-model="form.deskripsi" rows="3" maxlength="1000"></textarea>
          </div>

          <div class="kolom">
            <label for="jb-foto">Foto buku (JPG/PNG/WEBP, maks. 2 MB)</label>
            <input id="jb-foto" ref="inputFoto" type="file" accept="image/jpeg,image/png,image/webp" @change="pilihFoto" />
            <img
              v-if="pratinjau || fotoSaatIni"
              :src="pratinjau || fotoSaatIni"
              alt="Pratinjau foto buku"
              class="pratinjau"
            />
            <p v-if="bukuDiedit" class="redup">
              Pilih foto baru jika ingin mengganti foto buku. Kosongkan jika ingin menggunakan foto lama.
            </p>
          </div>

          <div class="aksi-form">
            <button type="submit" class="btn-utama" :disabled="sedangKirim">
              {{
                sedangKirim
                  ? 'Menyimpan...'
                  : bukuDiedit
                    ? 'Simpan Perubahan'
                    : 'Unggah Buku'
              }}
            </button>

            <button
              v-if="bukuDiedit"
              type="button"
              class="btn-batal"
              :disabled="sedangKirim"
              @click="batalEdit"
            >
              Batal
            </button>
          </div>
        </form>

        <section class="kartu daftar">
          <h2>Buku yang kamu unggah</h2>
          <p v-if="sedangMuat" class="redup">Memuat...</p>
          <p v-else-if="!bukuku.length" class="redup">Belum ada buku. Unggah buku pertamamu lewat formulir.</p>
          <ul v-else class="list-buku">
            <li v-for="b in bukuku" :key="b.id" class="item-buku">
              <img :src="b.foto" :alt="b.judul" />
              <div class="item-info">
                <strong>{{ b.judul }}</strong>
                <span class="redup">{{ b.penulis }} · {{ labelHarga(b) }}</span>
                <span class="badge" :class="`badge-${b.status_verifikasi}`">
                  {{ labelStatus[b.status_verifikasi] }}
                </span>
              </div>
              <div class="aksi-buku">
                <button
                  type="button"
                  class="btn-edit"
                  :disabled="b.status !== 'tersedia'"
                  @click="mulaiEdit(b)"
                >
                  Edit
                </button>

                <button type="button" class="btn-hapus" @click="hapus(b)">
                  Hapus
                </button>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 1180px; margin: 0 auto; padding: 32px 20px 64px; }
.page-header { margin-bottom: 24px; padding-bottom: 20px; border-bottom: 1px solid #e6dccb; }
.page-header h1 { margin: 0 0 6px; font-size: 1.6rem; letter-spacing: -0.01em; }
.page-header p { margin: 0; color: #6b5e53; font-size: 0.88rem; }

.notif { padding: 12px 16px; border-radius: 10px; font-size: 0.86rem; margin: 0 0 16px; border: 1px solid; }
.notif-error { background: #fbe9e4; border-color: #e3b5a8; color: #8a2f18; }
.notif-sukses { background: #e8f1e6; border-color: #b9d3b3; color: #2f5a2a; }

.layout { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 24px; align-items: start; }
.kartu { background: #fffdf9; border: 1px solid #e6dccb; border-radius: 14px; padding: 22px; }
.form { display: flex; flex-direction: column; gap: 16px; }
.baris { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 14px; }
.kolom { display: flex; flex-direction: column; gap: 6px; }
.kolom label, .label-teks { font-size: 0.8rem; font-weight: 600; color: #241e1a; }
.kolom input[type='text'], .kolom input[type='number'], .kolom select, .kolom textarea {
  font: inherit; font-size: 0.88rem; padding: 9px 11px; border: 1px solid #d8c8b0; border-radius: 8px;
  background: #fff; color: #241e1a; width: 100%; box-sizing: border-box;
}
.kolom input:focus, .kolom select:focus, .kolom textarea:focus { outline: 2px solid #c86d44; outline-offset: 1px; }

.pilihan-jenis { display: flex; gap: 8px; flex-wrap: wrap; }
.chip { display: inline-flex; align-items: center; padding: 7px 16px; border: 1px solid #d8c8b0; border-radius: 999px; font-size: 0.84rem; cursor: pointer; background: #fff; }
.chip input { position: absolute; opacity: 0; pointer-events: none; }
.chip.aktif { background: #a95530; border-color: #a95530; color: #fffdf9; font-weight: 600; }
.chip:focus-within { outline: 2px solid #c86d44; outline-offset: 2px; }

.pratinjau { width: 110px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 8px; border: 1px solid #e6dccb; margin-top: 6px; }

.btn-utama { align-self: flex-start; background: #a95530; color: #fffdf9; border: 0; border-radius: 8px; padding: 11px 20px; font: inherit; font-size: 0.88rem; font-weight: 600; cursor: pointer; }
.btn-utama:hover { background: #8f4624; }
.btn-utama:disabled { opacity: 0.6; cursor: wait; }

.daftar h2 { margin: 0 0 14px; font-size: 1.05rem; }
.redup { color: #6b5e53; font-size: 0.84rem; }
.list-buku { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }
.item-buku { display: grid; grid-template-columns: 52px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding-bottom: 12px; border-bottom: 1px solid #efe6d6; }
.item-buku:last-child { border-bottom: 0; padding-bottom: 0; }
.item-buku img { width: 52px; aspect-ratio: 3 / 4; object-fit: cover; border-radius: 6px; }
.item-info { display: flex; flex-direction: column; gap: 3px; min-width: 0; font-size: 0.88rem; }
.badge { align-self: flex-start; font-size: 0.72rem; font-weight: 600; padding: 3px 9px; border-radius: 999px; }
.badge-menunggu { background: #f6ecd2; color: #7a5a12; }
.badge-disetujui { background: #e1eedd; color: #2f5a2a; }
.badge-ditolak { background: #f6dcd5; color: #8a2f18; }
.btn-hapus { background: none; border: 1px solid #d8c8b0; border-radius: 8px; padding: 6px 12px; font: inherit; font-size: 0.78rem; cursor: pointer; color: #8a2f18; }
.btn-hapus:hover { background: #fbe9e4; }

@media (max-width: 860px) { .layout { grid-template-columns: 1fr; } }

.aksi-form {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn-batal,
.btn-edit {
  background: #fff;
  border: 1px solid #d8c8b0;
  border-radius: 8px;
  padding: 10px 18px;
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  color: #5b4638;
}

.btn-batal:hover,
.btn-edit:hover:not(:disabled) {
  background: #f5eee4;
}

.aksi-buku {
  display: flex;
  gap: 6px;
  align-items: center;
}

.btn-edit:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-batal:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>

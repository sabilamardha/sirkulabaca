<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  ambilDaftarPenggunaChat,
  ambilPercakapan,
  ambilPesanDengan,
  kirimPesan,
} from '../api/pesan.js';
import { penggunaSaatIni } from '../stores/auth.js';

const route = useRoute();
const router = useRouter();

const percakapan = ref([]);
const daftarPengguna = ref([]);
const lawanAktif = ref(null);
const daftarPesan = ref([]);
const draf = ref('');
const pilihPenggunaBaru = ref('');
const cariPengguna = ref('');

const sedangMuatList = ref(true);
const sedangMuatPesan = ref(false);
const sedangKirim = ref(false);
const galat = ref('');

const wadahPesan = ref(null);
let timerPolling = null;

const penggunaTersaring = computed(() => {
  const q = cariPengguna.value.trim().toLowerCase();
  if (!q) return daftarPengguna.value;
  return daftarPengguna.value.filter(
    (u) => u.nama.toLowerCase().includes(q) || (u.kota ?? '').toLowerCase().includes(q)
  );
});

const formatWaktu = (iso) => {
  const d = new Date(iso);
  return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
};

const formatTanggalRingkas = (iso) => {
  const d = new Date(iso);
  const hariIni = new Date().toDateString() === d.toDateString();
  if (hariIni) return formatWaktu(iso);
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
};

const gulirKeBawah = async () => {
  await nextTick();
  if (wadahPesan.value) {
    wadahPesan.value.scrollTop = wadahPesan.value.scrollHeight;
  }
};

const muatPercakapan = async () => {
  try {
    percakapan.value = await ambilPercakapan();
  } catch (err) {
    galat.value = err.message;
  } finally {
    sedangMuatList.value = false;
  }
};

const bukaObrolan = async (userId, senyap = false) => {
  const id = Number(userId);
  if (!Number.isInteger(id) || id < 1) return;
  if (!senyap) {
    sedangMuatPesan.value = true;
    galat.value = '';
  }
  try {
    const jumlahLama = daftarPesan.value.length;
    const lawanLama = lawanAktif.value?.id;
    const hasil = await ambilPesanDengan(id);
    lawanAktif.value = hasil.lawan;
    daftarPesan.value = hasil.pesan;
    if (!senyap || lawanLama !== id || hasil.pesan.length > jumlahLama) {
      await gulirKeBawah();
    }
    if (String(route.query.dengan ?? '') !== String(id)) {
      router.replace({ name: 'chat', query: { dengan: id } });
    }
    await muatPercakapan();
  } catch (err) {
    if (!senyap) galat.value = err.message;
  } finally {
    if (!senyap) sedangMuatPesan.value = false;
  }
};

const mulaiDenganPengguna = () => {
  if (!pilihPenggunaBaru.value) return;
  const id = Number(pilihPenggunaBaru.value);
  pilihPenggunaBaru.value = '';
  bukaObrolan(id);
};

const kirim = async () => {
  if (!lawanAktif.value) return;
  const isi = draf.value.trim();
  if (!isi || sedangKirim.value) return;
  sedangKirim.value = true;
  galat.value = '';
  try {
    const baru = await kirimPesan(lawanAktif.value.id, isi);
    daftarPesan.value.push(baru);
    draf.value = '';
    await gulirKeBawah();
    await muatPercakapan();
  } catch (err) {
    galat.value = err.message;
  } finally {
    sedangKirim.value = false;
  }
};

onMounted(async () => {
  await Promise.all([
    muatPercakapan(),
    ambilDaftarPenggunaChat()
      .then((d) => (daftarPengguna.value = d))
      .catch(() => {}),
  ]);

  if (route.query.dengan) {
    await bukaObrolan(route.query.dengan);
  }

  timerPolling = setInterval(() => {
    muatPercakapan();
    if (lawanAktif.value) {
      bukaObrolan(lawanAktif.value.id, true);
    }
  }, 4000);
});

watch(
  () => route.query.dengan,
  (id) => {
    if (id && Number(id) !== lawanAktif.value?.id) {
      bukaObrolan(id);
    }
  }
);

onUnmounted(() => {
  if (timerPolling) clearInterval(timerPolling);
});
</script>

<template>
  <div class="chat-page">
    <div class="container">
      <div class="page-header">
        <div>
          <span class="eyebrow">PESAN LANGSUNG</span>
          <h1>Chat Pengguna</h1>
        </div>
        <p class="redup">Tanyakan kondisi buku atau atur lokasi serah terima langsung.</p>
      </div>

      <p v-if="galat" class="pesan-galat" role="alert">{{ galat }}</p>

      <div class="chat-layout">
        <aside class="sidebar">
          <div class="obrolan-baru">
            <label for="cari-pengguna">Mulai obrolan baru</label>
            <input
              id="cari-pengguna"
              v-model="cariPengguna"
              type="text"
              placeholder="Cari nama atau kota..."
            />
            <div class="baris-pilih">
              <select v-model="pilihPenggunaBaru" aria-label="Pilih pengguna">
                <option value="">Pilih pengguna...</option>
                <option v-for="u in penggunaTersaring" :key="u.id" :value="u.id">
                  {{ u.nama }}{{ u.kota ? ` (${u.kota})` : '' }}
                </option>
              </select>
              <button
                type="button"
                class="btn-utama"
                :disabled="!pilihPenggunaBaru"
                @click="mulaiDenganPengguna"
              >
                Buka
              </button>
            </div>
          </div>

          <div class="daftar-percakapan">
            <h2>Percakapan</h2>
            <p v-if="sedangMuatList" class="redup kosong">Memuat percakapan...</p>
            <p v-else-if="!percakapan.length" class="redup kosong">
              Belum ada percakapan. Pilih pengguna di atas atau klik "Chat Penjual" di katalog.
            </p>
            <ul v-else>
              <li
                v-for="p in percakapan"
                :key="p.lawan_id"
                class="item-percakapan"
                :class="{ aktif: lawanAktif?.id === p.lawan_id }"
                @click="bukaObrolan(p.lawan_id)"
              >
                <div class="item-atas">
                  <strong>{{ p.lawan_nama }}</strong>
                  <span class="waktu">{{ formatTanggalRingkas(p.waktu_terakhir) }}</span>
                </div>
                <div class="item-bawah">
                  <span class="cuplikan">
                    {{ p.dikirim_saya ? 'Kamu: ' : '' }}{{ p.pesan_terakhir }}
                  </span>
                  <span v-if="p.belum_dibaca > 0" class="badge-belum">{{ p.belum_dibaca }}</span>
                </div>
              </li>
            </ul>
          </div>
        </aside>

        <section class="ruang-chat">
          <template v-if="lawanAktif">
            <header class="header-lawan">
              <strong>{{ lawanAktif.nama }}</strong>
              <span class="redup">
                {{ lawanAktif.kota || 'Lokasi belum diisi' }}
                <template v-if="!lawanAktif.aktif"> · Akun nonaktif</template>
              </span>
            </header>

            <div ref="wadahPesan" class="area-pesan">
              <p v-if="sedangMuatPesan" class="redup tengah">Memuat pesan...</p>
              <p v-else-if="!daftarPesan.length" class="redup tengah">
                Belum ada pesan. Mulai percakapan sekarang!
              </p>
              <div
                v-for="m in daftarPesan"
                :key="m.id"
                class="balon-baris"
                :class="{ saya: m.pengirim_id === penggunaSaatIni?.id }"
              >
                <div class="balon">
                  <p>{{ m.isi }}</p>
                  <small>{{ formatWaktu(m.dibuat_pada) }}</small>
                </div>
              </div>
            </div>

            <form class="form-kirim" @submit.prevent="kirim">
              <input
                v-model="draf"
                type="text"
                maxlength="2000"
                :disabled="!lawanAktif.aktif || sedangKirim"
                :placeholder="lawanAktif.aktif ? 'Tulis pesan...' : 'Akun penerima tidak aktif'"
              />
              <button
                type="submit"
                class="btn-utama"
                :disabled="!lawanAktif.aktif || !draf.trim() || sedangKirim"
              >
                {{ sedangKirim ? 'Mengirim...' : 'Kirim' }}
              </button>
            </form>
          </template>

          <div v-else class="belum-dipilih">
            <p class="redup">Pilih percakapan di sebelah kiri atau mulai obrolan baru.</p>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped>
.container { max-width: 1160px; margin: 0 auto; padding: 32px 20px 64px; }
.page-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
.eyebrow { display: block; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.14em; color: #a95530; margin-bottom: 4px; }
.page-header h1 { margin: 0; font-size: 1.65rem; }
.redup { color: #6b5e53; font-size: 0.86rem; }
.pesan-galat { background: #fbe9e4; color: #8a2f18; border: 1px solid #ecc6bc; padding: 10px 14px; border-radius: 10px; font-size: 0.86rem; margin-bottom: 16px; }

.chat-layout {
  display: grid;
  grid-template-columns: 320px minmax(0, 1fr);
  gap: 18px;
  min-height: 540px;
}

.sidebar, .ruang-chat {
  background: #fffdf9;
  border: 1px solid #e6dccb;
  border-radius: 14px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.obrolan-baru {
  padding: 14px;
  border-bottom: 1px solid #eee6d9;
  display: grid;
  gap: 8px;
}
.obrolan-baru label { font-size: 0.78rem; font-weight: 700; color: #6b5e53; text-transform: uppercase; letter-spacing: 0.06em; }
.obrolan-baru input, .obrolan-baru select, .form-kirim input {
  padding: 9px 11px;
  border: 1px solid #dfd3c0;
  border-radius: 8px;
  font: inherit;
  font-size: 0.86rem;
  background: #fff;
}
.baris-pilih { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 8px; }

.daftar-percakapan { flex: 1; overflow-y: auto; }
.daftar-percakapan h2 { margin: 0; padding: 12px 14px 6px; font-size: 0.8rem; text-transform: uppercase; letter-spacing: 0.06em; color: #6b5e53; }
.daftar-percakapan ul { list-style: none; margin: 0; padding: 0; }
.kosong { padding: 12px 14px; margin: 0; }

.item-percakapan {
  padding: 12px 14px;
  border-top: 1px solid #f2ebe0;
  cursor: pointer;
  display: grid;
  gap: 4px;
  transition: background 0.15s ease;
}
.item-percakapan:hover { background: #faf4ec; }
.item-percakapan.aktif { background: #f8ede6; border-left: 3px solid #a95530; }
.item-atas, .item-bawah { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.item-atas strong { font-size: 0.9rem; color: #241e1a; }
.waktu { font-size: 0.72rem; color: #8c7f73; white-space: nowrap; }
.cuplikan { font-size: 0.8rem; color: #6b5e53; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.badge-belum {
  background: #a95530;
  color: #fffdf9;
  border-radius: 999px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  font-size: 0.72rem;
  font-weight: 700;
  display: inline-grid;
  place-items: center;
}

.header-lawan {
  padding: 14px 18px;
  border-bottom: 1px solid #eee6d9;
  display: grid;
  gap: 2px;
}
.header-lawan strong { font-size: 1rem; }

.area-pesan {
  flex: 1;
  padding: 16px 18px;
  overflow-y: auto;
  max-height: 420px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  background: #fbf7f1;
}
.tengah { text-align: center; margin: auto 0; }

.balon-baris { display: flex; justify-content: flex-start; }
.balon-baris.saya { justify-content: flex-end; }
.balon {
  max-width: min(76%, 460px);
  padding: 9px 13px;
  border-radius: 12px 12px 12px 4px;
  background: #fff;
  border: 1px solid #e6dccb;
  font-size: 0.88rem;
  line-height: 1.45;
  overflow-wrap: anywhere;
}
.balon-baris.saya .balon {
  background: #a95530;
  border-color: #a95530;
  color: #fffdf9;
  border-radius: 12px 12px 4px 12px;
}
.balon p { margin: 0 0 3px; white-space: pre-wrap; }
.balon small { display: block; text-align: right; font-size: 0.68rem; opacity: 0.72; }

.form-kirim {
  padding: 12px 14px;
  border-top: 1px solid #eee6d9;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
}

.belum-dipilih { flex: 1; display: grid; place-items: center; padding: 24px; text-align: center; }

.btn-utama {
  background: #a95530;
  color: #fffdf9;
  border: 0;
  border-radius: 8px;
  padding: 9px 16px;
  font: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  cursor: pointer;
}
.btn-utama:disabled { opacity: 0.5; cursor: not-allowed; }

@media (max-width: 820px) {
  .chat-layout { grid-template-columns: minmax(0, 1fr); }
  .area-pesan { max-height: 360px; }
}
</style>

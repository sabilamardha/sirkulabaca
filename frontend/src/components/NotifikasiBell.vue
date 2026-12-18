<script setup>
import { ref, onMounted, onUnmounted } from 'vue';
import { useRouter } from 'vue-router';
import {
  ambilNotifikasi,
  ambilJumlahBelumDibaca,
  tandaiSudahDibaca,
  tandaiSemuaSudahDibaca
} from '../api/notifikasi.js';

const router = useRouter();

const wrapperRef = ref(null);
const tombolRef = ref(null);
const panelRef = ref(null);

const terbuka = ref(false);
const daftar = ref([]);
const jumlah = ref(0);
const memuat = ref(false);
const sedangMemproses = ref(false);
const pesanError = ref('');
const gayaPanel = ref({});

let intervalPembaruan = null;

const formatWaktu = (waktu) => {
  if (!waktu) return '';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(waktu));
};

const hitungPosisiPanel = () => {
  const tombolEl = tombolRef.value;
  if (!tombolEl) return;

  const rect = tombolEl.getBoundingClientRect();
  const margin = 12;
  const lebarPanel = Math.min(370, window.innerWidth - margin * 2);

  // Ratakan sisi kanan panel dengan sisi kanan tombol, lalu kunci di dalam viewport
  const left = Math.max(
    margin,
    Math.min(rect.right - lebarPanel, window.innerWidth - lebarPanel - margin)
  );

  gayaPanel.value = {
    position: 'fixed',
    top: `${rect.bottom + 10}px`,
    left: `${left}px`,
    width: `${lebarPanel}px`,
    right: 'auto'
  };
};

const perbaruiJumlah = async () => {
  try {
    const hasil = await ambilJumlahBelumDibaca();
    jumlah.value = hasil.data?.jumlah ?? 0;
  } catch (err) {
    console.error('Gagal memperbarui jumlah notifikasi:', err);
  }
};

const muatNotifikasi = async () => {
  memuat.value = true;
  pesanError.value = '';

  try {
    const hasil = await ambilNotifikasi();
    daftar.value = hasil.data ?? [];
    await perbaruiJumlah();
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    memuat.value = false;
  }
};

const bukaPanel = async () => {
  terbuka.value = !terbuka.value;
  if (terbuka.value) {
    hitungPosisiPanel();
    await muatNotifikasi();
  }
};

const bacaSemua = async () => {
  if (sedangMemproses.value || jumlah.value === 0) return;

  sedangMemproses.value = true;
  try {
    await tandaiSemuaSudahDibaca();
    daftar.value = daftar.value.map((item) => ({
      ...item,
      dibaca: true
    }));
    jumlah.value = 0;
  } catch (err) {
    pesanError.value = err.message;
  } finally {
    sedangMemproses.value = false;
  }
};

const bukaNotifikasi = async (item) => {
  try {
    if (!item.dibaca) {
      await tandaiSudahDibaca(item.id);
      item.dibaca = true;
      jumlah.value = Math.max(0, jumlah.value - 1);
    }

    terbuka.value = false;

    if (item.tautan) {
      await router.push(item.tautan);
    }
  } catch (err) {
    pesanError.value = err.message;
  }
};

const perbaruiSaatAktif = () => {
  if (!document.hidden) perbaruiJumlah();
};

const tanganiKlikLuar = (event) => {
  if (!terbuka.value) return;
  const target = event.target;
  const diDalamWrapper = wrapperRef.value?.contains(target);
  const diDalamPanel = panelRef.value?.contains(target);

  if (!diDalamWrapper && !diDalamPanel) {
    terbuka.value = false;
  }
};

const tanganiResizeAtauScroll = () => {
  if (terbuka.value) hitungPosisiPanel();
};

onMounted(() => {
  perbaruiJumlah();
  intervalPembaruan = window.setInterval(perbaruiJumlah, 30000);
  document.addEventListener('visibilitychange', perbaruiSaatAktif);
  document.addEventListener('click', tanganiKlikLuar);
  window.addEventListener('resize', tanganiResizeAtauScroll);
  window.addEventListener('scroll', tanganiResizeAtauScroll, true);
});

onUnmounted(() => {
  if (intervalPembaruan) window.clearInterval(intervalPembaruan);
  document.removeEventListener('visibilitychange', perbaruiSaatAktif);
  document.removeEventListener('click', tanganiKlikLuar);
  window.removeEventListener('resize', tanganiResizeAtauScroll);
  window.removeEventListener('scroll', tanganiResizeAtauScroll, true);
});
</script>

<template>
  <div ref="wrapperRef" class="notifikasi-wrapper">
    <button
      ref="tombolRef"
      type="button"
      class="notifikasi-tombol"
      aria-label="Buka notifikasi"
      :aria-expanded="terbuka"
      @click="bukaPanel"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span v-if="jumlah > 0" class="notifikasi-badge">
        {{ jumlah > 99 ? '99+' : jumlah }}
      </span>
    </button>

    <Teleport to="body">
      <section
        v-if="terbuka"
        ref="panelRef"
        class="notifikasi-panel"
        :style="gayaPanel"
      >
        <div class="notifikasi-header">
          <strong>Notifikasi</strong>
          <button
            type="button"
            class="notifikasi-baca-semua"
            :disabled="sedangMemproses || jumlah === 0"
            @click="bacaSemua"
          >
            Tandai semua dibaca
          </button>
        </div>

        <p v-if="pesanError" class="notifikasi-error">
          {{ pesanError }}
        </p>

        <div v-if="memuat" class="notifikasi-kosong">
          Memuat notifikasi...
        </div>

        <div v-else-if="daftar.length === 0" class="notifikasi-kosong">
          Belum ada notifikasi.
        </div>

        <div v-else class="notifikasi-daftar">
          <button
            v-for="item in daftar"
            :key="item.id"
            type="button"
            class="notifikasi-item"
            :class="{ 'belum-dibaca': !item.dibaca }"
            @click="bukaNotifikasi(item)"
          >
            <span class="notifikasi-titik" v-if="!item.dibaca"></span>
            <span class="notifikasi-isi">
              <strong>{{ item.judul }}</strong>
              <span>{{ item.pesan }}</span>
              <small>{{ formatWaktu(item.dibuat_pada) }}</small>
            </span>
          </button>
        </div>
      </section>
    </Teleport>
  </div>
</template>

<style scoped>
.notifikasi-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.notifikasi-tombol {
  position: relative;
  width: 38px;
  height: 38px;
  display: grid;
  place-items: center;
  border: 1px solid #e6dccb;
  border-radius: 10px;
  background: #fffdf9;
  color: #493a30;
  cursor: pointer;
}

.notifikasi-tombol:hover {
  background: #f8ede6;
}

.notifikasi-tombol svg {
  width: 21px;
  height: 21px;
}

.notifikasi-badge {
  position: absolute;
  top: -7px;
  right: -7px;
  min-width: 19px;
  height: 19px;
  padding: 0 4px;
  display: grid;
  place-items: center;
  border-radius: 999px;
  background: #c86d44;
  color: white;
  font-size: 0.68rem;
  font-weight: 700;
}

.notifikasi-panel {
  z-index: 9999;
  max-height: 440px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid #e6dccb;
  border-radius: 13px;
  background: #fffdf9;
  box-shadow: 0 12px 35px rgba(36, 30, 26, 0.15);
}

.notifikasi-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 15px;
  border-bottom: 1px solid #eee5d9;
  color: #241e1a;
}

.notifikasi-baca-semua {
  border: 0;
  background: transparent;
  color: #a95530;
  font: inherit;
  font-size: 0.76rem;
  cursor: pointer;
}

.notifikasi-baca-semua:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.notifikasi-daftar {
  overflow-y: auto;
  overflow-x: hidden;
}

.notifikasi-item {
  position: relative;
  width: 100%;
  display: flex;
  gap: 10px;
  padding: 13px 15px;
  border: 0;
  border-bottom: 1px solid #f0e9df;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.notifikasi-item:hover {
  background: #faf4ed;
}

.notifikasi-item.belum-dibaca {
  background: #fff6ef;
}

.notifikasi-titik {
  flex: 0 0 8px;
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: #c86d44;
}

.notifikasi-isi {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 5px;
  color: #493a30;
  overflow-wrap: anywhere;
}

.notifikasi-isi strong {
  font-size: 0.86rem;
}

.notifikasi-isi span {
  font-size: 0.8rem;
  line-height: 1.45;
}

.notifikasi-isi small {
  color: #89796c;
  font-size: 0.7rem;
}

.notifikasi-kosong,
.notifikasi-error {
  padding: 22px 15px;
  color: #89796c;
  font-size: 0.84rem;
  text-align: center;
}

.notifikasi-error {
  color: #b42318;
}
</style>
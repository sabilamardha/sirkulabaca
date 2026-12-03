<script setup>
const props = defineProps({
  filter: {
    type: Object,
    required: true,
  },
  daftarKategori: {
    type: Array,
    default: () => [],
  },
  daftarKondisi: {
    type: Array,
    default: () => [],
  },
  daftarLokasi: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['update:filter', 'reset']);

const setNilai = (kunci, nilai) => {
  emit('update:filter', {
    ...props.filter,
    [kunci]: nilai,
  });
};
</script>

<template>
  <aside class="filter-panel">
    <div class="filter-head">
      <h2>Filter Buku</h2>
      <button type="button" class="btn-reset" @click="$emit('reset')">Reset</button>
    </div>

    <div class="filter-group">
      <label for="filter-q">Judul atau Penulis</label>
      <input
        id="filter-q"
        type="search"
        :value="filter.q"
        placeholder="Ketik judul atau penulis..."
        @input="setNilai('q', $event.target.value)"
      />
    </div>

    <div class="filter-group">
      <label for="filter-kategori">Kategori</label>
      <select
        id="filter-kategori"
        :value="filter.kategori"
        @change="setNilai('kategori', $event.target.value)"
      >
        <option value="">Semua Kategori</option>
        <option v-for="kat in daftarKategori" :key="kat" :value="kat">
          {{ kat }}
        </option>
      </select>
    </div>

    <div class="filter-group">
      <label for="filter-harga">Batas Harga</label>
      <select
        id="filter-harga"
        :value="filter.hargaMaks"
        @change="setNilai('hargaMaks', $event.target.value)"
      >
        <option value="">Semua Harga</option>
        <option value="0">Gratis / Donasi</option>
        <option value="40000">Hingga Rp40.000</option>
        <option value="60000">Hingga Rp60.000</option>
        <option value="100000">Hingga Rp100.000</option>
      </select>
    </div>

    <div class="filter-group">
      <label for="filter-kondisi">Kondisi Buku</label>
      <select
        id="filter-kondisi"
        :value="filter.kondisi"
        @change="setNilai('kondisi', $event.target.value)"
      >
        <option value="">Semua Kondisi</option>
        <option v-for="kond in daftarKondisi" :key="kond" :value="kond">
          {{ kond }}
        </option>
      </select>
    </div>

    <div class="filter-group">
      <label for="filter-lokasi">Lokasi</label>
      <select
        id="filter-lokasi"
        :value="filter.lokasi"
        @change="setNilai('lokasi', $event.target.value)"
      >
        <option value="">Semua Lokasi</option>
        <option v-for="lok in daftarLokasi" :key="lok" :value="lok">
          {{ lok }}
        </option>
      </select>
    </div>
  </aside>
</template>

<style scoped>
.filter-panel {
  background: #fffdf9;
  border: 1px solid #e6dccb;
  border-radius: 16px;
  padding: 20px;
  display: grid;
  gap: 16px;
  align-content: start;
  box-shadow: 0 8px 24px rgba(36, 30, 26, 0.05);
}

.filter-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-head h2 {
  margin: 0;
  font-size: 1.15rem;
}

.btn-reset {
  background: transparent;
  border: 1px solid #e6dccb;
  color: #8a5a3c;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}

.filter-group {
  display: grid;
  gap: 6px;
}

.filter-group label {
  font-size: 0.85rem;
  font-weight: 600;
  color: #241e1a;
}

.filter-group input,
.filter-group select {
  width: 100%;
  padding: 9px 12px;
  border-radius: 10px;
  border: 1px solid #dfd3c0;
  background: #faf6f0;
  color: #241e1a;
  font-size: 0.9rem;
}
</style>
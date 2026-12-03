<script setup>
defineProps({
  buku: { type: Object, required: true },
});
defineEmits(['pilih']);

const formatRupiah = (angka) =>
  Number(angka)
    ? new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        maximumFractionDigits: 0,
      }).format(angka)
    : 'Gratis / Donasi';
</script>

<template>
  <button type="button" class="kartu-buku" @click="$emit('pilih', buku)">
    <span class="foto">
      <img :src="buku.foto" :alt="buku.judul" loading="lazy" />
      <span class="kondisi">{{ buku.kondisi }}</span>
    </span>
    <span class="info">
      <span class="judul">{{ buku.judul }}</span>
      <span class="harga">{{ formatRupiah(buku.harga) }}</span>
      <span class="penjual">{{ buku.penjual }} · {{ buku.lokasi }}</span>
    </span>
  </button>
</template>

<style scoped>
.kartu-buku {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 240px;
  padding: 0;
  overflow: hidden;
  text-align: left;
  font: inherit;
  color: inherit;
  background: #fffdf9;
  border: 1px solid #e6dccb;
  border-radius: 12px;
  cursor: pointer;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}
.kartu-buku:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 24px rgba(36, 30, 26, 0.1);
}
.foto {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  background: #f3ece1;
}
.foto img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.kondisi {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 3px 8px;
  border-radius: 999px;
  background: rgba(255, 253, 249, 0.94);
  font-size: 0.68rem;
  font-weight: 600;
  color: #241e1a;
}
.info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px;
}
.judul {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-height: 2.6em;
  font-size: 0.86rem;
  font-weight: 600;
  line-height: 1.3;
}
.harga {
  font-size: 0.92rem;
  font-weight: 700;
  color: #a95530;
}
.penjual {
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 0.74rem;
  color: #6b5e53;
}
</style>

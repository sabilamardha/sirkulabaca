<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const props = defineProps({
  points: { type: Array, default: () => [] },
  fokusId: { type: Number, default: null },
});

const wadahPeta = ref(null);
let map = null;
let layerGroup = null;
const markerMap = new Map();

// Escape teks agar popup aman dari XSS
const escapeHtml = (teks) =>
  String(teks ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const ikonPin = L.divIcon({
  className: 'pin-book-point',
  html: `<svg width="28" height="36" viewBox="0 0 28 36" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <path d="M14 0C6.3 0 0 6.2 0 13.8C0 24.2 14 36 14 36C14 36 28 24.2 28 13.8C28 6.2 21.7 0 14 0Z" fill="#a95530"/>
    <circle cx="14" cy="13.5" r="6" fill="#fffdf9"/>
  </svg>`,
  iconSize: [28, 36],
  iconAnchor: [14, 36],
  popupAnchor: [0, -34],
});

const punyaKoordinat = (p) =>
  Number.isFinite(Number(p.latitude)) &&
  Number.isFinite(Number(p.longitude)) &&
  p.latitude !== null &&
  p.longitude !== null;

const buatIsiPopup = (p) => {
  const urlMaps = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.alamat)}`;
  const layanan = Array.isArray(p.layanan) ? p.layanan.map(escapeHtml).join(', ') : '';
  return `
    <div style="min-width:190px;font-family:inherit;line-height:1.45;">
      <strong style="display:block;color:#a95530;font-size:0.95rem;margin-bottom:2px;">${escapeHtml(p.nama)}</strong>
      <div style="font-size:0.8rem;color:#241e1a;">${escapeHtml(p.alamat)}</div>
      ${p.jamBuka ? `<div style="font-size:0.78rem;color:#6b5e53;margin-top:4px;">Jam: ${escapeHtml(p.jamBuka)}</div>` : ''}
      ${layanan ? `<div style="font-size:0.76rem;color:#6b5e53;margin-top:2px;">${layanan}</div>` : ''}
      <a href="${urlMaps}" target="_blank" rel="noopener noreferrer" style="display:inline-block;margin-top:8px;color:#a95530;font-weight:600;font-size:0.78rem;text-decoration:none;">Buka di Google Maps →</a>
    </div>
  `;
};

const renderMarker = () => {
  if (!map || !layerGroup) return;
  layerGroup.clearLayers();
  markerMap.clear();

  const valid = props.points.filter(punyaKoordinat);
  const batas = [];

  for (const p of valid) {
    const lat = Number(p.latitude);
    const lng = Number(p.longitude);
    const marker = L.marker([lat, lng], { icon: ikonPin })
      .bindPopup(buatIsiPopup(p))
      .addTo(layerGroup);
    markerMap.set(p.id, marker);
    batas.push([lat, lng]);
  }

  if (batas.length === 1) {
    map.setView(batas[0], 14);
  } else if (batas.length > 1) {
    map.fitBounds(batas, { padding: [40, 40], maxZoom: 14 });
  } else {
    // Pusat default: Sumatera Barat
    map.setView([-0.55, 100.45], 9);
  }
};

const fokusKeTitik = (id) => {
  if (!map || id === null || id === undefined) return;
  const marker = markerMap.get(id);
  if (!marker) return;
  map.flyTo(marker.getLatLng(), 15, { duration: 0.6 });
  marker.openPopup();
};

onMounted(() => {
  map = L.map(wadahPeta.value, { scrollWheelZoom: false }).setView([-0.55, 100.45], 9);

  const esriLayer = L.tileLayer(
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 19,
    }
  );

  const cartoFallback = L.tileLayer(
    'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
    {
      subdomains: 'abcd',
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions" target="_blank" rel="noopener noreferrer">CARTO</a>',
      maxZoom: 20,
    }
  );

  let fallbackAktif = false;
  esriLayer.on('tileerror', () => {
    if (!fallbackAktif && map) {
      fallbackAktif = true;
      map.removeLayer(esriLayer);
      cartoFallback.addTo(map);
    }
  });

  esriLayer.addTo(map);
  layerGroup = L.layerGroup().addTo(map);
  renderMarker();
});

watch(() => props.points, renderMarker, { deep: true });
watch(() => props.fokusId, fokusKeTitik);

onBeforeUnmount(() => {
  if (map) {
    map.remove();
    map = null;
  }
});
</script>

<template>
  <div class="peta-bungkus">
    <div ref="wadahPeta" class="peta-kanvas" aria-label="Peta interaktif Book Point"></div>
  </div>
</template>

<style scoped>
.peta-bungkus {
  margin-bottom: 24px;
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--garis, #e6dccb);
  box-shadow: 0 8px 22px rgba(36, 30, 26, 0.05);
  background: #f3ece1;
}

.peta-kanvas {
  width: 100%;
  height: 360px;
  z-index: 1;
}

:deep(.pin-book-point) {
  background: transparent;
  border: 0;
}

@media (max-width: 640px) {
  .peta-kanvas {
    height: 280px;
  }
}
</style>
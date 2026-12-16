import { http } from './http.js';
import fotoRakAsli from '../assets/rak-buku.jpg';

const petakanBuku = (b) => ({ ...b, foto: b.foto_url || fotoRakAsli });

const rupiah = (angka) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(angka);

// Teks harga sesuai jenis layanan buku
export const labelHarga = (b) => {
  if (b.tipe === 'jual') return rupiah(b.harga);
  if (b.tipe === 'tukar') return 'Untuk Ditukar';
  return 'Gratis (Donasi)';
};

const susunQuery = (params = {}) => {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== '' && v !== null && v !== undefined) q.set(k, v);
  }
  const teks = q.toString();
  return teks ? `?${teks}` : '';
};

export async function ambilBuku(params) {
  const hasil = await http(`/api/buku${susunQuery(params)}`);
  return { ...hasil, data: hasil.data.map(petakanBuku) };
}

export const ambilOpsi = () => http('/api/buku/opsi');
export const ambilKategori = async () => (await http('/api/kategori')).data;
export const bukuSaya = async () => (await http('/api/buku/saya')).data.map(petakanBuku);
export const tambahBuku = (formData) => http('/api/buku', { method: 'POST', body: formData });
export const hapusBuku = (id) => http(`/api/buku/${id}`, { method: 'DELETE' });
export const ubahBuku = (id, formData) =>
  http(`/api/buku/${id}`, { method: 'PATCH', body: formData });

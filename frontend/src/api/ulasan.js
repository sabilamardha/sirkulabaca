import { http } from './http.js';

// Mengambil ringkasan rating dan daftar ulasan pengguna
export const ambilUlasanPengguna = (id) =>
  http(`/api/ulasan/pengguna/${id}`);

// Mengirim ulasan untuk transaksi yang sudah selesai
export const kirimUlasanTransaksi = (id, data) =>
  http('/api/ulasan', {
    method: 'POST',
    body: { transaksi_id: id, ...data },
  });

// Mengirim ulasan untuk pertukaran yang sudah selesai
export const kirimUlasanPertukaran = (id, data) =>
  http('/api/ulasan', {
    method: 'POST',
    body: { pertukaran_id: id, ...data },
  });

// Mengirim ulasan untuk donasi yang sudah selesai
export const kirimUlasanDonasi = (id, data) =>
  http('/api/ulasan', {
    method: 'POST',
    body: { permintaan_donasi_id: id, ...data },
  });
// Mengambil aktivitas selesai yang belum diberi ulasan
export const ambilUlasanBelum = () =>
  http('/api/ulasan/belum');

import { http } from './http.js';

// Mengambil maksimal 50 notifikasi terbaru
export const ambilNotifikasi = () => http('/api/notifikasi');

// Mengambil jumlah notifikasi yang belum dibaca
export const ambilJumlahBelumDibaca = () => http('/api/notifikasi/belum-dibaca');

// Menandai satu notifikasi sebagai sudah dibaca
export const tandaiSudahDibaca = (id) =>
  http(`/api/notifikasi/${id}/baca`, { method: 'PATCH' });

// Menandai seluruh notifikasi sebagai sudah dibaca
export const tandaiSemuaSudahDibaca = () =>
  http('/api/notifikasi/baca-semua', { method: 'PATCH' });

import { http } from './http.js';
import fotoRakAsli from '../assets/rak-buku.jpg';

export async function bukuUntukVerifikasi(verifikasi = 'menunggu') {
  const { data } = await http(`/api/admin/buku?verifikasi=${verifikasi}`);
  return data.map((b) => ({ ...b, foto: b.foto_url || fotoRakAsli }));
}

export const verifikasiBuku = (id, status) =>
  http(`/api/buku/${id}/verifikasi`, { method: 'PATCH', body: { status } });

export const ambilStatistikAdmin = () => http('/api/admin/statistik');
export const ambilPengguna = async () => (await http('/api/admin/pengguna')).data;
export const ubahStatusPengguna = (id, aktif) =>
  http(`/api/admin/pengguna/${id}/status`, { method: 'PATCH', body: { aktif } });

export const tambahBookPoint = (data) => http('/api/admin/book-point', { method: 'POST', body: data });
export const ubahBookPoint = (id, data) => http(`/api/admin/book-point/${id}`, { method: 'PUT', body: data });
export const hapusBookPoint = (id) => http(`/api/admin/book-point/${id}`, { method: 'DELETE' });

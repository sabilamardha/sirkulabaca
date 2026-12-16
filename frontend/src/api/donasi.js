import { http } from './http.js';

export const ambilStatistikDonasi = () => http('/api/donasi/statistik');
export const mintaDonasi = (data) => http('/api/donasi', { method: 'POST', body: data });
export const donasiSaya = () => http('/api/donasi/saya');

// aksi: 'setujui' | 'tolak' | 'batal' | 'selesai'
export const ubahDonasi = (id, aksi) => http(`/api/donasi/${id}/${aksi}`, { method: 'PATCH' });

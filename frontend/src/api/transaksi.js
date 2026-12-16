import { http } from './http.js';

export const ajukanBeli = (data) => http('/api/transaksi', { method: 'POST', body: data });
export const transaksiSaya = () => http('/api/transaksi/saya');

// aksi: 'setujui' | 'tolak' | 'batal' | 'selesai'
export const ubahTransaksi = (id, aksi) => http(`/api/transaksi/${id}/${aksi}`, { method: 'PATCH' });

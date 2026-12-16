import { http } from './http.js';

export const statusPembayaranOnline = () => http('/api/pembayaran/status');
export const buatPembayaranSnap = async (transaksiId) =>
  (await http(`/api/pembayaran/${transaksiId}/snap`, { method: 'POST' })).data;

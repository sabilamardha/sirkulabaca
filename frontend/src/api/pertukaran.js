import { http } from './http.js';

export const ajukanTukar = (data) => http('/api/pertukaran', { method: 'POST', body: data });
export const pertukaranSaya = () => http('/api/pertukaran/saya');

// aksi: 'setujui' | 'tolak' | 'batal' | 'selesai'
export const ubahPertukaran = (id, aksi) => http(`/api/pertukaran/${id}/${aksi}`, { method: 'PATCH' });

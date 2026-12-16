import { http } from './http.js';

export const ambilRingkasan = () => http('/api/dashboard/ringkasan');
export const ubahProfil = (data) => http('/api/auth/profil', { method: 'PATCH', body: data });
export const gantiPassword = (data) => http('/api/auth/password', { method: 'PATCH', body: data });

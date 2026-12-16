import { reactive, computed } from 'vue';
import { http } from '../api/http.js';

// State login yang dipakai bersama oleh semua halaman
const state = reactive({ pengguna: null, siap: false });

export const sudahLogin = computed(() => state.pengguna !== null);
export const penggunaSaatIni = computed(() => state.pengguna);
export const adalahAdmin = computed(() => state.pengguna?.peran === 'admin');

// Dipanggil sekali saat aplikasi dibuka: cek cookie HttpOnly masih berlaku atau tidak
export async function pulihkanSesi() {
  try {
    const { pengguna } = await http('/api/auth/me');
    state.pengguna = pengguna;
  } catch {
    state.pengguna = null;
  }
  state.siap = true;
}

export async function login(email, password) {
  const { pengguna } = await http('/api/auth/login', { method: 'POST', body: { email, password } });
  state.pengguna = pengguna;
}

export async function daftar(data) {
  const { pengguna } = await http('/api/auth/register', { method: 'POST', body: data });
  state.pengguna = pengguna;
}

// Ambil data terbaru (mis. poin yang baru bertambah) tanpa perlu login ulang
export async function segarkanPengguna() {
  if (!state.pengguna) return;
  try {
    const { pengguna } = await http('/api/auth/me');
    state.pengguna = pengguna;
  } catch (err) {
    if (err.status === 401 || err.status === 403) state.pengguna = null;
  }
}

export function perbaruiPengguna(pengguna) {
  state.pengguna = pengguna;
}

export async function logout() {
  try {
    await http('/api/auth/logout', { method: 'POST' });
  } catch {
    // tetap bersihkan state lokal bila koneksi terputus
  }
  state.pengguna = null;
}

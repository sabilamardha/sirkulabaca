import { reactive, computed } from 'vue';
import { http, simpanToken, hapusToken, ambilToken } from '../api/http.js';

// State login yang dipakai bersama oleh semua halaman
const state = reactive({ pengguna: null, siap: false });

export const sudahLogin = computed(() => state.pengguna !== null);
export const penggunaSaatIni = computed(() => state.pengguna);
export const adalahAdmin = computed(() => state.pengguna?.peran === 'admin');

// Dipanggil sekali saat aplikasi dibuka: cek token lama masih berlaku atau tidak
export async function pulihkanSesi() {
  if (ambilToken()) {
    try {
      const { pengguna } = await http('/api/auth/me');
      state.pengguna = pengguna;
    } catch {
      hapusToken();
    }
  }
  state.siap = true;
}

export async function login(email, password) {
  const { token, pengguna } = await http('/api/auth/login', { method: 'POST', body: { email, password } });
  simpanToken(token);
  state.pengguna = pengguna;
}

export async function daftar(data) {
  const { token, pengguna } = await http('/api/auth/register', { method: 'POST', body: data });
  simpanToken(token);
  state.pengguna = pengguna;
}

// Ambil data terbaru (mis. poin yang baru bertambah) tanpa perlu login ulang
export async function segarkanPengguna() {
  if (!state.pengguna) return;
  try {
    const { pengguna } = await http('/api/auth/me');
    state.pengguna = pengguna;
  } catch (err) {
    if (err.status === 401) logout(); // sesi sudah habis
  }
}

export function perbaruiPengguna(pengguna) {
  state.pengguna = pengguna;
}

export function logout() {
  hapusToken();
  state.pengguna = null;
}

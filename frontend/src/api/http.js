// Pembungkus fetch: otomatis menambah token login & mengubah error jadi Error biasa
const KUNCI_TOKEN = 'sirkulabaca_token';

export const simpanToken = (t) => localStorage.setItem(KUNCI_TOKEN, t);
export const ambilToken = () => localStorage.getItem(KUNCI_TOKEN);
export const hapusToken = () => localStorage.removeItem(KUNCI_TOKEN);

export async function http(url, { method = 'GET', body } = {}) {
  const headers = {};
  const adalahForm = body instanceof FormData;
  // FormData (upload foto) diatur browser sendiri, jangan diberi Content-Type manual
  if (body && !adalahForm) headers['Content-Type'] = 'application/json';
  const token = ambilToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let res;
  try {
    res = await fetch(url, { method, headers, body: !body ? undefined : adalahForm ? body : JSON.stringify(body) });
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Pastikan backend sudah berjalan.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.pesan ?? 'Terjadi kesalahan.');
    err.status = res.status;
    throw err;
  }
  return data;
}

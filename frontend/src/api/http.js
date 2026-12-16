// Pembungkus fetch: memakai cookie HttpOnly same-origin & mengubah error jadi Error biasa
export async function http(url, { method = 'GET', body } = {}) {
  const headers = {};
  const adalahForm = body instanceof FormData;
  // FormData (upload foto) diatur browser sendiri, jangan diberi Content-Type manual
  if (body && !adalahForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      credentials: 'same-origin',
      body: !body ? undefined : adalahForm ? body : JSON.stringify(body),
    });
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

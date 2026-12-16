import { http } from './http.js';

export const ambilDaftarPenggunaChat = async () => (await http('/api/pesan/pengguna')).data;
export const ambilPercakapan = async () => (await http('/api/pesan/percakapan')).data;
export const ambilJumlahPesanBelumDibaca = async () => (await http('/api/pesan/belum-dibaca')).data.jumlah;
export const ambilPesanDengan = async (userId) => (await http(`/api/pesan/${userId}`)).data;
export const kirimPesan = async (penerimaId, isi) =>
  (await http('/api/pesan', { method: 'POST', body: { penerima_id: penerimaId, isi } })).data;

import { http } from './http.js';

const petakan = (b) => ({ ...b, jamBuka: b.jam_buka });

export async function ambilBookPoint() {
  const { data } = await http('/api/book-point');
  return data.map(petakan);
}

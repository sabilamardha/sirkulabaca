import { pool } from "./pool.js";

// Jalankan beberapa query sebagai satu kesatuan: semua berhasil atau semua dibatalkan
export async function denganTransaksi(kerjakan) {
  const klien = await pool.connect();
  try {
    await klien.query("BEGIN");
    const hasil = await kerjakan(klien);
    await klien.query("COMMIT");
    return hasil;
  } catch (err) {
    await klien.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    klien.release();
  }
}

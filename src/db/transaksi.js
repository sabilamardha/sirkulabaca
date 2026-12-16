import { pool } from "./pool.js";

// Jalankan beberapa query sebagai satu kesatuan: semua berhasil atau semua dibatalkan
export async function denganTransaksi(kerjakan) {
  const klien = await pool.connect();
  klien._setelahCommit = [];
  try {
    await klien.query("BEGIN");
    const hasil = await kerjakan(klien);
    await klien.query("COMMIT");
    // Jalankan tugas sampingan (mis. email notifikasi) hanya setelah COMMIT sukses
    for (const tugas of klien._setelahCommit) {
      Promise.resolve()
        .then(tugas)
        .catch(() => {});
    }
    return hasil;
  } catch (err) {
    await klien.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    delete klien._setelahCommit;
    klien.release();
  }
}

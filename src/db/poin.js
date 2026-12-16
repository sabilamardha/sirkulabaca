export const BATAS_POIN_HARIAN = 50;

/**
 * Menambahkan poin dengan batas maksimal harian per pengguna (zona waktu Asia/Jakarta).
 * Jika sisa kuota harian lebih kecil dari jumlah hadiah, hanya sisa kuota yang diberikan.
 */
export async function tambahPoinDenganBatas(klien, { penggunaId, jumlah, sumber, referensiId }) {
  // Kunci baris pengguna agar dua permintaan bersamaan tidak bisa menembus batas harian
  await klien.query("SELECT id FROM pengguna WHERE id = $1 FOR UPDATE", [penggunaId]);

  const { rows } = await klien.query(
    `SELECT COALESCE(SUM(jumlah), 0)::int AS total
     FROM riwayat_poin
     WHERE pengguna_id = $1
       AND dibuat_pada >= (date_trunc('day', NOW() AT TIME ZONE 'Asia/Jakarta') AT TIME ZONE 'Asia/Jakarta')`,
    [penggunaId]
  );

  const sudahHariIni = rows[0].total;
  const sisaKuota = Math.max(0, BATAS_POIN_HARIAN - sudahHariIni);
  const diberikan = Math.min(jumlah, sisaKuota);

  if (diberikan > 0) {
    await klien.query("UPDATE pengguna SET poin = poin + $1 WHERE id = $2", [diberikan, penggunaId]);
    await klien.query(
      `INSERT INTO riwayat_poin (pengguna_id, jumlah, sumber, referensi_id)
       VALUES ($1, $2, $3, $4)`,
      [penggunaId, diberikan, sumber, referensiId]
    );
  }

  return {
    diberikan,
    terpotong: diberikan < jumlah,
    batasHarian: BATAS_POIN_HARIAN,
  };
}

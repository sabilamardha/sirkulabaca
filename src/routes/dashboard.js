import { Router } from "express";
import { pool } from "../db/pool.js";
import { wajibLogin } from "../middleware/auth.js";

const router = Router();
router.use(wajibLogin);

// GET /api/dashboard/ringkasan  -> angka-angka untuk Dashboard milik pengguna yang login
router.get("/ringkasan", async (req, res, next) => {
  try {
    const id = req.pengguna.id;

    const { rows } = await pool.query(
      `SELECT
         (SELECT poin FROM pengguna WHERE id = $1) AS poin,

         (SELECT COUNT(*) FROM buku WHERE pemilik_id = $1)::int AS buku_total,
         (SELECT COUNT(*) FROM buku WHERE pemilik_id = $1 AND status_verifikasi = 'menunggu')::int AS buku_menunggu_verifikasi,
         (SELECT COUNT(*) FROM buku WHERE pemilik_id = $1 AND status_verifikasi = 'disetujui' AND status = 'tersedia')::int AS buku_tampil,

         -- permintaan masuk yang menunggu jawabanmu
         (SELECT COUNT(*) FROM transaksi WHERE penjual_id = $1 AND status = 'menunggu')::int AS pesanan_perlu_tindakan,
         (SELECT COUNT(*) FROM pertukaran WHERE pemilik_id = $1 AND status = 'menunggu')::int AS tukar_perlu_tindakan,
         (SELECT COUNT(*) FROM permintaan_donasi d JOIN buku b ON b.id = d.buku_id
            WHERE b.pemilik_id = $1 AND d.status = 'menunggu')::int AS donasi_perlu_tindakan,

         -- aktivitas yang sudah selesai
         (SELECT COUNT(*) FROM transaksi WHERE penjual_id = $1 AND status = 'selesai')::int AS terjual,
         (SELECT COUNT(*) FROM transaksi WHERE pembeli_id = $1 AND status = 'selesai')::int AS dibeli,
         (SELECT COUNT(*) FROM pertukaran
            WHERE (peminta_id = $1 OR pemilik_id = $1) AND status = 'selesai')::int AS pertukaran_selesai,
         (SELECT COUNT(*) FROM permintaan_donasi d JOIN buku b ON b.id = d.buku_id
            WHERE b.pemilik_id = $1 AND d.status = 'selesai')::int AS donasi_disalurkan,
         (SELECT COUNT(*) FROM permintaan_donasi WHERE peminta_id = $1 AND status = 'selesai')::int AS donasi_diterima`,
      [id]
    );
    const r = rows[0];

    // Dampak: buku yang kamu lepas ke pembaca lain, dan buku bekas yang kamu terima
    r.buku_disalurkan = r.terjual + r.pertukaran_selesai + r.donasi_disalurkan;
    r.buku_diterima = r.dibeli + r.pertukaran_selesai + r.donasi_diterima;

    const aktivitas = await pool.query(
      `SELECT * FROM (
         SELECT 'jual' AS jenis, t.id, b.judul, t.status, t.dibuat_pada,
                CASE WHEN t.penjual_id = $1 THEN 'penjual' ELSE 'pembeli' END AS peran
         FROM transaksi t JOIN buku b ON b.id = t.buku_id
         WHERE t.penjual_id = $1 OR t.pembeli_id = $1
         UNION ALL
         SELECT 'tukar', t.id, b.judul, t.status, t.dibuat_pada,
                CASE WHEN t.pemilik_id = $1 THEN 'pemilik' ELSE 'peminta' END
         FROM pertukaran t JOIN buku b ON b.id = t.buku_diminta_id
         WHERE t.pemilik_id = $1 OR t.peminta_id = $1
         UNION ALL
         SELECT 'donasi', d.id, b.judul, d.status, d.dibuat_pada,
                CASE WHEN b.pemilik_id = $1 THEN 'pemilik' ELSE 'peminta' END
         FROM permintaan_donasi d JOIN buku b ON b.id = d.buku_id
         WHERE b.pemilik_id = $1 OR d.peminta_id = $1
       ) x
       ORDER BY dibuat_pada DESC LIMIT 8`,
      [id]
    );

    res.json({ ...r, aktivitas: aktivitas.rows });
  } catch (err) {
    next(err);
  }
});

export default router;

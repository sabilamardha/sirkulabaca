import { Router } from "express";
import { pool } from "../db/pool.js";

const router = Router();

// GET /api/kategori  -> daftar kategori + jumlah buku yang sedang tersedia
router.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT k.id, k.nama, k.deskripsi, k.ikon,
              COUNT(b.id) FILTER (
                WHERE b.status = 'tersedia' AND b.status_verifikasi = 'disetujui'
              )::int AS jumlah
       FROM kategori k
       LEFT JOIN buku b ON b.kategori_id = k.id
       GROUP BY k.id
       ORDER BY k.id`
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

export default router;

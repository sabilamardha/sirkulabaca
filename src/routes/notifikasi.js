import { Router } from "express";
import { pool } from "../db/pool.js";
import { wajibLogin } from "../middleware/auth.js";

const router = Router();
router.use(wajibLogin);

// GET /api/notifikasi
// Mengambil maksimal 50 notifikasi milik pengguna yang login
router.get("/", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, judul, pesan, jenis, referensi_id, tautan, dibaca, dibuat_pada
       FROM notifikasi
       WHERE pengguna_id = $1
       ORDER BY dibuat_pada DESC
       LIMIT 50`,
      [req.pengguna.id]
    );

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/notifikasi/belum-dibaca
// Mengambil jumlah notifikasi yang belum dibaca
router.get("/belum-dibaca", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS jumlah
       FROM notifikasi
       WHERE pengguna_id = $1 AND dibaca = FALSE`,
      [req.pengguna.id]
    );

    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifikasi/baca-semua
// Menandai seluruh notifikasi milik pengguna sebagai sudah dibaca
router.patch("/baca-semua", async (req, res, next) => {
  try {
    const hasil = await pool.query(
      `UPDATE notifikasi
       SET dibaca = TRUE
       WHERE pengguna_id = $1 AND dibaca = FALSE`,
      [req.pengguna.id]
    );

    res.json({
      pesan: "Semua notifikasi berhasil ditandai sudah dibaca.",
      jumlah_diperbarui: hasil.rowCount,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/notifikasi/:id/baca
// Menandai satu notifikasi milik pengguna sebagai sudah dibaca
router.patch("/:id/baca", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: { kode: "ID_TIDAK_VALID", pesan: "ID notifikasi tidak valid." },
      });
    }

    const { rows } = await pool.query(
      `UPDATE notifikasi
       SET dibaca = TRUE
       WHERE id = $1 AND pengguna_id = $2
       RETURNING id, dibaca`,
      [id, req.pengguna.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: { kode: "NOTIFIKASI_TIDAK_DITEMUKAN", pesan: "Notifikasi tidak ditemukan." },
      });
    }

    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;

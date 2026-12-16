import { Router } from "express";
import { pool } from "../db/pool.js";

const router = Router();

// GET /api/book-point?kota=Padang&layanan=Titik Tukar Buku  (publik)
router.get("/", async (req, res, next) => {
  try {
    const { kota, layanan } = req.query;
    const where = [];
    const nilai = [];

    if (typeof kota === "string" && kota) {
      nilai.push(kota);
      where.push(`kota = $${nilai.length}`);
    }
    if (typeof layanan === "string" && layanan) {
      nilai.push(layanan);
      where.push(`$${nilai.length} = ANY(layanan)`);
    }

    const { rows } = await pool.query(
      `SELECT id, nama, kota, alamat, jam_buka, layanan, latitude, longitude
       FROM book_point
       ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
       ORDER BY kota, nama`,
      nilai
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

export default router;

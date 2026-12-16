import { Router } from "express";
import rateLimit from "express-rate-limit";
import { pool } from "../db/pool.js";
import { wajibLogin } from "../middleware/auth.js";

const router = Router();
router.use(wajibLogin);

const batasKirimPesan = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: { kode: "TERLALU_BANYAK", pesan: "Terlalu banyak pesan dikirim. Tunggu sebentar." },
  },
});

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

const bacaId = (nilai) => {
  const id = Number(nilai);
  if (!Number.isInteger(id) || id < 1) throw galat(400, "ID_TIDAK_VALID", "ID pengguna tidak valid.");
  return id;
};

// GET /api/pesan/pengguna — daftar pengguna aktif lain untuk memulai obrolan baru
router.get("/pengguna", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, nama, kota
       FROM pengguna
       WHERE id <> $1 AND aktif = TRUE
       ORDER BY nama ASC`,
      [req.pengguna.id]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/pesan/belum-dibaca — total pesan masuk yang belum dibaca
router.get("/belum-dibaca", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT COUNT(*)::int AS jumlah
       FROM pesan
       WHERE penerima_id = $1 AND dibaca = FALSE`,
      [req.pengguna.id]
    );
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

// GET /api/pesan/percakapan — daftar teman ngobrol beserta pesan terakhir & jumlah belum dibaca
router.get("/percakapan", async (req, res, next) => {
  try {
    const saya = req.pengguna.id;
    const { rows } = await pool.query(
      `WITH ringkas AS (
         SELECT
           CASE WHEN pengirim_id = $1 THEN penerima_id ELSE pengirim_id END AS lawan_id,
           isi,
           dibuat_pada,
           pengirim_id,
           ROW_NUMBER() OVER (
             PARTITION BY CASE WHEN pengirim_id = $1 THEN penerima_id ELSE pengirim_id END
             ORDER BY dibuat_pada DESC, id DESC
           ) AS urut
         FROM pesan
         WHERE pengirim_id = $1 OR penerima_id = $1
       ),
       belum AS (
         SELECT pengirim_id AS lawan_id, COUNT(*)::int AS jumlah
         FROM pesan
         WHERE penerima_id = $1 AND dibaca = FALSE
         GROUP BY pengirim_id
       )
       SELECT
         u.id AS lawan_id,
         u.nama AS lawan_nama,
         u.kota AS lawan_kota,
         r.isi AS pesan_terakhir,
         r.dibuat_pada AS waktu_terakhir,
         (r.pengirim_id = $1) AS dikirim_saya,
         COALESCE(b.jumlah, 0)::int AS belum_dibaca
       FROM ringkas r
       JOIN pengguna u ON u.id = r.lawan_id
       LEFT JOIN belum b ON b.lawan_id = r.lawan_id
       WHERE r.urut = 1
       ORDER BY r.dibuat_pada DESC`,
      [saya]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// GET /api/pesan/:userId — ambil riwayat pesan dengan pengguna tertentu & tandai sudah dibaca
router.get("/:userId", async (req, res, next) => {
  try {
    const lawanId = bacaId(req.params.userId);
    const saya = req.pengguna.id;
    if (lawanId === saya) throw galat(400, "TIDAK_BOLEH", "Tidak bisa membuka obrolan dengan diri sendiri.");

    const cekLawan = await pool.query("SELECT id, nama, kota, aktif FROM pengguna WHERE id = $1", [lawanId]);
    if (!cekLawan.rows[0]) throw galat(404, "NOT_FOUND", "Pengguna tidak ditemukan.");

    await pool.query(
      `UPDATE pesan
       SET dibaca = TRUE
       WHERE pengirim_id = $1 AND penerima_id = $2 AND dibaca = FALSE`,
      [lawanId, saya]
    );

    const { rows } = await pool.query(
      `SELECT id, pengirim_id, penerima_id, isi, dibaca, dibuat_pada
       FROM pesan
       WHERE (pengirim_id = $1 AND penerima_id = $2)
          OR (pengirim_id = $2 AND penerima_id = $1)
       ORDER BY dibuat_pada ASC, id ASC
       LIMIT 200`,
      [saya, lawanId]
    );

    res.json({ data: { lawan: cekLawan.rows[0], pesan: rows } });
  } catch (err) {
    next(err);
  }
});

// POST /api/pesan — kirim pesan baru
router.post("/", batasKirimPesan, async (req, res, next) => {
  try {
    const penerimaId = bacaId(req.body?.penerima_id);
    const isi = String(req.body?.isi ?? "").trim();
    const saya = req.pengguna.id;

    if (penerimaId === saya) throw galat(400, "TIDAK_BOLEH", "Kamu tidak bisa mengirim pesan ke diri sendiri.");
    if (isi.length < 1 || isi.length > 2000)
      throw galat(400, "DATA_TIDAK_VALID", "Isi pesan harus 1–2.000 karakter.");

    const cek = await pool.query("SELECT id, aktif FROM pengguna WHERE id = $1", [penerimaId]);
    if (!cek.rows[0]) throw galat(404, "NOT_FOUND", "Penerima tidak ditemukan.");
    if (!cek.rows[0].aktif) throw galat(400, "AKUN_NONAKTIF", "Akun penerima sedang tidak aktif.");

    const { rows } = await pool.query(
      `INSERT INTO pesan (pengirim_id, penerima_id, isi)
       VALUES ($1, $2, $3)
       RETURNING id, pengirim_id, penerima_id, isi, dibaca, dibuat_pada`,
      [saya, penerimaId, isi]
    );

    res.status(201).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

export default router;

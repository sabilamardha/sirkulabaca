import { Router } from "express";
import { pool } from "../db/pool.js";
import { denganTransaksi } from "../db/transaksi.js";
import { wajibLogin } from "../middleware/auth.js";

const router = Router();
router.use(wajibLogin);

// GET /api/ulasan/belum
// Mengambil aktivitas selesai yang belum diulas oleh pengguna login
router.get("/belum", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         'transaksi' AS jenis,
         t.id AS aktivitas_id,
         b.judul AS judul,
         CASE
           WHEN t.pembeli_id = $1 THEN pj.nama
           ELSE pb.nama
         END AS pihak_nama,
         t.dibuat_pada
       FROM transaksi t
       JOIN buku b ON b.id = t.buku_id
       JOIN pengguna pb ON pb.id = t.pembeli_id
       JOIN pengguna pj ON pj.id = t.penjual_id
       WHERE t.status = 'selesai'
         AND (t.pembeli_id = $1 OR t.penjual_id = $1)
         AND NOT EXISTS (
           SELECT 1 FROM ulasan u
           WHERE u.transaksi_id = t.id AND u.pengulas_id = $1
         )

       UNION ALL

       SELECT
         'pertukaran' AS jenis,
         t.id AS aktivitas_id,
         bd.judul || ' ↔ ' || bt.judul AS judul,
         CASE
           WHEN t.peminta_id = $1 THEN po.nama
           ELSE pm.nama
         END AS pihak_nama,
         t.dibuat_pada
       FROM pertukaran t
       JOIN buku bd ON bd.id = t.buku_diminta_id
       JOIN buku bt ON bt.id = t.buku_ditawarkan_id
       JOIN pengguna pm ON pm.id = t.peminta_id
       JOIN pengguna po ON po.id = t.pemilik_id
       WHERE t.status = 'selesai'
         AND (t.peminta_id = $1 OR t.pemilik_id = $1)
         AND NOT EXISTS (
           SELECT 1 FROM ulasan u
           WHERE u.pertukaran_id = t.id AND u.pengulas_id = $1
         )

       UNION ALL

       SELECT
         'donasi' AS jenis,
         d.id AS aktivitas_id,
         b.judul AS judul,
         CASE
           WHEN d.peminta_id = $1 THEN po.nama
           ELSE pm.nama
         END AS pihak_nama,
         d.dibuat_pada
       FROM permintaan_donasi d
       JOIN buku b ON b.id = d.buku_id
       JOIN pengguna pm ON pm.id = d.peminta_id
       JOIN pengguna po ON po.id = b.pemilik_id
       WHERE d.status = 'selesai'
         AND (d.peminta_id = $1 OR b.pemilik_id = $1)
         AND NOT EXISTS (
           SELECT 1 FROM ulasan u
           WHERE u.permintaan_donasi_id = d.id AND u.pengulas_id = $1
         )

       ORDER BY dibuat_pada DESC`,
      [req.pengguna.id]
    );

    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});
// GET /api/ulasan/pengguna/:id
// Melihat ringkasan rating dan ulasan yang diterima pengguna
router.get("/pengguna/:id", async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: { kode: "ID_TIDAK_VALID", pesan: "ID pengguna tidak valid." },
      });
    }

    const pengguna = await pool.query(
      "SELECT id, nama FROM pengguna WHERE id = $1",
      [id]
    );

    if (pengguna.rows.length === 0) {
      return res.status(404).json({
        error: { kode: "PENGGUNA_TIDAK_DITEMUKAN", pesan: "Pengguna tidak ditemukan." },
      });
    }

    const ringkasan = await pool.query(
      `SELECT
         COUNT(*)::int AS jumlah_ulasan,
         COALESCE(ROUND(AVG(rating)::numeric, 1), 0) AS rata_rata_rating
       FROM ulasan
       WHERE dinilai_id = $1`,
      [id]
    );

    const ulasan = await pool.query(
      `SELECT
         u.id,
         u.rating,
         u.komentar,
         u.dibuat_pada,
         p.nama AS nama_pengulas,
         CASE
           WHEN u.transaksi_id IS NOT NULL THEN 'transaksi'
           WHEN u.pertukaran_id IS NOT NULL THEN 'pertukaran'
           WHEN u.permintaan_donasi_id IS NOT NULL THEN 'donasi'
         END AS jenis_aktivitas
       FROM ulasan u
       JOIN pengguna p ON p.id = u.pengulas_id
       WHERE u.dinilai_id = $1
       ORDER BY u.dibuat_pada DESC
       LIMIT 50`,
      [id]
    );

    res.json({
      data: {
        pengguna: pengguna.rows[0],
        ringkasan: ringkasan.rows[0],
        ulasan: ulasan.rows,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/ulasan
// Membuat ulasan untuk aktivitas yang sudah selesai
router.post("/", async (req, res, next) => {
  try {
    const kolomAktivitas = [
      "transaksi_id",
      "pertukaran_id",
      "permintaan_donasi_id",
    ];

    const aktivitasDipilih = kolomAktivitas.filter(
      (kolom) =>
        req.body?.[kolom] !== undefined &&
        req.body?.[kolom] !== null &&
        req.body?.[kolom] !== ""
    );

    if (aktivitasDipilih.length !== 1) {
      return res.status(400).json({
        error: {
          kode: "AKTIVITAS_TIDAK_VALID",
          pesan: "Pilih tepat satu aktivitas: transaksi, pertukaran, atau donasi.",
        },
      });
    }

    const kolom = aktivitasDipilih[0];
    const aktivitasId = Number(req.body[kolom]);
    const rating = req.body.rating;

    if (!Number.isInteger(aktivitasId) || aktivitasId <= 0) {
      return res.status(400).json({
        error: { kode: "ID_TIDAK_VALID", pesan: "ID aktivitas tidak valid." },
      });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        error: { kode: "RATING_TIDAK_VALID", pesan: "Rating harus berupa angka 1 sampai 5." },
      });
    }

    let komentar = req.body.komentar ?? null;

    if (komentar !== null) {
      if (typeof komentar !== "string") {
        return res.status(400).json({
          error: { kode: "KOMENTAR_TIDAK_VALID", pesan: "Komentar harus berupa teks." },
        });
      }

      komentar = komentar.trim();

      if (komentar.length > 1000) {
        return res.status(400).json({
          error: { kode: "KOMENTAR_TERLALU_PANJANG", pesan: "Komentar maksimal 1.000 karakter." },
        });
      }

      if (komentar === "") komentar = null;
    }

    const hasil = await denganTransaksi(async (k) => {
      const penggunaId = req.pengguna.id;
      let aktivitas;
      let dinilaiId;

      if (kolom === "transaksi_id") {
        aktivitas = await k.query(
          `SELECT pembeli_id, penjual_id, status
           FROM transaksi
           WHERE id = $1
           FOR UPDATE`,
          [aktivitasId]
        );

        if (aktivitas.rows.length === 0) return { kode: "TIDAK_DITEMUKAN" };

        const data = aktivitas.rows[0];

        if (data.status !== "selesai") return { kode: "BELUM_SELESAI" };

        if (data.pembeli_id === penggunaId) {
          dinilaiId = data.penjual_id;
        } else if (data.penjual_id === penggunaId) {
          dinilaiId = data.pembeli_id;
        } else {
          return { kode: "BUKAN_PESERTA" };
        }
      } else if (kolom === "pertukaran_id") {
        aktivitas = await k.query(
          `SELECT peminta_id, pemilik_id, status
           FROM pertukaran
           WHERE id = $1
           FOR UPDATE`,
          [aktivitasId]
        );

        if (aktivitas.rows.length === 0) return { kode: "TIDAK_DITEMUKAN" };

        const data = aktivitas.rows[0];

        if (data.status !== "selesai") return { kode: "BELUM_SELESAI" };

        if (data.peminta_id === penggunaId) {
          dinilaiId = data.pemilik_id;
        } else if (data.pemilik_id === penggunaId) {
          dinilaiId = data.peminta_id;
        } else {
          return { kode: "BUKAN_PESERTA" };
        }
      } else {
        aktivitas = await k.query(
          `SELECT d.peminta_id, b.pemilik_id, d.status
           FROM permintaan_donasi d
           JOIN buku b ON b.id = d.buku_id
           WHERE d.id = $1
           FOR UPDATE OF d`,
          [aktivitasId]
        );

        if (aktivitas.rows.length === 0) return { kode: "TIDAK_DITEMUKAN" };

        const data = aktivitas.rows[0];

        if (data.status !== "selesai") return { kode: "BELUM_SELESAI" };

        if (data.peminta_id === penggunaId) {
          dinilaiId = data.pemilik_id;
        } else if (data.pemilik_id === penggunaId) {
          dinilaiId = data.peminta_id;
        } else {
          return { kode: "BUKAN_PESERTA" };
        }
      }

      if (dinilaiId === penggunaId) return { kode: "ULASAN_DIRI_SENDIRI" };

      const disimpan = await k.query(
        `INSERT INTO ulasan (
           ${kolom}, pengulas_id, dinilai_id, rating, komentar
         )
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, ${kolom}, pengulas_id, dinilai_id, rating, komentar, dibuat_pada`,
        [aktivitasId, penggunaId, dinilaiId, rating, komentar]
      );

      return { kode: "BERHASIL", ulasan: disimpan.rows[0] };
    });

    if (hasil.kode === "TIDAK_DITEMUKAN") {
      return res.status(404).json({
        error: { kode: "AKTIVITAS_TIDAK_DITEMUKAN", pesan: "Aktivitas tidak ditemukan." },
      });
    }

    if (hasil.kode === "BELUM_SELESAI") {
      return res.status(409).json({
        error: { kode: "AKTIVITAS_BELUM_SELESAI", pesan: "Ulasan hanya dapat diberikan setelah aktivitas selesai." },
      });
    }

    if (hasil.kode === "BUKAN_PESERTA") {
      return res.status(403).json({
        error: { kode: "BUKAN_PESERTA", pesan: "Kamu bukan peserta aktivitas ini." },
      });
    }

    if (hasil.kode === "ULASAN_DIRI_SENDIRI") {
      return res.status(400).json({
        error: { kode: "ULASAN_DIRI_SENDIRI", pesan: "Kamu tidak dapat mengulas diri sendiri." },
      });
    }

    res.status(201).json({
      pesan: "Ulasan berhasil dikirim.",
      data: hasil.ulasan,
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({
        error: { kode: "ULASAN_DUPLIKAT", pesan: "Kamu sudah memberikan ulasan untuk aktivitas ini." },
      });
    }

    next(err);
  }
});

export default router;
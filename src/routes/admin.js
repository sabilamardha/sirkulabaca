import { Router } from "express";
import { pool } from "../db/pool.js";
import { wajibLogin, hanyaAdmin } from "../middleware/auth.js";

const router = Router();
router.use(wajibLogin, hanyaAdmin); // semua endpoint di sini khusus admin

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

const LAYANAN_BOLEH = ["Titik Tukar Buku", "Drop-off Donasi", "Pengambilan Donasi", "Pengambilan COD"];

// ---------- GET /api/admin/buku?verifikasi=menunggu ----------
router.get("/buku", async (req, res, next) => {
  try {
    const verifikasi = ["menunggu", "disetujui", "ditolak"].includes(req.query.verifikasi)
      ? req.query.verifikasi
      : "menunggu";
    const { rows } = await pool.query(
      `SELECT b.id, b.judul, b.penulis, b.deskripsi, b.kondisi, b.tipe, b.harga, b.lokasi,
              b.foto_url, b.status, b.status_verifikasi, b.dibuat_pada,
              p.nama AS penjual, p.email AS email_pemilik, k.nama AS kategori
       FROM buku b
       JOIN pengguna p ON p.id = b.pemilik_id
       JOIN kategori k ON k.id = b.kategori_id
       WHERE b.status_verifikasi = $1
       ORDER BY b.dibuat_pada ASC, b.id ASC`,
      [verifikasi]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// ---------- GET /api/admin/pengguna ----------
router.get("/pengguna", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT p.id, p.nama, p.email, p.peran, p.kota, p.poin, p.dibuat_pada,
              COUNT(b.id)::int AS jumlah_buku
       FROM pengguna p
       LEFT JOIN buku b ON b.pemilik_id = p.id
       GROUP BY p.id
       ORDER BY p.id`
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// ---------- GET /api/admin/statistik ----------
router.get("/statistik", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM pengguna WHERE peran = 'user')::int AS pengguna,
         (SELECT COUNT(*) FROM buku)::int AS buku_total,
         (SELECT COUNT(*) FROM buku WHERE status_verifikasi = 'menunggu')::int AS buku_menunggu,
         (SELECT COUNT(*) FROM buku WHERE status_verifikasi = 'disetujui')::int AS buku_disetujui,
         (SELECT COUNT(*) FROM transaksi WHERE status = 'selesai')::int AS transaksi_selesai,
         (SELECT COUNT(*) FROM pertukaran WHERE status = 'selesai')::int AS pertukaran_selesai,
         (SELECT COUNT(*) FROM permintaan_donasi WHERE status = 'selesai')::int AS donasi_selesai,
         (SELECT COALESCE(SUM(biaya_layanan), 0) FROM transaksi WHERE status = 'selesai')::int AS pendapatan_layanan`
    );
    const s = rows[0];
    // Satu pertukaran memindahkan dua buku; jual beli dan donasi masing-masing satu buku
    s.buku_digunakan_kembali = s.transaksi_selesai + s.pertukaran_selesai * 2 + s.donasi_selesai;
    res.json(s);
  } catch (err) {
    next(err);
  }
});

// ---------- Kelola Book Point ----------
function bacaBookPoint(body) {
  const nama = String(body?.nama ?? "").trim();
  const kota = String(body?.kota ?? "").trim();
  const alamat = String(body?.alamat ?? "").trim();
  const jamBuka = String(body?.jam_buka ?? "").trim() || null;
  const layanan = Array.isArray(body?.layanan) ? [...new Set(body.layanan)] : [];

  if (nama.length < 3 || nama.length > 150) throw galat(400, "DATA_TIDAK_VALID", "Nama harus 3–150 karakter.");
  if (kota.length < 2 || kota.length > 80) throw galat(400, "DATA_TIDAK_VALID", "Kota harus 2–80 karakter.");
  if (alamat.length < 5 || alamat.length > 300) throw galat(400, "DATA_TIDAK_VALID", "Alamat harus 5–300 karakter.");
  if (jamBuka && jamBuka.length > 50) throw galat(400, "DATA_TIDAK_VALID", "Jam buka maksimal 50 karakter.");
  if (!layanan.length || layanan.some((l) => !LAYANAN_BOLEH.includes(l)))
    throw galat(400, "DATA_TIDAK_VALID", "Pilih minimal satu layanan yang valid.");

  return { nama, kota, alamat, jamBuka, layanan };
}

const bacaId = (v) => {
  const id = Number(v);
  if (!Number.isInteger(id) || id < 1) throw galat(404, "NOT_FOUND", "Book Point tidak ditemukan.");
  return id;
};

router.post("/book-point", async (req, res, next) => {
  try {
    const b = bacaBookPoint(req.body);
    const { rows } = await pool.query(
      `INSERT INTO book_point (nama, kota, alamat, jam_buka, layanan)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, nama, kota, alamat, jam_buka, layanan`,
      [b.nama, b.kota, b.alamat, b.jamBuka, b.layanan]
    );
    res.status(201).json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.put("/book-point/:id", async (req, res, next) => {
  try {
    const id = bacaId(req.params.id);
    const b = bacaBookPoint(req.body);
    const { rows } = await pool.query(
      `UPDATE book_point SET nama = $1, kota = $2, alamat = $3, jam_buka = $4, layanan = $5
       WHERE id = $6 RETURNING id, nama, kota, alamat, jam_buka, layanan`,
      [b.nama, b.kota, b.alamat, b.jamBuka, b.layanan, id]
    );
    if (!rows[0]) throw galat(404, "NOT_FOUND", "Book Point tidak ditemukan.");
    res.json({ data: rows[0] });
  } catch (err) {
    next(err);
  }
});

router.delete("/book-point/:id", async (req, res, next) => {
  try {
    const id = bacaId(req.params.id);
    const { rowCount } = await pool.query("DELETE FROM book_point WHERE id = $1", [id]);
    if (!rowCount) throw galat(404, "NOT_FOUND", "Book Point tidak ditemukan.");
    res.status(204).end();
  } catch (err) {
    // sudah dipakai di transaksi/pertukaran/donasi
    if (err.code === "23503")
      return next(galat(409, "MASIH_DIPAKAI", "Book Point ini sudah dipakai di riwayat serah terima dan tidak bisa dihapus."));
    next(err);
  }
});

export default router;

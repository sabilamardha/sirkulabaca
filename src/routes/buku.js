import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { pool } from "../db/pool.js";
import { denganTransaksi } from "../db/transaksi.js";
import { buatNotifikasi } from "../services/notifikasi.js";
import { config } from "../config.js";
import { wajibLogin, opsionalLogin, hanyaAdmin } from "../middleware/auth.js";

const router = Router();

const KONDISI = ["Sangat Layak", "Baik", "Ada Catatan"];
const TIPE = ["jual", "tukar", "donasi"];
const MAKS_HARGA = 10_000_000;

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

// Bagian SELECT yang dipakai berulang: gabung nama pemilik & kategori
const SELECT_BUKU = `
  SELECT b.id, b.judul, b.penulis, b.deskripsi, b.kondisi, b.tipe, b.harga,
         b.lokasi, b.foto_url, b.status, b.status_verifikasi, b.unggulan,
         b.dibuat_pada, b.pemilik_id,
         p.nama AS penjual, k.nama AS kategori
  FROM buku b
  JOIN pengguna p ON p.id = b.pemilik_id
  JOIN kategori k ON k.id = b.kategori_id`;

// Syarat buku boleh tampil ke publik
const PUBLIK = `b.status = 'tersedia' AND b.status_verifikasi = 'disetujui'`;

const bacaId = (nilai) => {
  const id = Number(nilai);
  if (!Number.isInteger(id) || id < 1) throw galat(404, "NOT_FOUND", "Buku tidak ditemukan.");
  return id;
};

// ---------- Upload foto ----------
const unggah = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 12 },
});

// Jenis file ditentukan dari isi file (bukan dari nama/ekstensi yang bisa dipalsukan)
function jenisGambar(buf) {
  if (buf.length > 12) {
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "jpg";
    if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "png";
    if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  }
  return null;
}

async function simpanFoto(buf) {
  const jenis = jenisGambar(buf);
  if (!jenis) throw galat(400, "FOTO_TIDAK_VALID", "Foto harus berformat JPG, PNG, atau WEBP.");
  await mkdir(config.folderUnggah, { recursive: true });
  const nama = `${randomUUID()}.${jenis}`;
  await writeFile(path.join(config.folderUnggah, nama), buf);
  return nama;
}

const hapusFoto = (fotoUrl) => {
  if (!fotoUrl?.startsWith("/uploads/")) return Promise.resolve();
  // path.basename mencegah penghapusan file di luar folder uploads
  return unlink(path.join(config.folderUnggah, path.basename(fotoUrl))).catch(() => {});
};

const batasUnggah = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { kode: "TERLALU_BANYAK", pesan: "Terlalu banyak unggahan. Coba lagi nanti." } },
});

// ---------- GET /api/buku  (katalog publik) ----------
router.get("/", async (req, res, next) => {
  try {
    const { q, kategori, kondisi, lokasi, tipe, hargaMaks, unggulan, urut } = req.query;
    const where = [PUBLIK];
    const nilai = [];
    // tambah(): simpan nilai ke daftar parameter, lalu pakai nomornya ($1, $2, ...) di SQL
    const tambah = (kondisiSql, v) => {
      nilai.push(v);
      where.push(kondisiSql.replaceAll("?", `$${nilai.length}`));
    };

    if (typeof q === "string" && q.trim()) {
      // escape % _ \ supaya dianggap teks biasa, bukan pola pencarian
      const pola = `%${q.trim().slice(0, 100).replace(/[\\%_]/g, "\\$&")}%`;
      tambah("(b.judul ILIKE ? OR b.penulis ILIKE ? OR p.nama ILIKE ?)", pola);
    }
    if (typeof kategori === "string" && kategori) tambah("k.nama = ?", kategori);
    if (typeof kondisi === "string" && KONDISI.includes(kondisi)) tambah("b.kondisi = ?", kondisi);
    if (typeof lokasi === "string" && lokasi) tambah("b.lokasi = ?", lokasi);
    if (typeof tipe === "string" && TIPE.includes(tipe)) tambah("b.tipe = ?", tipe);
    if (unggulan === "true") where.push("b.unggulan = TRUE");
    if (hargaMaks !== undefined && hargaMaks !== "") {
      const h = Number(hargaMaks);
      if (!Number.isInteger(h) || h < 0) throw galat(400, "DATA_TIDAK_VALID", "hargaMaks harus angka bulat.");
      // buku tukar/donasi (harga kosong) tetap ikut tampil
      tambah("(b.harga IS NULL OR b.harga <= ?)", h);
    }

    const urutan = {
      harga_asc: "b.harga ASC NULLS FIRST, b.id DESC",
      harga_desc: "b.harga DESC NULLS LAST, b.id DESC",
    }[urut] ?? "b.dibuat_pada DESC, b.id DESC";

    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 24, 1), 50);
    const halaman = Math.max(parseInt(req.query.halaman, 10) || 1, 1);
    const sqlWhere = `WHERE ${where.join(" AND ")}`;

    const total = await pool.query(
      `SELECT COUNT(*)::int AS n
       FROM buku b JOIN pengguna p ON p.id = b.pemilik_id JOIN kategori k ON k.id = b.kategori_id
       ${sqlWhere}`,
      nilai
    );
    const { rows } = await pool.query(
      `${SELECT_BUKU} ${sqlWhere} ORDER BY ${urutan} LIMIT ${limit} OFFSET ${(halaman - 1) * limit}`,
      nilai
    );

    res.json({ data: rows, total: total.rows[0].n, halaman, limit });
  } catch (err) {
    next(err);
  }
});

// ---------- GET /api/buku/opsi  (isi dropdown filter) ----------
router.get("/opsi", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         COALESCE(ARRAY_AGG(DISTINCT b.kondisi) FILTER (WHERE b.kondisi IS NOT NULL), '{}') AS kondisi,
         COALESCE(ARRAY_AGG(DISTINCT b.lokasi)  FILTER (WHERE b.lokasi  IS NOT NULL), '{}') AS lokasi
       FROM buku b WHERE ${PUBLIK}`
    );
    res.json({ kondisi: rows[0].kondisi, lokasi: rows[0].lokasi.sort() });
  } catch (err) {
    next(err);
  }
});

// ---------- GET /api/buku/saya  (buku milik pengguna, semua status) ----------
router.get("/saya", wajibLogin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `${SELECT_BUKU} WHERE b.pemilik_id = $1 ORDER BY b.dibuat_pada DESC, b.id DESC`,
      [req.pengguna.id]
    );
    res.json({ data: rows });
  } catch (err) {
    next(err);
  }
});

// ---------- GET /api/buku/:id ----------
router.get("/:id", opsionalLogin, async (req, res, next) => {
  try {
    const id = bacaId(req.params.id);
    const { rows } = await pool.query(`${SELECT_BUKU} WHERE b.id = $1`, [id]);
    const b = rows[0];

    // buku yang belum disetujui hanya boleh dilihat pemilik & admin
    const boleh =
      b &&
      (b.status_verifikasi === "disetujui" ||
        req.pengguna?.id === b.pemilik_id ||
        req.pengguna?.peran === "admin");
    if (!boleh) throw galat(404, "NOT_FOUND", "Buku tidak ditemukan.");

    res.json({ data: b });
  } catch (err) {
    next(err);
  }
});

// ---------- POST /api/buku  (unggah buku baru) ----------
router.post("/", wajibLogin, batasUnggah, unggah.single("foto"), async (req, res, next) => {
  let namaFoto = null;
  try {
    const b = req.body ?? {};
    const judul = String(b.judul ?? "").trim();
    const penulis = String(b.penulis ?? "").trim();
    const deskripsi = String(b.deskripsi ?? "").trim() || null;
    const kondisi = String(b.kondisi ?? "");
    const tipe = String(b.tipe ?? "");
    const lokasi = String(b.lokasi ?? "").trim();
    const kategoriId = Number(b.kategori_id);

    if (judul.length < 2 || judul.length > 200) throw galat(400, "DATA_TIDAK_VALID", "Judul harus 2â€“200 karakter.");
    if (penulis.length < 2 || penulis.length > 150) throw galat(400, "DATA_TIDAK_VALID", "Penulis harus 2â€“150 karakter.");
    if (deskripsi && deskripsi.length > 1000) throw galat(400, "DATA_TIDAK_VALID", "Deskripsi maksimal 1000 karakter.");
    if (!KONDISI.includes(kondisi)) throw galat(400, "DATA_TIDAK_VALID", "Kondisi buku tidak valid.");
    if (!TIPE.includes(tipe)) throw galat(400, "DATA_TIDAK_VALID", "Jenis layanan tidak valid.");
    if (!Number.isInteger(kategoriId) || kategoriId < 1) throw galat(400, "DATA_TIDAK_VALID", "Pilih kategori buku.");
    if (lokasi.length < 2 || lokasi.length > 80) throw galat(400, "DATA_TIDAK_VALID", "Lokasi harus 2â€“80 karakter.");
    if (!req.file) throw galat(400, "DATA_TIDAK_VALID", "Foto buku wajib diunggah.");

    let harga = null;
    if (tipe === "jual") {
      harga = Number(b.harga);
      if (!Number.isInteger(harga) || harga < 1000 || harga > MAKS_HARGA)
        throw galat(400, "DATA_TIDAK_VALID", "Harga harus angka bulat antara Rp 1.000 dan Rp 10.000.000.");
    }

    namaFoto = await simpanFoto(req.file.buffer);

    const { rows } = await pool.query(
      `INSERT INTO buku (pemilik_id, kategori_id, judul, penulis, deskripsi, kondisi, tipe, harga, lokasi, foto_url)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
      [req.pengguna.id, kategoriId, judul, penulis, deskripsi, kondisi, tipe, harga, lokasi, `/uploads/${namaFoto}`]
    );

    const hasil = await pool.query(`${SELECT_BUKU} WHERE b.id = $1`, [rows[0].id]);
    res.status(201).json({ data: hasil.rows[0] });
  } catch (err) {
    if (namaFoto) await hapusFoto(`/uploads/${namaFoto}`); // batalkan foto bila gagal
    if (err.code === "23503") return next(galat(400, "DATA_TIDAK_VALID", "Kategori tidak ditemukan."));
    next(err);
  }
});


// ---------- PATCH /api/buku/:id (edit buku milik sendiri atau admin) ----------
router.patch("/:id", wajibLogin, batasUnggah, unggah.single("foto"), async (req, res, next) => {
  let namaFotoBaru = null;
  let fotoLama = null;

  try {
    const id = bacaId(req.params.id);
    const b = req.body ?? {};

    const judul = String(b.judul ?? "").trim();
    const penulis = String(b.penulis ?? "").trim();
    const deskripsi = String(b.deskripsi ?? "").trim() || null;
    const kondisi = String(b.kondisi ?? "");
    const tipe = String(b.tipe ?? "");
    const lokasi = String(b.lokasi ?? "").trim();
    const kategoriId = Number(b.kategori_id);

    if (judul.length < 2 || judul.length > 200)
      throw galat(400, "DATA_TIDAK_VALID", "Judul harus 2-200 karakter.");
    if (penulis.length < 2 || penulis.length > 150)
      throw galat(400, "DATA_TIDAK_VALID", "Penulis harus 2-150 karakter.");
    if (deskripsi && deskripsi.length > 1000)
      throw galat(400, "DATA_TIDAK_VALID", "Deskripsi maksimal 1000 karakter.");
    if (!KONDISI.includes(kondisi))
      throw galat(400, "DATA_TIDAK_VALID", "Kondisi buku tidak valid.");
    if (!TIPE.includes(tipe))
      throw galat(400, "DATA_TIDAK_VALID", "Jenis layanan tidak valid.");
    if (!Number.isInteger(kategoriId) || kategoriId < 1)
      throw galat(400, "DATA_TIDAK_VALID", "Pilih kategori buku.");
    if (lokasi.length < 2 || lokasi.length > 80)
      throw galat(400, "DATA_TIDAK_VALID", "Lokasi harus 2-80 karakter.");

    let harga = null;

    if (tipe === "jual") {
      harga = Number(b.harga);
      if (!Number.isInteger(harga) || harga < 1000 || harga > MAKS_HARGA)
        throw galat(400, "DATA_TIDAK_VALID", "Harga harus angka bulat antara Rp 1.000 dan Rp 10.000.000.");
    }

    // Simpan foto baru terlebih dahulu jika pengguna memilih foto pengganti.
    if (req.file) {
      namaFotoBaru = await simpanFoto(req.file.buffer);
    }

    const hasil = await denganTransaksi(async (k) => {
      // Kunci baris buku agar tidak diedit bersamaan dengan proses transaksi.
      const { rows } = await k.query(
        "SELECT pemilik_id, status, foto_url FROM buku WHERE id = $1 FOR UPDATE",
        [id]
      );

      const buku = rows[0];

      if (!buku)
        throw galat(404, "NOT_FOUND", "Buku tidak ditemukan.");

      if (buku.pemilik_id !== req.pengguna.id && req.pengguna.peran !== "admin")
        throw galat(403, "DILARANG", "Kamu tidak boleh mengedit buku ini.");

      if (buku.status !== "tersedia")
        throw galat(409, "BUKU_TIDAK_DAPAT_DIEDIT", "Buku sedang diproses atau sudah selesai sehingga tidak bisa diedit.");

      // Jangan mengubah buku yang masih memiliki pengajuan aktif.
      const transaksiAktif = await k.query(
        "SELECT 1 FROM transaksi WHERE buku_id = $1 AND status IN ('menunggu', 'disetujui') LIMIT 1",
        [id]
      );

      const pertukaranAktif = await k.query(
        `SELECT 1 FROM pertukaran
         WHERE (buku_diminta_id = $1 OR buku_ditawarkan_id = $1)
         AND status IN ('menunggu', 'disetujui') LIMIT 1`,
        [id]
      );

      const donasiAktif = await k.query(
        "SELECT 1 FROM permintaan_donasi WHERE buku_id = $1 AND status IN ('menunggu', 'disetujui') LIMIT 1",
        [id]
      );

      if (transaksiAktif.rowCount || pertukaranAktif.rowCount || donasiAktif.rowCount)
        throw galat(409, "PENGAJUAN_AKTIF", "Buku masih memiliki pengajuan aktif. Selesaikan atau batalkan pengajuan terlebih dahulu.");

      fotoLama = buku.foto_url;

      const fotoUrl = namaFotoBaru
        ? `/uploads/${namaFotoBaru}`
        : buku.foto_url;

      await k.query(
        `UPDATE buku
         SET kategori_id = $1,
             judul = $2,
             penulis = $3,
             deskripsi = $4,
             kondisi = $5,
             tipe = $6,
             harga = $7,
             lokasi = $8,
             foto_url = $9,
             status_verifikasi = 'menunggu'
         WHERE id = $10`,
        [kategoriId, judul, penulis, deskripsi, kondisi, tipe, harga, lokasi, fotoUrl, id]
      );

      const diperbarui = await k.query(
        `${SELECT_BUKU} WHERE b.id = $1`,
        [id]
      );

      return diperbarui.rows[0];
    });

    // Hapus foto lama hanya setelah perubahan database berhasil.
    if (namaFotoBaru && fotoLama) {
      await hapusFoto(fotoLama);
    }

    res.json({ data: hasil });
  } catch (err) {
    // Jika proses gagal, hapus foto baru agar tidak menjadi file yatim.
    if (namaFotoBaru) {
      await hapusFoto(`/uploads/${namaFotoBaru}`);
    }

    if (err.code === "23503")
      return next(galat(400, "DATA_TIDAK_VALID", "Kategori tidak ditemukan."));

    next(err);
  }
});

// ---------- DELETE /api/buku/:id  (pemilik atau admin) ----------
router.delete("/:id", wajibLogin, async (req, res, next) => {
  try {
    const id = bacaId(req.params.id);
    const { rows } = await pool.query("SELECT pemilik_id, status, foto_url FROM buku WHERE id = $1", [id]);
    const b = rows[0];
    if (!b) throw galat(404, "NOT_FOUND", "Buku tidak ditemukan.");

    if (b.pemilik_id !== req.pengguna.id && req.pengguna.peran !== "admin")
      throw galat(403, "DILARANG", "Kamu tidak boleh menghapus buku ini.");
    if (b.status === "diproses")
      throw galat(409, "SEDANG_DIPROSES", "Buku sedang dalam proses transaksi dan belum bisa dihapus.");
    // buku yang sudah selesai (bertukar/tersalurkan) menjadi riwayat dan statistik
    if (b.status === "selesai")
      throw galat(409, "PUNYA_RIWAYAT", "Buku ini sudah selesai diproses dan tersimpan sebagai riwayat, jadi tidak bisa dihapus.");

    try {
      await pool.query("DELETE FROM buku WHERE id = $1", [id]);
    } catch (e) {
      // buku yang sudah punya riwayat transaksi/pertukaran tidak boleh dihapus
      if (e.code === "23503")
        throw galat(409, "PUNYA_RIWAYAT", "Buku ini sudah punya riwayat transaksi dan tidak bisa dihapus.");
      throw e;
    }
    await hapusFoto(b.foto_url);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// ---------- PATCH /api/buku/:id/verifikasi  (khusus admin) ----------
router.patch("/:id/verifikasi", wajibLogin, hanyaAdmin, async (req, res, next) => {
  try {
    const id = bacaId(req.params.id);
    const status = req.body?.status;
    if (!["disetujui", "ditolak"].includes(status))
      throw galat(400, "DATA_TIDAK_VALID", "Status harus 'disetujui' atau 'ditolak'.");

    const hasil = await denganTransaksi(async (k) => {
      const { rows } = await k.query(
        "SELECT pemilik_id, judul FROM buku WHERE id = $1 FOR UPDATE",
        [id]
      );

      const buku = rows[0];
      if (!buku) throw galat(404, "NOT_FOUND", "Buku tidak ditemukan.");

      await k.query(
        "UPDATE buku SET status_verifikasi = $1 WHERE id = $2",
        [status, id]
      );

      const judulNotifikasi = status === "disetujui"
        ? "Buku disetujui admin"
        : "Buku ditolak admin";

      const pesanNotifikasi = status === "disetujui"
        ? `Buku "${buku.judul}" telah disetujui dan dapat ditampilkan di katalog.`
        : `Buku "${buku.judul}" ditolak dalam proses verifikasi admin. Silakan periksa kembali informasi buku.`;

      await buatNotifikasi(k, {
        pengguna_id: buku.pemilik_id,
        judul: judulNotifikasi,
        pesan: pesanNotifikasi,
        jenis: `buku_${status}`,
        referensi_id: id,
        tautan: "/jual-buku",
      });

      const diperbarui = await k.query(
        `${SELECT_BUKU} WHERE b.id = $1`,
        [id]
      );

      return diperbarui.rows[0];
    });

    res.json({ data: hasil });
  } catch (err) {
    next(err);
  }
});

export default router;

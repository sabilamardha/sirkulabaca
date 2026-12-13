import { Router } from "express";
import rateLimit from "express-rate-limit";
import { pool } from "../db/pool.js";
import { denganTransaksi } from "../db/transaksi.js";
import { wajibLogin } from "../middleware/auth.js";

const router = Router();
router.use(wajibLogin); // semua endpoint pertukaran wajib login

const POIN_PER_PERTUKARAN = 10;

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

const bacaId = (nilai, pesan = "Data tidak ditemukan.") => {
  const id = Number(nilai);
  if (!Number.isInteger(id) || id < 1) throw galat(404, "NOT_FOUND", pesan);
  return id;
};

const SELECT_TUKAR = `
  SELECT t.id, t.status, t.pesan, t.dibuat_pada, t.peminta_id, t.pemilik_id,
         bd.id AS diminta_id, bd.judul AS diminta_judul, bd.foto_url AS diminta_foto,
         bt.id AS ditawarkan_id, bt.judul AS ditawarkan_judul, bt.foto_url AS ditawarkan_foto,
         pm.nama AS peminta_nama, po.nama AS pemilik_nama,
         bp.nama AS book_point_nama, bp.kota AS book_point_kota, bp.alamat AS book_point_alamat
  FROM pertukaran t
  JOIN buku bd ON bd.id = t.buku_diminta_id
  JOIN buku bt ON bt.id = t.buku_ditawarkan_id
  JOIN pengguna pm ON pm.id = t.peminta_id
  JOIN pengguna po ON po.id = t.pemilik_id
  LEFT JOIN book_point bp ON bp.id = t.book_point_id`;

// Tambahkan penanda "kamu sebagai apa" di pengajuan ini
const denganPeran = (baris, idSaya) => ({
  ...baris,
  peran: baris.pemilik_id === idSaya ? "pemilik" : "peminta",
});

const batasAjukan = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { kode: "TERLALU_BANYAK", pesan: "Terlalu banyak pengajuan. Coba lagi nanti." } },
});

// ---------- GET /api/pertukaran/saya ----------
router.get("/saya", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `${SELECT_TUKAR}
       WHERE t.peminta_id = $1 OR t.pemilik_id = $1
       ORDER BY t.dibuat_pada DESC, t.id DESC`,
      [req.pengguna.id]
    );
    const data = rows.map((r) => denganPeran(r, req.pengguna.id));
    res.json({
      masuk: data.filter((r) => r.peran === "pemilik"),
      keluar: data.filter((r) => r.peran === "peminta"),
    });
  } catch (err) {
    next(err);
  }
});

// ---------- POST /api/pertukaran  (ajukan tukar) ----------
router.post("/", batasAjukan, async (req, res, next) => {
  try {
    const diminta = Number(req.body?.buku_diminta_id);
    const ditawarkan = Number(req.body?.buku_ditawarkan_id);
    const pesan = String(req.body?.pesan ?? "").trim() || null;
    // Book Point (lokasi serah terima) boleh dikosongkan
    const bpMentah = req.body?.book_point_id;
    const bookPointId = bpMentah === undefined || bpMentah === null || bpMentah === "" ? null : Number(bpMentah);
    if (bookPointId !== null && (!Number.isInteger(bookPointId) || bookPointId < 1))
      throw galat(400, "DATA_TIDAK_VALID", "Book Point tidak valid.");

    if (!Number.isInteger(diminta) || !Number.isInteger(ditawarkan) || diminta < 1 || ditawarkan < 1)
      throw galat(400, "DATA_TIDAK_VALID", "Pilih buku yang diminta dan buku yang ditawarkan.");
    if (diminta === ditawarkan)
      throw galat(400, "DATA_TIDAK_VALID", "Buku yang diminta dan ditawarkan harus berbeda.");
    if (pesan && pesan.length > 500)
      throw galat(400, "DATA_TIDAK_VALID", "Pesan maksimal 500 karakter.");

    const id = await denganTransaksi(async (k) => {
      // Kunci kedua baris buku (urut id agar tidak saling tunggu) selama proses
      const { rows } = await k.query(
        `SELECT id, pemilik_id, judul, tipe, status, status_verifikasi
         FROM buku WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE`,
        [[diminta, ditawarkan]]
      );
      const bDiminta = rows.find((b) => b.id === diminta);
      const bTawar = rows.find((b) => b.id === ditawarkan);

      if (!bDiminta || bDiminta.status_verifikasi !== "disetujui")
        throw galat(404, "NOT_FOUND", "Buku yang diminta tidak ditemukan.");
      if (bDiminta.tipe !== "tukar" || bDiminta.status !== "tersedia")
        throw galat(409, "TIDAK_TERSEDIA", "Buku yang diminta sudah tidak tersedia untuk ditukar.");
      if (bDiminta.pemilik_id === req.pengguna.id)
        throw galat(400, "DATA_TIDAK_VALID", "Kamu tidak bisa menukar dengan bukumu sendiri.");

      if (!bTawar || bTawar.pemilik_id !== req.pengguna.id)
        throw galat(403, "DILARANG", "Buku yang ditawarkan harus milikmu.");
      if (bTawar.tipe !== "tukar" || bTawar.status !== "tersedia" || bTawar.status_verifikasi !== "disetujui")
        throw galat(409, "TIDAK_TERSEDIA", "Buku yang kamu tawarkan belum bisa dipakai untuk bertukar (harus berjenis tukar dan sudah disetujui admin).");

      if (bookPointId !== null) {
        const bp = await k.query("SELECT 1 FROM book_point WHERE id = $1", [bookPointId]);
        if (!bp.rowCount) throw galat(400, "DATA_TIDAK_VALID", "Book Point tidak ditemukan.");
      }

      const dobel = await k.query(
        `SELECT 1 FROM pertukaran
         WHERE buku_diminta_id = $1 AND buku_ditawarkan_id = $2 AND status IN ('menunggu','disetujui')`,
        [diminta, ditawarkan]
      );
      if (dobel.rowCount)
        throw galat(409, "SUDAH_DIAJUKAN", "Pengajuan dengan pasangan buku ini sudah ada.");

      const baru = await k.query(
        `INSERT INTO pertukaran (buku_diminta_id, buku_ditawarkan_id, peminta_id, pemilik_id, pesan, book_point_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [diminta, ditawarkan, req.pengguna.id, bDiminta.pemilik_id, pesan, bookPointId]
      );
      await k.query('INSERT INTO notifikasi (pengguna_id, judul, pesan, jenis, referensi_id, tautan) VALUES ($1, $2, $3, $4, $5, $6)', [bDiminta.pemilik_id, "Pengajuan pertukaran baru", "Ada pengajuan pertukaran buku " + bDiminta.judul + " dengan buku " + bTawar.judul + ".", "pertukaran_baru", baru.rows[0].id, "/pesanan"]);
      return baru.rows[0].id;
    });

    const { rows } = await pool.query(`${SELECT_TUKAR} WHERE t.id = $1`, [id]);
    res.status(201).json({ data: denganPeran(rows[0], req.pengguna.id) });
  } catch (err) {
    next(err);
  }
});

// ---------- Perubahan status ----------
// Aturan tiap aksi: siapa yang boleh, dari status apa, dan efeknya ke buku.
async function ubahStatus(req, res, next, aturan) {
  try {
    const id = bacaId(req.params.id, "Pengajuan tidak ditemukan.");

    await denganTransaksi(async (k) => {
      const { rows } = await k.query("SELECT * FROM pertukaran WHERE id = $1 FOR UPDATE", [id]);
      const t = rows[0];
      const saya = req.pengguna.id;

      // Bukan pihak yang terlibat = pura-pura tidak ada
      if (!t || (t.peminta_id !== saya && t.pemilik_id !== saya))
        throw galat(404, "NOT_FOUND", "Pengajuan tidak ditemukan.");

      const peran = t.pemilik_id === saya ? "pemilik" : "peminta";
      if (!aturan.peranBoleh(peran, t.status))
        throw galat(403, "DILARANG", aturan.pesanDilarang);
      if (!aturan.dari.includes(t.status))
        throw galat(409, "STATUS_TIDAK_COCOK", `Pengajuan berstatus "${t.status}" sehingga aksi ini tidak bisa dilakukan.`);

      // kunci kedua buku
      const buku = await k.query(
        "SELECT id, judul, status FROM buku WHERE id = ANY($1::int[]) ORDER BY id FOR UPDATE",
        [[t.buku_diminta_id, t.buku_ditawarkan_id]]
      );
      await aturan.jalankan(k, t, buku.rows);
    });

    const { rows } = await pool.query(`${SELECT_TUKAR} WHERE t.id = $1`, [id]);
    res.json({ data: denganPeran(rows[0], req.pengguna.id) });
  } catch (err) {
    next(err);
  }
}

const setStatus = (k, id, status) =>
  k.query("UPDATE pertukaran SET status = $1 WHERE id = $2", [status, id]);
const setStatusBuku = (k, ids, status) =>
  k.query("UPDATE buku SET status = $1 WHERE id = ANY($2::int[])", [status, ids]);

// Pemilik menyetujui: kedua buku "diproses", pengajuan lain yang bentrok otomatis ditolak
router.patch("/:id/setujui", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p) => p === "pemilik",
    pesanDilarang: "Hanya pemilik buku yang diminta yang bisa menyetujui.",
    dari: ["menunggu"],
    async jalankan(k, t, buku) {
      if (buku.some((b) => b.status !== "tersedia"))
        throw galat(409, "TIDAK_TERSEDIA", "Salah satu buku sudah tidak tersedia.");
      const ids = [t.buku_diminta_id, t.buku_ditawarkan_id];
      await setStatusBuku(k, ids, "diproses");
      await setStatus(k, t.id, "disetujui");

      const judulDiminta = buku.find((b) => b.id === t.buku_diminta_id)?.judul ?? "buku";
      await k.query(
        "INSERT INTO notifikasi (pengguna_id, judul, pesan, jenis, referensi_id, tautan) VALUES ($1, $2, $3, $4, $5, $6)",
        [t.peminta_id, "Pertukaran disetujui", `Pengajuan pertukaran untuk buku "${judulDiminta}" telah disetujui.`, "pertukaran_disetujui", t.id, "/pesanan"]
      );
      const pengajuanDitolak = await k.query(
        `UPDATE pertukaran SET status = 'ditolak'
         WHERE status = 'menunggu' AND id <> $1
           AND (buku_diminta_id = ANY($2::int[]) OR buku_ditawarkan_id = ANY($2::int[]))
         RETURNING id, peminta_id`,
        [t.id, ids]
      );

      for (const pengajuan of pengajuanDitolak.rows) {
        await k.query(
          "INSERT INTO notifikasi (pengguna_id, judul, pesan, jenis, referensi_id, tautan) VALUES ($1, $2, $3, $4, $5, $6)",
          [
            pengajuan.peminta_id,
            "Pengajuan pertukaran ditolak",
            "Pengajuan pertukaranmu ditolak karena salah satu buku telah disetujui untuk pengguna lain.",
            "pertukaran_ditolak",
            pengajuan.id,
            "/pesanan",
          ]
        );
      }
    },
  })
);

router.patch("/:id/tolak", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p) => p === "pemilik",
    pesanDilarang: "Hanya pemilik buku yang diminta yang bisa menolak.",
    dari: ["menunggu"],
    async jalankan(k, t, buku) {
      await setStatus(k, t.id, "ditolak");

      const judulDiminta = buku.find((b) => b.id === t.buku_diminta_id)?.judul ?? "buku";
      await k.query(
        "INSERT INTO notifikasi (pengguna_id, judul, pesan, jenis, referensi_id, tautan) VALUES ($1, $2, $3, $4, $5, $6)",
        [t.peminta_id, "Pertukaran ditolak", `Pengajuan pertukaran untuk buku "${judulDiminta}" ditolak oleh pemiliknya.`, "pertukaran_ditolak", t.id, "/pesanan"]
      );
    },
  })
);

// Dibatalkan: peminta boleh sebelum/sesudah disetujui, pemilik hanya setelah disetujui
router.patch("/:id/batal", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p, status) => p === "peminta" || status === "disetujui",
    pesanDilarang: "Kamu tidak bisa membatalkan pengajuan ini.",
    dari: ["menunggu", "disetujui"],
    async jalankan(k, t, buku) {
      if (t.status === "disetujui")
        await k.query(
          "UPDATE buku SET status = 'tersedia' WHERE id = ANY($1::int[]) AND status = 'diproses'",
          [[t.buku_diminta_id, t.buku_ditawarkan_id]]
        );
      await setStatus(k, t.id, "dibatalkan");

      const penerima = t.peminta_id === req.pengguna.id ? t.pemilik_id : t.peminta_id;
      const judulDiminta = buku.find((b) => b.id === t.buku_diminta_id)?.judul ?? "buku";

      await k.query(
        "INSERT INTO notifikasi (pengguna_id, judul, pesan, jenis, referensi_id, tautan) VALUES ($1, $2, $3, $4, $5, $6)",
        [penerima, "Pertukaran dibatalkan", `Pengajuan pertukaran untuk buku "${judulDiminta}" telah dibatalkan oleh pihak lainnya.`, "pertukaran_dibatalkan", t.id, "/pesanan"]
      );
    },
  })
);

// Selesai: buku sudah diserahterimakan. Kedua buku "selesai" & kedua pihak dapat poin
router.patch("/:id/selesai", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: () => true,
    pesanDilarang: "",
    dari: ["disetujui"],
    async jalankan(k, t, buku) {
      await setStatusBuku(k, [t.buku_diminta_id, t.buku_ditawarkan_id], "selesai");
      await setStatus(k, t.id, "selesai");
      await k.query("UPDATE pengguna SET poin = poin + $1 WHERE id = ANY($2::int[])", [
        POIN_PER_PERTUKARAN,
        [t.peminta_id, t.pemilik_id],
      ]);

      for (const penggunaId of [t.peminta_id, t.pemilik_id]) {
        await k.query(
          "INSERT INTO notifikasi (pengguna_id, judul, pesan, jenis, referensi_id, tautan) VALUES ($1, $2, $3, $4, $5, $6)",
          [
            penggunaId,
            "Pertukaran selesai",
            `Pertukaran buku telah selesai. Kamu memperoleh +${POIN_PER_PERTUKARAN} Book Point.`,
            "pertukaran_selesai",
            t.id,
            "/pesanan",
          ]
        );
      }
    },
  })
);

export default router;

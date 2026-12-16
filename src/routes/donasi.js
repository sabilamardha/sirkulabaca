import { Router } from "express";
import rateLimit from "express-rate-limit";
import { pool } from "../db/pool.js";
import { denganTransaksi } from "../db/transaksi.js";
import { tambahPoinDenganBatas } from "../db/poin.js";
import { buatNotifikasi } from "../services/notifikasi.js";
import { wajibLogin } from "../middleware/auth.js";

const router = Router();

const POIN_DONATUR = 30; // poin untuk pemberi donasi saat buku tersalurkan

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

const SELECT_DONASI = `
  SELECT d.id, d.status, d.alasan, d.dibuat_pada, d.peminta_id,
         b.id AS buku_id, b.judul AS buku_judul, b.foto_url AS buku_foto, b.pemilik_id,
         pm.nama AS peminta_nama, po.nama AS pemilik_nama,
         bp.nama AS book_point_nama, bp.kota AS book_point_kota, bp.alamat AS book_point_alamat
  FROM permintaan_donasi d
  JOIN buku b ON b.id = d.buku_id
  JOIN pengguna pm ON pm.id = d.peminta_id
  JOIN pengguna po ON po.id = b.pemilik_id
  LEFT JOIN book_point bp ON bp.id = d.book_point_id`;

const denganPeran = (baris, idSaya) => ({
  ...baris,
  peran: baris.pemilik_id === idSaya ? "pemilik" : "peminta",
});

const batasAjukan = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { kode: "TERLALU_BANYAK", pesan: "Terlalu banyak permintaan. Coba lagi nanti." } },
});

// ---------- GET /api/donasi/statistik  (publik: informasi penyaluran) ----------
router.get("/statistik", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         (SELECT COUNT(*) FROM permintaan_donasi WHERE status = 'selesai')::int AS buku_tersalurkan,
         (SELECT COUNT(DISTINCT b.pemilik_id)
            FROM permintaan_donasi d JOIN buku b ON b.id = d.buku_id
            WHERE d.status = 'selesai')::int AS donatur,
         (SELECT COUNT(*) FROM buku
            WHERE tipe = 'donasi' AND status = 'tersedia' AND status_verifikasi = 'disetujui')::int AS tersedia`
    );
    // Daftar penyaluran terbaru: hanya judul & lokasi, tanpa nama orang (privasi)
    const terbaru = await pool.query(
      `SELECT b.judul, b.lokasi
       FROM permintaan_donasi d JOIN buku b ON b.id = d.buku_id
       WHERE d.status = 'selesai' ORDER BY d.id DESC LIMIT 5`
    );
    res.json({ ...rows[0], terbaru: terbaru.rows });
  } catch (err) {
    next(err);
  }
});

// ---------- GET /api/donasi/saya ----------
router.get("/saya", wajibLogin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `${SELECT_DONASI}
       WHERE d.peminta_id = $1 OR b.pemilik_id = $1
       ORDER BY d.dibuat_pada DESC, d.id DESC`,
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

// ---------- POST /api/donasi  (minta buku donasi) ----------
router.post("/", wajibLogin, batasAjukan, async (req, res, next) => {
  try {
    const bukuId = Number(req.body?.buku_id);
    const alasan = String(req.body?.alasan ?? "").trim();
    // Book Point (lokasi serah terima) boleh dikosongkan
    const bpMentah = req.body?.book_point_id;
    const bookPointId = bpMentah === undefined || bpMentah === null || bpMentah === "" ? null : Number(bpMentah);
    if (bookPointId !== null && (!Number.isInteger(bookPointId) || bookPointId < 1))
      throw galat(400, "DATA_TIDAK_VALID", "Book Point tidak valid.");

    if (!Number.isInteger(bukuId) || bukuId < 1)
      throw galat(400, "DATA_TIDAK_VALID", "Pilih buku yang ingin diminta.");
    if (alasan.length < 5 || alasan.length > 500)
      throw galat(400, "DATA_TIDAK_VALID", "Alasan/kebutuhan harus 5â€“500 karakter.");

    const id = await denganTransaksi(async (k) => {
      const { rows } = await k.query(
        "SELECT id, pemilik_id, judul, tipe, status, status_verifikasi FROM buku WHERE id = $1 FOR UPDATE",
        [bukuId]
      );
      const b = rows[0];

      if (!b || b.status_verifikasi !== "disetujui" || b.tipe !== "donasi")
        throw galat(404, "NOT_FOUND", "Buku donasi tidak ditemukan.");
      if (b.status !== "tersedia")
        throw galat(409, "TIDAK_TERSEDIA", "Buku ini sudah tidak tersedia.");
      if (b.pemilik_id === req.pengguna.id)
        throw galat(400, "DATA_TIDAK_VALID", "Kamu tidak bisa meminta buku donasimu sendiri.");

      if (bookPointId !== null) {
        const bp = await k.query("SELECT 1 FROM book_point WHERE id = $1", [bookPointId]);
        if (!bp.rowCount) throw galat(400, "DATA_TIDAK_VALID", "Book Point tidak ditemukan.");
      }

      // Satu orang hanya punya satu permintaan per buku (UNIQUE buku_id + peminta_id)
      const lama = await k.query(
        "SELECT id, status FROM permintaan_donasi WHERE buku_id = $1 AND peminta_id = $2 FOR UPDATE",
        [bukuId, req.pengguna.id]
      );
      if (lama.rows[0]) {
        if (["menunggu", "disetujui", "selesai"].includes(lama.rows[0].status))
          throw galat(409, "SUDAH_DIAJUKAN", "Kamu sudah mengajukan permintaan untuk buku ini.");
        // pernah ditolak/dibatalkan: buka kembali permintaan yang sama
        await k.query(
          "UPDATE permintaan_donasi SET status = 'menunggu', alasan = $1, book_point_id = $2, dibuat_pada = NOW() WHERE id = $3",
          [alasan, bookPointId, lama.rows[0].id]
        );

        await buatNotifikasi(k, {
          pengguna_id: b.pemilik_id,
          judul: "Permintaan donasi baru",
          pesan: `Ada pengguna yang mengajukan kembali permintaan untuk buku "${b.judul}".`,
          jenis: "donasi_baru",
          referensi_id: lama.rows[0].id,
          tautan: "/donasi",
        });

        return lama.rows[0].id;
      }

      const baru = await k.query(
        "INSERT INTO permintaan_donasi (buku_id, peminta_id, alasan, book_point_id) VALUES ($1, $2, $3, $4) RETURNING id",
        [bukuId, req.pengguna.id, alasan, bookPointId]
      );

      await buatNotifikasi(k, {
        pengguna_id: b.pemilik_id,
        judul: "Permintaan donasi baru",
        pesan: `Ada pengguna yang mengajukan permintaan untuk buku "${b.judul}".`,
        jenis: "donasi_baru",
        referensi_id: baru.rows[0].id,
        tautan: "/donasi",
      });

      return baru.rows[0].id;
    });


    const { rows } = await pool.query(`${SELECT_DONASI} WHERE d.id = $1`, [id]);
    res.status(201).json({ data: denganPeran(rows[0], req.pengguna.id) });
  } catch (err) {
    next(err);
  }
});

// ---------- Perubahan status ----------
async function ubahStatus(req, res, next, aturan) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw galat(404, "NOT_FOUND", "Permintaan tidak ditemukan.");

    await denganTransaksi(async (k) => {
      const { rows } = await k.query(
        `SELECT d.*, b.pemilik_id, b.judul AS buku_judul
         FROM permintaan_donasi d JOIN buku b ON b.id = d.buku_id
         WHERE d.id = $1 FOR UPDATE OF d`,
        [id]
      );
      const d = rows[0];
      const saya = req.pengguna.id;

      // Bukan pihak yang terlibat = pura-pura tidak ada
      if (!d || (d.peminta_id !== saya && d.pemilik_id !== saya))
        throw galat(404, "NOT_FOUND", "Permintaan tidak ditemukan.");

      const peran = d.pemilik_id === saya ? "pemilik" : "peminta";
      if (!aturan.peranBoleh(peran, d.status))
        throw galat(403, "DILARANG", aturan.pesanDilarang);
      if (!aturan.dari.includes(d.status))
        throw galat(409, "STATUS_TIDAK_COCOK", `Permintaan berstatus "${d.status}" sehingga aksi ini tidak bisa dilakukan.`);

      const buku = await k.query("SELECT id, status FROM buku WHERE id = $1 FOR UPDATE", [d.buku_id]);
      await aturan.jalankan(k, d, buku.rows[0]);
    });


    const { rows } = await pool.query(`${SELECT_DONASI} WHERE d.id = $1`, [id]);
    res.json({ data: denganPeran(rows[0], req.pengguna.id) });
  } catch (err) {
    next(err);
  }
}

const setStatus = (k, id, status) =>
  k.query("UPDATE permintaan_donasi SET status = $1 WHERE id = $2", [status, id]);

// Pemberi donasi memilih satu penerima: buku "diproses", permintaan lain otomatis ditolak
router.patch("/:id/setujui", wajibLogin, (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p) => p === "pemilik",
    pesanDilarang: "Hanya pemberi donasi yang bisa menyetujui.",
    dari: ["menunggu"],
    async jalankan(k, d, buku) {
      if (buku.status !== "tersedia")
        throw galat(409, "TIDAK_TERSEDIA", "Buku ini sudah tidak tersedia.");
      await k.query("UPDATE buku SET status = 'diproses' WHERE id = $1", [d.buku_id]);
      await setStatus(k, d.id, "disetujui");

      await buatNotifikasi(k, {
        pengguna_id: d.peminta_id,
        judul: "Permintaan donasi disetujui",
        pesan: `Permintaan untuk buku "${d.buku_judul}" telah disetujui oleh donatur.`,
        jenis: "donasi_disetujui",
        referensi_id: d.id,
        tautan: "/donasi",
      });

      const pengajuanDitolak = await k.query(
        "UPDATE permintaan_donasi SET status = 'ditolak' WHERE buku_id = $1 AND status = 'menunggu' AND id <> $2 RETURNING id, peminta_id",
        [d.buku_id, d.id]
      );

      for (const pengajuan of pengajuanDitolak.rows) {
        await buatNotifikasi(k, {
          pengguna_id: pengajuan.peminta_id,
          judul: "Permintaan donasi ditolak",
          pesan: `Permintaan buku "${d.buku_judul}" ditolak karena telah disetujui untuk pengguna lain.`,
          jenis: "donasi_ditolak",
          referensi_id: pengajuan.id,
          tautan: "/donasi",
        });
      }
    },
  })
);

router.patch("/:id/tolak", wajibLogin, (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p) => p === "pemilik",
    pesanDilarang: "Hanya pemberi donasi yang bisa menolak.",
    dari: ["menunggu"],
    async jalankan(k, d) {
      await setStatus(k, d.id, "ditolak");

      await buatNotifikasi(k, {
        pengguna_id: d.peminta_id,
        judul: "Permintaan donasi ditolak",
        pesan: `Permintaan untuk buku "${d.buku_judul}" ditolak oleh donatur.`,
        jenis: "donasi_ditolak",
        referensi_id: d.id,
        tautan: "/donasi",
      });
    },
  })
);

// Dibatalkan: peminta boleh sebelum/sesudah disetujui, pemberi hanya setelah disetujui
router.patch("/:id/batal", wajibLogin, (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p, status) => p === "peminta" || status === "disetujui",
    pesanDilarang: "Kamu tidak bisa membatalkan permintaan ini.",
    dari: ["menunggu", "disetujui"],
    async jalankan(k, d) {
      if (d.status === "disetujui")
        await k.query("UPDATE buku SET status = 'tersedia' WHERE id = $1 AND status = 'diproses'", [d.buku_id]);
      await setStatus(k, d.id, "dibatalkan");

      const penerima = d.peminta_id === req.pengguna.id ? d.pemilik_id : d.peminta_id;

      await buatNotifikasi(k, {
        pengguna_id: penerima,
        judul: "Permintaan donasi dibatalkan",
        pesan: `Permintaan donasi untuk buku "${d.buku_judul}" telah dibatalkan oleh pihak lainnya.`,
        jenis: "donasi_dibatalkan",
        referensi_id: d.id,
        tautan: "/donasi",
      });
    },
  })
);

// Selesai: buku sudah diserahkan. Buku "selesai" & pemberi donasi dapat poin
router.patch("/:id/selesai", wajibLogin, (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: () => true,
    pesanDilarang: "",
    dari: ["disetujui"],
    async jalankan(k, d) {
      await k.query("UPDATE buku SET status = 'selesai' WHERE id = $1", [d.buku_id]);
      await setStatus(k, d.id, "selesai");
      const { diberikan, terpotong, batasHarian } = await tambahPoinDenganBatas(k, {
        penggunaId: d.pemilik_id,
        jumlah: POIN_DONATUR,
        sumber: "donasi",
        referensiId: d.id,
      });

      const infoPoin =
        diberikan === 0
          ? `Batas ${batasHarian} Book Point harian sudah tercapai.`
          : terpotong
            ? `Kamu memperoleh +${diberikan} Book Point (batas ${batasHarian} poin harian tercapai).`
            : `Kamu memperoleh +${diberikan} Book Point.`;

      for (const penggunaId of [d.pemilik_id, d.peminta_id]) {
        const pesan = penggunaId === d.pemilik_id
          ? `Donasi buku "${d.buku_judul}" telah selesai. ${infoPoin}`
          : `Donasi buku "${d.buku_judul}" telah selesai. Buku telah diserahkan oleh donatur.`;

        await buatNotifikasi(k, {
          pengguna_id: penggunaId,
          judul: "Donasi selesai",
          pesan,
          jenis: "donasi_selesai",
          referensi_id: d.id,
          tautan: "/donasi",
        });
      }

    },
  })
);

export default router;

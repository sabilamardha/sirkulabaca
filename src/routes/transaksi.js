import { Router } from "express";
import rateLimit from "express-rate-limit";
import { pool } from "../db/pool.js";
import { denganTransaksi } from "../db/transaksi.js";
import { tambahPoinDenganBatas } from "../db/poin.js";
import { buatNotifikasi } from "../services/notifikasi.js";
import { wajibLogin } from "../middleware/auth.js";

const router = Router();
router.use(wajibLogin);

// Aturan bisnis (mudah diubah di sini)
const PERSEN_BIAYA_LAYANAN = 5; // biaya layanan platform, dibebankan ke pembeli
const POIN_TRANSAKSI = 5; // poin untuk penjual dan pembeli saat transaksi selesai

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

const SELECT_TRX = `
  SELECT t.id, t.status, t.harga, t.biaya_layanan, t.dibuat_pada, t.pembeli_id, t.penjual_id,
         t.metode_pembayaran, t.status_pembayaran, t.snap_redirect_url, t.dibayar_pada,
         b.id AS buku_id, b.judul AS buku_judul, b.foto_url AS buku_foto,
         pb.nama AS pembeli_nama, pj.nama AS penjual_nama,
         bp.nama AS book_point_nama, bp.kota AS book_point_kota, bp.alamat AS book_point_alamat
  FROM transaksi t
  JOIN buku b ON b.id = t.buku_id
  JOIN pengguna pb ON pb.id = t.pembeli_id
  JOIN pengguna pj ON pj.id = t.penjual_id
  LEFT JOIN book_point bp ON bp.id = t.book_point_id`;

const denganPeran = (baris, idSaya) => ({
  ...baris,
  peran: baris.penjual_id === idSaya ? "penjual" : "pembeli",
});

const batasBeli = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { kode: "TERLALU_BANYAK", pesan: "Terlalu banyak pesanan. Coba lagi nanti." } },
});

// ---------- GET /api/transaksi/saya ----------
router.get("/saya", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `${SELECT_TRX}
       WHERE t.pembeli_id = $1 OR t.penjual_id = $1
       ORDER BY t.dibuat_pada DESC, t.id DESC`,
      [req.pengguna.id]
    );
    const data = rows.map((r) => denganPeran(r, req.pengguna.id));
    res.json({
      masuk: data.filter((r) => r.peran === "penjual"),
      keluar: data.filter((r) => r.peran === "pembeli"),
    });
  } catch (err) {
    next(err);
  }
});

// ---------- POST /api/transaksi  (ajukan beli) ----------
router.post("/", batasBeli, async (req, res, next) => {
  try {
    const bukuId = Number(req.body?.buku_id);
    if (!Number.isInteger(bukuId) || bukuId < 1)
      throw galat(400, "DATA_TIDAK_VALID", "Pilih buku yang ingin dibeli.");

    const bpMentah = req.body?.book_point_id;
    const bookPointId = bpMentah === undefined || bpMentah === null || bpMentah === "" ? null : Number(bpMentah);
    if (bookPointId !== null && (!Number.isInteger(bookPointId) || bookPointId < 1))
      throw galat(400, "DATA_TIDAK_VALID", "Book Point tidak valid.");

    const id = await denganTransaksi(async (k) => {
      const { rows } = await k.query(
        "SELECT id, pemilik_id, judul, tipe, harga, status, status_verifikasi FROM buku WHERE id = $1 FOR UPDATE",
        [bukuId]
      );
      const b = rows[0];

      if (!b || b.status_verifikasi !== "disetujui" || b.tipe !== "jual")
        throw galat(404, "NOT_FOUND", "Buku yang dijual tidak ditemukan.");
      if (b.status !== "tersedia")
        throw galat(409, "TIDAK_TERSEDIA", "Buku ini sudah tidak tersedia.");
      if (b.pemilik_id === req.pengguna.id)
        throw galat(400, "DATA_TIDAK_VALID", "Kamu tidak bisa membeli bukumu sendiri.");

      if (bookPointId !== null) {
        const bp = await k.query("SELECT 1 FROM book_point WHERE id = $1", [bookPointId]);
        if (!bp.rowCount) throw galat(400, "DATA_TIDAK_VALID", "Book Point tidak ditemukan.");
      }

      const aktif = await k.query(
        "SELECT 1 FROM transaksi WHERE buku_id = $1 AND pembeli_id = $2 AND status IN ('menunggu','disetujui')",
        [bukuId, req.pengguna.id]
      );
      if (aktif.rowCount)
        throw galat(409, "SUDAH_DIAJUKAN", "Kamu sudah mengajukan pembelian untuk buku ini.");

      // harga diambil dari database, bukan dari kiriman pengguna
      const biaya = Math.round((b.harga * PERSEN_BIAYA_LAYANAN) / 100);
      const baru = await k.query(
        `INSERT INTO transaksi (buku_id, pembeli_id, penjual_id, harga, biaya_layanan, book_point_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [bukuId, req.pengguna.id, b.pemilik_id, b.harga, biaya, bookPointId]
      );
      await buatNotifikasi(k, {
        pengguna_id: b.pemilik_id,
        judul: "Pesanan buku baru",
        pesan: `Ada permintaan pembelian untuk buku "${b.judul}".`,
        jenis: "pesanan_baru",
        referensi_id: baru.rows[0].id,
        tautan: "/pesanan",
      });

      return baru.rows[0].id;
    });

    const { rows } = await pool.query(`${SELECT_TRX} WHERE t.id = $1`, [id]);
    res.status(201).json({ data: denganPeran(rows[0], req.pengguna.id) });
  } catch (err) {
    next(err);
  }
});

// ---------- Perubahan status ----------
async function ubahStatus(req, res, next, aturan) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw galat(404, "NOT_FOUND", "Pesanan tidak ditemukan.");

    await denganTransaksi(async (k) => {
      const { rows } = await k.query("SELECT * FROM transaksi WHERE id = $1 FOR UPDATE", [id]);
      const t = rows[0];
      const saya = req.pengguna.id;

      if (!t || (t.pembeli_id !== saya && t.penjual_id !== saya))
        throw galat(404, "NOT_FOUND", "Pesanan tidak ditemukan.");

      const peran = t.penjual_id === saya ? "penjual" : "pembeli";
      if (!aturan.peranBoleh(peran, t.status))
        throw galat(403, "DILARANG", aturan.pesanDilarang);
      if (!aturan.dari.includes(t.status))
        throw galat(409, "STATUS_TIDAK_COCOK", `Pesanan berstatus "${t.status}" sehingga aksi ini tidak bisa dilakukan.`);

      const buku = await k.query("SELECT id, judul, status FROM buku WHERE id = $1 FOR UPDATE", [t.buku_id]);
      await aturan.jalankan(k, t, buku.rows[0]);
    });

    const { rows } = await pool.query(`${SELECT_TRX} WHERE t.id = $1`, [id]);
    res.json({ data: denganPeran(rows[0], req.pengguna.id) });
  } catch (err) {
    next(err);
  }
}

const setStatus = (k, id, status) =>
  k.query("UPDATE transaksi SET status = $1 WHERE id = $2", [status, id]);

// Penjual menyetujui satu pembeli: buku "diproses", pesanan lain otomatis ditolak
router.patch("/:id/setujui", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p) => p === "penjual",
    pesanDilarang: "Hanya penjual yang bisa menyetujui pesanan.",
    dari: ["menunggu"],
    async jalankan(k, t, buku) {
      if (buku.status !== "tersedia")
        throw galat(409, "TIDAK_TERSEDIA", "Buku ini sudah tidak tersedia.");
      await k.query("UPDATE buku SET status = 'diproses' WHERE id = $1", [t.buku_id]);
      await setStatus(k, t.id, "disetujui");

      await buatNotifikasi(k, {
        pengguna_id: t.pembeli_id,
        judul: "Pesanan disetujui",
        pesan: `Penjual menyetujui pembelian buku "${buku.judul}".`,
        jenis: "pesanan_disetujui",
        referensi_id: t.id,
        tautan: "/pesanan",
      });

      const pesananLain = await k.query(
        `UPDATE transaksi SET status = 'ditolak'
         WHERE buku_id = $1 AND status = 'menunggu' AND id <> $2
         RETURNING id, pembeli_id`,
        [t.buku_id, t.id]
      );

      for (const pesanan of pesananLain.rows) {
        await buatNotifikasi(k, {
          pengguna_id: pesanan.pembeli_id,
          judul: "Pesanan tidak disetujui",
          pesan: `Buku "${buku.judul}" telah disetujui untuk pembeli lain sehingga pesanan kamu ditolak.`,
          jenis: "pesanan_ditolak",
          referensi_id: pesanan.id,
          tautan: "/pesanan",
        });
      }
    },
  })
);

router.patch("/:id/tolak", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p) => p === "penjual",
    pesanDilarang: "Hanya penjual yang bisa menolak pesanan.",
    dari: ["menunggu"],
    async jalankan(k, t, buku) {
      await setStatus(k, t.id, "ditolak");

      await buatNotifikasi(k, {
        pengguna_id: t.pembeli_id,
        judul: "Pesanan ditolak",
        pesan: `Penjual menolak permintaan pembelian buku "${buku.judul}".`,
        jenis: "pesanan_ditolak",
        referensi_id: t.id,
        tautan: "/pesanan",
      });
    },
  })
);

// Dibatalkan: pembeli boleh sebelum/sesudah disetujui, penjual hanya setelah disetujui
router.patch("/:id/batal", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: (p, status) => p === "pembeli" || status === "disetujui",
    pesanDilarang: "Kamu tidak bisa membatalkan pesanan ini.",
    dari: ["menunggu", "disetujui"],
    async jalankan(k, t, buku) {
      if (t.status === "disetujui")
        await k.query("UPDATE buku SET status = 'tersedia' WHERE id = $1 AND status = 'diproses'", [t.buku_id]);

      await setStatus(k, t.id, "dibatalkan");

      const penerima = t.pembeli_id === req.pengguna.id
        ? t.penjual_id
        : t.pembeli_id;

      await buatNotifikasi(k, {
        pengguna_id: penerima,
        judul: "Pesanan dibatalkan",
        pesan: `Pesanan buku "${buku.judul}" telah dibatalkan oleh pihak lainnya.`,
        jenis: "pesanan_dibatalkan",
        referensi_id: t.id,
        tautan: "/pesanan",
      });
    },
  })
);

// Selesai: buku sudah diserahterimakan & dibayar langsung. Kedua pihak dapat poin
router.patch("/:id/selesai", (req, res, next) =>
  ubahStatus(req, res, next, {
    peranBoleh: () => true,
    pesanDilarang: "",
    dari: ["disetujui"],
    async jalankan(k, t, buku) {
      await k.query("UPDATE buku SET status = 'selesai' WHERE id = $1", [t.buku_id]);
      await setStatus(k, t.id, "selesai");

      const pihak = [t.pembeli_id, t.penjual_id].sort((a, b) => a - b);
      for (const penggunaId of pihak) {
        const { diberikan, terpotong, batasHarian } = await tambahPoinDenganBatas(k, {
          penggunaId,
          jumlah: POIN_TRANSAKSI,
          sumber: "transaksi",
          referensiId: t.id,
        });

        const infoPoin =
          diberikan === 0
            ? `Batas ${batasHarian} poin harian sudah tercapai.`
            : terpotong
              ? `Kamu mendapatkan +${diberikan} poin (batas ${batasHarian} poin harian tercapai).`
              : `Kamu mendapatkan +${diberikan} poin.`;

        await buatNotifikasi(k, {
          pengguna_id: penggunaId,
          judul: "Transaksi selesai",
          pesan: `Transaksi pembelian buku "${buku.judul}" telah selesai. ${infoPoin}`,
          jenis: "pesanan_selesai",
          referensi_id: t.id,
          tautan: "/pesanan",
        });
      }
    },
  })
);

export default router;

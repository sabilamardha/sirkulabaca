import { Router } from "express";
import { pool } from "../db/pool.js";
import { denganTransaksi } from "../db/transaksi.js";
import { config } from "../config.js";
import { wajibLogin } from "../middleware/auth.js";
import { buatNotifikasi } from "../services/notifikasi.js";
import {
  buatTransaksiSnap,
  midtransAktif,
  petakanStatusPembayaran,
  verifikasiSignatureMidtrans,
} from "../services/midtrans.js";

const router = Router();

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

// GET /api/pembayaran/status — cek apakah pembayaran online aktif (publik)
router.get("/status", (req, res) => {
  res.json({
    aktif: midtransAktif(),
    isProduction: config.midtransIsProduction,
  });
});

// POST /api/pembayaran/webhook — menerima callback status dari Midtrans (verifikasi SHA-512)
router.post("/webhook", async (req, res, next) => {
  try {
    const body = req.body ?? {};
    const valid = verifikasiSignatureMidtrans(body);
    if (!valid) {
      throw galat(403, "SIGNATURE_TIDAK_VALID", "Signature webhook Midtrans tidak valid.");
    }

    const orderId = String(body.order_id);
    const statusBaru = petakanStatusPembayaran(body.transaction_status, body.fraud_status);
    if (!statusBaru) {
      return res.json({ status: "diabaikan" });
    }

    await denganTransaksi(async (k) => {
      const { rows } = await k.query(
        `SELECT t.id, t.pembeli_id, t.penjual_id, t.status_pembayaran, b.judul AS buku_judul
         FROM transaksi t
         JOIN buku b ON b.id = t.buku_id
         WHERE t.midtrans_order_id = $1
         FOR UPDATE OF t`,
        [orderId]
      );
      const t = rows[0];
      if (!t) return;

      // Jangan menurunkan status yang sudah lunas
      if (t.status_pembayaran === "lunas" && statusBaru !== "lunas") return;

      const berubahKeLunas = t.status_pembayaran !== "lunas" && statusBaru === "lunas";

      await k.query(
        `UPDATE transaksi
         SET status_pembayaran = $1,
             dibayar_pada = CASE WHEN $1 = 'lunas' THEN COALESCE(dibayar_pada, NOW()) ELSE dibayar_pada END
         WHERE id = $2`,
        [statusBaru, t.id]
      );

      if (berubahKeLunas) {
        await buatNotifikasi(k, {
          pengguna_id: t.pembeli_id,
          judul: "Pembayaran berhasil",
          pesan: `Pembayaran online untuk buku "${t.buku_judul}" sudah lunas. Silakan lanjutkan serah terima.`,
          jenis: "pembayaran_lunas",
          referensi_id: t.id,
          tautan: "/pesanan",
        });
        await buatNotifikasi(k, {
          pengguna_id: t.penjual_id,
          judul: "Pembayaran diterima",
          pesan: `Pembeli telah melunasi pembayaran online untuk buku "${t.buku_judul}". Silakan lanjutkan serah terima.`,
          jenis: "pembayaran_lunas",
          referensi_id: t.id,
          tautan: "/pesanan",
        });
      }
    });

    res.json({ status: "ok" });
  } catch (err) {
    next(err);
  }
});

// POST /api/pembayaran/:transaksiId/snap — buat/ambil URL checkout Midtrans Snap
router.post("/:transaksiId/snap", wajibLogin, async (req, res, next) => {
  try {
    const id = Number(req.params.transaksiId);
    if (!Number.isInteger(id) || id < 1) {
      throw galat(404, "NOT_FOUND", "Transaksi tidak ditemukan.");
    }

    const { rows } = await pool.query(
      `SELECT t.id, t.pembeli_id, t.status, t.harga, t.biaya_layanan,
              t.status_pembayaran, t.midtrans_order_id, t.snap_redirect_url,
              b.judul AS buku_judul,
              pb.nama AS pembeli_nama, pb.email AS pembeli_email
       FROM transaksi t
       JOIN buku b ON b.id = t.buku_id
       JOIN pengguna pb ON pb.id = t.pembeli_id
       WHERE t.id = $1`,
      [id]
    );
    const t = rows[0];
    if (!t) throw galat(404, "NOT_FOUND", "Transaksi tidak ditemukan.");
    if (t.pembeli_id !== req.pengguna.id) {
      throw galat(403, "DILARANG", "Hanya pembeli yang dapat melakukan pembayaran.");
    }
    if (t.status !== "disetujui") {
      throw galat(409, "STATUS_TIDAK_VALID", "Pembayaran online hanya tersedia setelah pesanan disetujui penjual.");
    }
    if (t.status_pembayaran === "lunas") {
      throw galat(409, "SUDAH_LUNAS", "Transaksi ini sudah dibayar.");
    }

    // Jika URL Snap sebelumnya masih menunggu, gunakan kembali
    if (t.status_pembayaran === "menunggu" && t.snap_redirect_url && t.midtrans_order_id) {
      return res.json({
        data: {
          order_id: t.midtrans_order_id,
          redirect_url: t.snap_redirect_url,
        },
      });
    }

    const orderId = `SB-${t.id}-${Date.now()}`;
    const total = Number(t.harga) + Number(t.biaya_layanan);

    const snap = await buatTransaksiSnap({
      orderId,
      total,
      judulBuku: t.buku_judul,
      namaPembeli: t.pembeli_nama,
      emailPembeli: t.pembeli_email,
    });

    await pool.query(
      `UPDATE transaksi
       SET metode_pembayaran = 'online',
           status_pembayaran = 'menunggu',
           midtrans_order_id = $1,
           snap_redirect_url = $2
       WHERE id = $3`,
      [orderId, snap.redirect_url, t.id]
    );

    res.json({
      data: {
        order_id: orderId,
        redirect_url: snap.redirect_url,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;

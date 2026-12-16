import crypto from "node:crypto";
import { config } from "../config.js";

export function midtransAktif() {
  return Boolean(config.midtransServerKey);
}

export function urlSnapMidtrans() {
  return config.midtransIsProduction
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
}

/**
 * Memverifikasi signature SHA-512 dari webhook Midtrans secara constant-time.
 */
export function verifikasiSignatureMidtrans({ order_id, status_code, gross_amount, signature_key }) {
  if (!config.midtransServerKey || !order_id || !status_code || !gross_amount || !signature_key) {
    return false;
  }
  const mentah = `${order_id}${status_code}${gross_amount}${config.midtransServerKey}`;
  const diharap = crypto.createHash("sha512").update(mentah).digest("hex");
  const bufDiharap = Buffer.from(diharap, "utf8");
  const bufMasuk = Buffer.from(String(signature_key), "utf8");
  if (bufDiharap.length !== bufMasuk.length) return false;
  return crypto.timingSafeEqual(bufDiharap, bufMasuk);
}

export function petakanStatusPembayaran(transactionStatus, fraudStatus) {
  if (transactionStatus === "capture") {
    return fraudStatus === "challenge" ? "menunggu" : "lunas";
  }
  if (transactionStatus === "settlement") return "lunas";
  if (transactionStatus === "pending") return "menunggu";
  if (transactionStatus === "expire") return "kadaluarsa";
  if (transactionStatus === "deny" || transactionStatus === "cancel" || transactionStatus === "failure") {
    return "gagal";
  }
  return null;
}

/**
 * Membuat sesi pembayaran Midtrans Snap dan mengembalikan { token, redirect_url }.
 */
export async function buatTransaksiSnap(
  { orderId, total, judulBuku, namaPembeli, emailPembeli },
  { fetchImpl = fetch } = {}
) {
  if (!midtransAktif()) {
    throw Object.assign(
      new Error("Pembayaran online belum diaktifkan di server (MIDTRANS_SERVER_KEY kosong)."),
      { status: 503, kode: "PEMBAYARAN_BELUM_AKTIF" }
    );
  }

  const auth = Buffer.from(`${config.midtransServerKey}:`).toString("base64");
  const res = await fetchImpl(urlSnapMidtrans(), {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      transaction_details: {
        order_id: orderId,
        gross_amount: total,
      },
      item_details: [
        {
          id: orderId,
          price: total,
          quantity: 1,
          name: String(judulBuku || "Pembelian Buku").slice(0, 50),
        },
      ],
      customer_details: {
        first_name: String(namaPembeli || "Pembeli").slice(0, 50),
        email: emailPembeli || undefined,
      },
      callbacks: {
        finish: `${config.appUrl}/pesanan`,
      },
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.redirect_url) {
    const pesan = data?.error_messages?.join(", ") || `Midtrans HTTP ${res.status}`;
    throw Object.assign(new Error(`Gagal membuat pembayaran Midtrans: ${pesan}`), {
      status: 502,
      kode: "MIDTRANS_ERROR",
    });
  }

  return { token: data.token ?? null, redirect_url: data.redirect_url };
}

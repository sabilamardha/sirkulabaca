// Membaca pengaturan dari .env dan menolak start jika ada yang tidak aman/hilang
import { fileURLToPath } from "node:url";

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 20 || jwtSecret.startsWith("ganti-dengan")) {
  throw new Error(
    "JWT_SECRET belum diisi dengan benar di .env (minimal 20 karakter acak)."
  );
}

const bacaTrustProxy = (nilai) => {
  const bersih = String(nilai ?? "").trim().toLowerCase();
  if (!bersih || bersih === "false" || bersih === "0") return false;
  if (bersih === "true") return true;
  if (/^\d+$/.test(bersih)) return Number(bersih);
  return nilai.trim();
};

export const config = {
  jwtSecret,
  jwtBerlaku: "7d",
  // folder foto buku (di root proyek)
  folderUnggah: fileURLToPath(new URL("../uploads", import.meta.url)),
  // hasil build frontend (npm run build), dilayani server bila ada
  folderDist: fileURLToPath(new URL("../frontend/dist", import.meta.url)),
  produksi: process.env.NODE_ENV === "production",
  trustProxy: bacaTrustProxy(process.env.TRUST_PROXY),
  resendApiKey: String(process.env.RESEND_API_KEY ?? "").trim(),
  emailFrom: String(process.env.EMAIL_FROM ?? "").trim(),
  appUrl: String(process.env.APP_URL ?? "http://localhost:5173").trim().replace(/\/+$/, ""),
  waApiUrl: String(process.env.WA_API_URL ?? "https://api.fonnte.com/send").trim(),
  waApiToken: String(process.env.WA_API_TOKEN ?? "").trim(),
  midtransServerKey: String(process.env.MIDTRANS_SERVER_KEY ?? "").trim(),
  midtransClientKey: String(process.env.MIDTRANS_CLIENT_KEY ?? "").trim(),
  midtransIsProduction: String(process.env.MIDTRANS_IS_PRODUCTION ?? "false").trim().toLowerCase() === "true",
};

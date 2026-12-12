// Membaca pengaturan dari .env dan menolak start jika ada yang tidak aman/hilang
import { fileURLToPath } from "node:url";

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 20 || jwtSecret.startsWith("ganti-dengan")) {
  throw new Error(
    "JWT_SECRET belum diisi dengan benar di .env (minimal 20 karakter acak)."
  );
}

export const config = {
  jwtSecret,
  jwtBerlaku: "7d",
  // folder foto buku (di root proyek)
  folderUnggah: fileURLToPath(new URL("../uploads", import.meta.url)),
  // hasil build frontend (npm run build), dilayani server bila ada
  folderDist: fileURLToPath(new URL("../frontend/dist", import.meta.url)),
  produksi: process.env.NODE_ENV === "production",
};

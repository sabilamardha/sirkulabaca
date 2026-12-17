import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { existsSync } from "node:fs";
import path from "node:path";
import healthRouter from "./routes/health.js";
import authRouter from "./routes/auth.js";
import kategoriRouter from "./routes/kategori.js";
import bukuRouter from "./routes/buku.js";
import pertukaranRouter from "./routes/pertukaran.js";
import donasiRouter from "./routes/donasi.js";
import bookPointRouter from "./routes/book-point.js";
import transaksiRouter from "./routes/transaksi.js";
import adminRouter from "./routes/admin.js";
import dashboardRouter from "./routes/dashboard.js";
import notifikasiRouter from "./routes/notifikasi.js";
import ulasanRouter from "./routes/ulasan.js";
import pesanRouter from "./routes/pesan.js";
import pembayaranRouter from "./routes/pembayaran.js";
import { config } from "./config.js";
import { tanganiError, routeTidakDitemukan } from "./middleware/error-handler.js";

const app = express();

if (config.trustProxy !== false) {
  app.set("trust proxy", config.trustProxy);
}

app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        // blob: dipakai pratinjau foto sebelum diunggah; domain tile dipakai peta Book Point
        "img-src": [
          "'self'",
          "data:",
          "blob:",
          "https://*.tile.openstreetmap.org",
          "https://*.arcgisonline.com",
          "https://*.basemaps.cartocdn.com",
        ],
        // di localhost (http) browser tertentu gagal memuat aset bila dipaksa https
        "upgrade-insecure-requests": config.produksi ? [] : null,
      },
    },
  })
);
app.use(express.json({ limit: "20kb" }));

// Foto buku yang diunggah (hanya dibaca, tidak bisa dieksekusi)
app.use("/uploads", express.static(config.folderUnggah, { index: false, maxAge: "7d" }));

// Batas umum untuk seluruh API (per alamat IP)
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 600,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: { kode: "TERLALU_BANYAK", pesan: "Terlalu banyak permintaan. Coba lagi nanti." } },
  })
);

// Semua endpoint API diawali /api
app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/kategori", kategoriRouter);
app.use("/api/buku", bukuRouter);
app.use("/api/pertukaran", pertukaranRouter);
app.use("/api/donasi", donasiRouter);
app.use("/api/book-point", bookPointRouter);
app.use("/api/transaksi", transaksiRouter);
app.use("/api/admin", adminRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/notifikasi", notifikasiRouter);
app.use("/api/ulasan", ulasanRouter);
app.use("/api/pesan", pesanRouter);
app.use("/api/pembayaran", pembayaranRouter);

app.use("/api", routeTidakDitemukan);

// Produksi: layani hasil build frontend. Alamat selain /api dan /uploads dikembalikan ke
// index.html supaya Vue Router yang menentukan halamannya (mis. buka langsung /jelajahi)
if (existsSync(path.join(config.folderDist, "index.html"))) {
  app.use(express.static(config.folderDist, { index: false, maxAge: "1h" }));
  app.get(/^\/(?!api\/|uploads\/).*/, (req, res) => {
    res.sendFile(path.join(config.folderDist, "index.html"));
  });
}

app.use(tanganiError);

export default app;
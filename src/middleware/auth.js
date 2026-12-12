import jwt from "jsonwebtoken";
import { config } from "../config.js";

function galat(status, kode, pesan) {
  return Object.assign(new Error(pesan), { status, kode });
}

// Wajib login: membaca header "Authorization: Bearer <token>"
export function wajibLogin(req, res, next) {
  const header = req.headers.authorization ?? "";
  const [skema, token] = header.split(" ");

  if (skema !== "Bearer" || !token) {
    return next(galat(401, "BELUM_LOGIN", "Silakan login terlebih dahulu."));
  }

  try {
    const isi = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
    req.pengguna = { id: Number(isi.sub), peran: isi.peran };
    next();
  } catch {
    next(galat(401, "TOKEN_TIDAK_VALID", "Sesi tidak valid atau sudah berakhir."));
  }
}

// Hanya admin (dipakai setelah wajibLogin)
export function hanyaAdmin(req, res, next) {
  if (req.pengguna?.peran !== "admin") {
    return next(galat(403, "DILARANG", "Hanya admin yang boleh mengakses ini."));
  }
  next();
}

// Login tidak wajib: kalau ada token valid, isi req.pengguna; kalau tidak, lanjut sebagai tamu
export function opsionalLogin(req, res, next) {
  const [skema, token] = (req.headers.authorization ?? "").split(" ");
  if (skema === "Bearer" && token) {
    try {
      const isi = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
      req.pengguna = { id: Number(isi.sub), peran: isi.peran };
    } catch {
      // token rusak diabaikan, dianggap tamu
    }
  }
  next();
}

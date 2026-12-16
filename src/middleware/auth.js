import jwt from "jsonwebtoken";
import { config } from "../config.js";
import { pool } from "../db/pool.js";

export const NAMA_COOKIE_SESI = "sirkulabaca_token";

function galat(status, kode, pesan) {
  return Object.assign(new Error(pesan), { status, kode });
}

export function bacaCookie(headerCookie, nama) {
  if (!headerCookie || typeof headerCookie !== "string") return null;
  const bagian = headerCookie.split(";");
  for (const item of bagian) {
    const idx = item.indexOf("=");
    if (idx === -1) continue;
    const kunci = item.slice(0, idx).trim();
    if (kunci === nama) {
      try {
        return decodeURIComponent(item.slice(idx + 1).trim());
      } catch {
        return item.slice(idx + 1).trim();
      }
    }
  }
  return null;
}

export function ambilTokenDariRequest(req) {
  const dariCookie = bacaCookie(req.headers.cookie, NAMA_COOKIE_SESI);
  if (dariCookie) return dariCookie;

  const header = req.headers.authorization ?? "";
  const [skema, token] = header.split(" ");
  if (skema === "Bearer" && token) return token;

  return null;
}

export function opsiCookieSesi() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: config.produksi,
    path: "/",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
}

// Wajib login: membaca token dari cookie HttpOnly (atau fallback Bearer header)
export async function wajibLogin(req, res, next) {
  const token = ambilTokenDariRequest(req);

  if (!token) {
    return next(galat(401, "BELUM_LOGIN", "Silakan login terlebih dahulu."));
  }

  let isi;
  try {
    isi = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
  } catch {
    res.clearCookie(NAMA_COOKIE_SESI, { path: "/" });
    return next(galat(401, "TOKEN_TIDAK_VALID", "Sesi tidak valid atau sudah berakhir."));
  }

  try {
    const id = Number(isi.sub);
    const { rows } = await pool.query("SELECT peran, aktif FROM pengguna WHERE id = $1", [id]);
    if (!rows[0]) {
      res.clearCookie(NAMA_COOKIE_SESI, { path: "/" });
      return next(galat(401, "TOKEN_TIDAK_VALID", "Akun tidak ditemukan."));
    }
    if (!rows[0].aktif) {
      res.clearCookie(NAMA_COOKIE_SESI, { path: "/" });
      return next(galat(403, "AKUN_NONAKTIF", "Akun kamu telah dinonaktifkan oleh admin."));
    }
    req.pengguna = { id, peran: rows[0].peran };
    next();
  } catch (err) {
    next(err);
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
  const token = ambilTokenDariRequest(req);
  if (token) {
    try {
      const isi = jwt.verify(token, config.jwtSecret, { algorithms: ["HS256"] });
      req.pengguna = { id: Number(isi.sub), peran: isi.peran };
    } catch {
      // token rusak diabaikan, dianggap tamu
    }
  }
  next();
}

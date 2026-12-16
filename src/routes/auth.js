import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import { pool } from "../db/pool.js";
import { config } from "../config.js";
import {
  NAMA_COOKIE_SESI,
  opsiCookieSesi,
  wajibLogin,
} from "../middleware/auth.js";

const router = Router();

// Batasi percobaan login/daftar agar sulit ditebak paksa (brute force)
const batasAuth = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { kode: "TERLALU_BANYAK", pesan: "Terlalu banyak percobaan. Coba lagi nanti." } },
});

const galat = (status, kode, pesan) =>
  Object.assign(new Error(pesan), { status, kode });

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Hash palsu untuk menyamakan waktu respon saat email tidak ditemukan
const HASH_PALSU = bcrypt.hashSync("tidak-dipakai", 10);

function bentukToken(p) {
  return jwt.sign({ peran: p.peran }, config.jwtSecret, {
    subject: String(p.id),
    expiresIn: config.jwtBerlaku,
    algorithm: "HS256",
  });
}

// Data pengguna yang aman dikirim ke browser (tanpa password_hash)
const publik = (p) => ({
  id: p.id,
  nama: p.nama,
  email: p.email,
  peran: p.peran,
  kota: p.kota,
  no_hp: p.no_hp,
  poin: p.poin,
});

// POST /api/auth/register
router.post("/register", batasAuth, async (req, res, next) => {
  try {
    const nama = String(req.body?.nama ?? "").trim();
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const sandi = String(req.body?.password ?? "");
    const kota = String(req.body?.kota ?? "").trim() || null;

    if (nama.length < 2 || nama.length > 100)
      throw galat(400, "DATA_TIDAK_VALID", "Nama harus 2–100 karakter.");
    if (!POLA_EMAIL.test(email) || email.length > 150)
      throw galat(400, "DATA_TIDAK_VALID", "Format email tidak valid.");
    if (sandi.length < 8 || sandi.length > 72)
      throw galat(400, "DATA_TIDAK_VALID", "Password harus 8–72 karakter.");
    if (kota && kota.length > 80)
      throw galat(400, "DATA_TIDAK_VALID", "Nama kota terlalu panjang.");

    const hash = await bcrypt.hash(sandi, 10);

    // peran selalu 'user'; admin hanya dibuat lewat seed/database
    const { rows } = await pool.query(
      `INSERT INTO pengguna (nama, email, password_hash, kota)
       VALUES ($1, $2, $3, $4)
       RETURNING id, nama, email, peran, kota, no_hp, poin`,
      [nama, email, hash, kota]
    );

    res.cookie(NAMA_COOKIE_SESI, bentukToken(rows[0]), opsiCookieSesi());
    res.status(201).json({ pengguna: publik(rows[0]) });
  } catch (err) {
    if (err.code === "23505")
      return next(galat(409, "EMAIL_SUDAH_ADA", "Email sudah terdaftar."));
    next(err);
  }
});

// POST /api/auth/login
router.post("/login", batasAuth, async (req, res, next) => {
  try {
    const email = String(req.body?.email ?? "").trim().toLowerCase();
    const sandi = String(req.body?.password ?? "");

    const { rows } = await pool.query(
      `SELECT id, nama, email, peran, aktif, kota, no_hp, poin, password_hash
       FROM pengguna WHERE email = $1`,
      [email]
    );
    const p = rows[0];

    // Selalu jalankan compare, dan beri pesan sama, supaya tidak membocorkan
    // apakah emailnya terdaftar atau tidak
    const cocok = await bcrypt.compare(sandi, p?.password_hash ?? HASH_PALSU);
    if (!p || !cocok)
      throw galat(401, "LOGIN_GAGAL", "Email atau password salah.");
    if (!p.aktif)
      throw galat(403, "AKUN_NONAKTIF", "Akun kamu telah dinonaktifkan oleh admin.");

    res.cookie(NAMA_COOKIE_SESI, bentukToken(p), opsiCookieSesi());
    res.json({ pengguna: publik(p) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout  (hapus cookie sesi HttpOnly)
router.post("/logout", (req, res) => {
  res.clearCookie(NAMA_COOKIE_SESI, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.produksi,
    path: "/",
  });
  res.json({ pesan: "Berhasil logout." });
});

// GET /api/auth/me  (cek sesi + ambil data terbaru)
router.get("/me", wajibLogin, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      "SELECT id, nama, email, peran, kota, no_hp, poin FROM pengguna WHERE id = $1",
      [req.pengguna.id]
    );
    if (!rows[0])
      throw galat(401, "TOKEN_TIDAK_VALID", "Akun tidak ditemukan.");
    res.json({ pengguna: publik(rows[0]) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auth/profil  (ubah nama, kota, no. HP milik sendiri)
router.patch("/profil", wajibLogin, async (req, res, next) => {
  try {
    // Field yang tidak dikirim dibiarkan seperti semula
    const sekarang = (await pool.query("SELECT nama, kota, no_hp FROM pengguna WHERE id = $1", [req.pengguna.id])).rows[0];
    const ada = (k) => req.body !== undefined && req.body !== null && k in req.body;
    const nama = ada("nama") ? String(req.body.nama ?? "").trim() : sekarang.nama;
    const kota = ada("kota") ? String(req.body.kota ?? "").trim() || null : sekarang.kota;
    const noHp = ada("no_hp") ? String(req.body.no_hp ?? "").trim() || null : sekarang.no_hp;

    if (nama.length < 2 || nama.length > 100)
      throw galat(400, "DATA_TIDAK_VALID", "Nama harus 2–100 karakter.");
    if (kota && kota.length > 80)
      throw galat(400, "DATA_TIDAK_VALID", "Nama kota terlalu panjang.");
    if (noHp && !/^\+?[0-9][0-9 -]{6,18}[0-9]$/.test(noHp))
      throw galat(400, "DATA_TIDAK_VALID", "Nomor HP tidak valid (8–20 digit, boleh diawali +).");

    // yang diubah hanya baris milik pengguna yang login (id dari token)
    const { rows } = await pool.query(
      `UPDATE pengguna SET nama = $1, kota = $2, no_hp = $3 WHERE id = $4
       RETURNING id, nama, email, peran, kota, no_hp, poin`,
      [nama, kota, noHp, req.pengguna.id]
    );
    res.json({ pengguna: publik(rows[0]) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/auth/password  (ganti password, wajib menyebut password lama)
router.patch("/password", wajibLogin, batasAuth, async (req, res, next) => {
  try {
    const lama = String(req.body?.password_lama ?? "");
    const baru = String(req.body?.password_baru ?? "");

    if (baru.length < 8 || baru.length > 72)
      throw galat(400, "DATA_TIDAK_VALID", "Password baru harus 8–72 karakter.");

    const { rows } = await pool.query("SELECT password_hash FROM pengguna WHERE id = $1", [req.pengguna.id]);
    if (!rows[0] || !(await bcrypt.compare(lama, rows[0].password_hash)))
      throw galat(400, "PASSWORD_LAMA_SALAH", "Password lama tidak cocok.");

    const hash = await bcrypt.hash(baru, 10);
    await pool.query("UPDATE pengguna SET password_hash = $1 WHERE id = $2", [hash, req.pengguna.id]);
    res.json({ pesan: "Password berhasil diganti." });
  } catch (err) {
    next(err);
  }
});

export default router;

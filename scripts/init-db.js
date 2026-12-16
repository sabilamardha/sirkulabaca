import { readFile, readdir } from "node:fs/promises";
import bcrypt from "bcryptjs";
import { pool } from "../src/db/pool.js";

const baca = async (nama) =>
  (await readFile(new URL(`../database/${nama}`, import.meta.url), "utf8")).replace(/^\uFEFF/, "");

const daftarMigrasi = async () => {
  const folder = new URL("../database/migrations/", import.meta.url);
  const file = await readdir(folder).catch(() => []);
  return file.filter((nama) => nama.endsWith(".sql")).sort();
};

const AKUN = [
  { nama: "Admin SirkulaBaca", email: "admin@sirkulabaca.id", sandi: "Admin12345", peran: "admin", kota: "Padang" },
  { nama: "Shofi", email: "shofi@contoh.com", sandi: "shofi123", peran: "user", kota: "Padang" },
  { nama: "Salma", email: "salma@contoh.com", sandi: "salma123", peran: "user", kota: "Bukittinggi" },
  { nama: "Rival", email: "rival@contoh.com", sandi: "rival123", peran: "user", kota: "Padang" },
  { nama: "Agus", email: "agus@contoh.com", sandi: "agus123", peran: "user", kota: "Payakumbuh" },
];

const klien = await pool.connect();
try {
  await klien.query("BEGIN");
  await klien.query(await baca("01_schema.sql"));

  for (const a of AKUN) {
    const hash = await bcrypt.hash(a.sandi, 10);
    await klien.query(
      `INSERT INTO pengguna (nama, email, password_hash, peran, kota)
       VALUES ($1, $2, $3, $4, $5)`,
      [a.nama, a.email, hash, a.peran, a.kota]
    );
  }

  await klien.query(await baca("02_seed.sql"));

  for (const migrasi of await daftarMigrasi()) {
    await klien.query(await baca(`migrations/${migrasi}`));
  }

  await klien.query("COMMIT");
  console.log("Database berhasil dibuat ulang dan diisi data awal.");
} catch (err) {
  await klien.query("ROLLBACK");
  console.error("Gagal membuat database:", err.message);
  process.exitCode = 1;
} finally {
  klien.release();
  await pool.end();
}
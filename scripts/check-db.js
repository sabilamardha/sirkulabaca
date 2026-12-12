import { pool } from "../src/db/pool.js";

try {
  const { rows } = await pool.query("SELECT version()");
  console.log("Koneksi database BERHASIL:\n", rows[0].version);
} catch (err) {
  console.error("Koneksi database GAGAL:", err.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}

import pg from "pg";

// Pool = kumpulan koneksi ke database yang dipakai ulang
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
});

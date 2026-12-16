import { Router } from "express";
import { pool } from "../db/pool.js";

const router = Router();

// Cek server hidup
router.get("/", (req, res) => {
  res.json({ status: "ok", layanan: "sirkulabaca-api" });
});

// Cek server bisa bicara ke database
router.get("/db", async (req, res, next) => {
  try {
    const { rows } = await pool.query("SELECT NOW() AS waktu");
    res.json({ status: "ok", waktu_db: rows[0].waktu });
  } catch (err) {
    next(err);
  }
});

export default router;

import { pool } from "../db/pool.js";
import { emailAktif, kirimEmail } from "./email.js";
import { whatsappAktif, kirimWhatsApp } from "./whatsapp.js";

/**
 * Menyimpan notifikasi in-app di dalam transaksi DB, lalu menjadwalkan
 * pengiriman email (Resend) & WhatsApp (Fonnte) setelah transaksi berhasil di-COMMIT.
 */
export async function buatNotifikasi(klien, { pengguna_id, judul, pesan, jenis, referensi_id = null, tautan = null }) {
  await klien.query(
    `INSERT INTO notifikasi (pengguna_id, judul, pesan, jenis, referensi_id, tautan)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [pengguna_id, judul, pesan, jenis, referensi_id, tautan]
  );

  const kirimE = emailAktif();
  const kirimW = whatsappAktif();
  if (!kirimE && !kirimW) return;

  const tugasEksternal = async () => {
    try {
      const { rows } = await pool.query(
        "SELECT nama, email, no_hp FROM pengguna WHERE id = $1 AND aktif = TRUE",
        [pengguna_id]
      );
      const u = rows[0];
      if (!u) return;

      if (kirimE && u.email) {
        await kirimEmail({ ke: u.email, nama: u.nama, judul, pesan, tautan }).catch((err) => {
          console.error("Gagal mengirim email notifikasi:", err.message);
        });
      }

      if (kirimW && u.no_hp) {
        await kirimWhatsApp({ ke: u.no_hp, nama: u.nama, judul, pesan, tautan }).catch((err) => {
          console.error("Gagal mengirim WhatsApp notifikasi:", err.message);
        });
      }
    } catch (err) {
      console.error("Gagal menyiapkan notifikasi eksternal:", err.message);
    }
  };

  if (Array.isArray(klien._setelahCommit)) {
    klien._setelahCommit.push(tugasEksternal);
  } else {
    void tugasEksternal();
  }
}

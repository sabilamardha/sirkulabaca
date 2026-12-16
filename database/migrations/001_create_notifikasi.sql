CREATE TABLE IF NOT EXISTS notifikasi (
  id SERIAL PRIMARY KEY,
  pengguna_id INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  judul VARCHAR(150) NOT NULL,
  pesan TEXT NOT NULL,
  jenis VARCHAR(30) NOT NULL,
  referensi_id INTEGER,
  tautan VARCHAR(255),
  dibaca BOOLEAN NOT NULL DEFAULT FALSE,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifikasi_pengguna_terbaru
  ON notifikasi (pengguna_id, dibuat_pada DESC);

CREATE INDEX IF NOT EXISTS idx_notifikasi_belum_dibaca
  ON notifikasi (pengguna_id, dibaca)
  WHERE dibaca = FALSE;

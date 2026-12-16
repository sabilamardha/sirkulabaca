CREATE TABLE IF NOT EXISTS pesan (
  id          SERIAL PRIMARY KEY,
  pengirim_id INTEGER     NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  penerima_id INTEGER     NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  isi         TEXT        NOT NULL,
  dibaca      BOOLEAN     NOT NULL DEFAULT FALSE,
  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT pesan_tidak_ke_diri CHECK (pengirim_id <> penerima_id),
  CONSTRAINT pesan_isi_panjang CHECK (char_length(isi) BETWEEN 1 AND 2000)
);

CREATE INDEX IF NOT EXISTS idx_pesan_pasangan
  ON pesan (LEAST(pengirim_id, penerima_id), GREATEST(pengirim_id, penerima_id), dibuat_pada DESC);

CREATE INDEX IF NOT EXISTS idx_pesan_belum_dibaca
  ON pesan (penerima_id, dibaca)
  WHERE dibaca = FALSE;

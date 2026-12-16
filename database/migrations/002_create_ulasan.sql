CREATE TABLE IF NOT EXISTS ulasan (
  id SERIAL PRIMARY KEY,

  transaksi_id INTEGER REFERENCES transaksi(id) ON DELETE CASCADE,
  pertukaran_id INTEGER REFERENCES pertukaran(id) ON DELETE CASCADE,
  permintaan_donasi_id INTEGER REFERENCES permintaan_donasi(id) ON DELETE CASCADE,

  pengulas_id INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  dinilai_id INTEGER NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,

  rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  komentar TEXT,

  dibuat_pada TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT ulasan_satu_aktivitas CHECK (
    num_nonnulls(transaksi_id, pertukaran_id, permintaan_donasi_id) = 1
  ),

  CONSTRAINT ulasan_tidak_mengulas_diri CHECK (
    pengulas_id <> dinilai_id
  ),

  CONSTRAINT ulasan_komentar_panjang CHECK (
    komentar IS NULL OR char_length(komentar) <= 1000
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_ulasan_transaksi_pengulas
  ON ulasan (transaksi_id, pengulas_id)
  WHERE transaksi_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ulasan_pertukaran_pengulas
  ON ulasan (pertukaran_id, pengulas_id)
  WHERE pertukaran_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_ulasan_donasi_pengulas
  ON ulasan (permintaan_donasi_id, pengulas_id)
  WHERE permintaan_donasi_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_ulasan_dinilai
  ON ulasan (dinilai_id, dibuat_pada DESC);

CREATE INDEX IF NOT EXISTS idx_ulasan_pengulas
  ON ulasan (pengulas_id, dibuat_pada DESC);

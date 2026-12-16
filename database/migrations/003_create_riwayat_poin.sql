CREATE TABLE IF NOT EXISTS riwayat_poin (
  id           SERIAL PRIMARY KEY,
  pengguna_id  INTEGER     NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  jumlah       INTEGER     NOT NULL CHECK (jumlah > 0),
  sumber       VARCHAR(20) NOT NULL CHECK (sumber IN ('transaksi', 'pertukaran', 'donasi')),
  referensi_id INTEGER     NOT NULL,
  dibuat_pada  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_riwayat_poin_pengguna_harian
  ON riwayat_poin (pengguna_id, dibuat_pada DESC);

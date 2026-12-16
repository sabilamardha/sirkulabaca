ALTER TABLE transaksi
  ADD COLUMN IF NOT EXISTS metode_pembayaran VARCHAR(15) NOT NULL DEFAULT 'cod'
    CHECK (metode_pembayaran IN ('cod', 'online')),
  ADD COLUMN IF NOT EXISTS status_pembayaran VARCHAR(20) NOT NULL DEFAULT 'belum_bayar'
    CHECK (status_pembayaran IN ('belum_bayar', 'menunggu', 'lunas', 'gagal', 'kadaluarsa')),
  ADD COLUMN IF NOT EXISTS midtrans_order_id VARCHAR(100) UNIQUE,
  ADD COLUMN IF NOT EXISTS snap_redirect_url TEXT,
  ADD COLUMN IF NOT EXISTS dibayar_pada TIMESTAMPTZ;

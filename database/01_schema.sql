DROP TABLE IF EXISTS permintaan_donasi, pertukaran, transaksi, buku, book_point, kategori, pengguna CASCADE;

-- 1. PENGGUNA
CREATE TABLE pengguna (
  id            SERIAL PRIMARY KEY,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT         NOT NULL,
  peran         VARCHAR(10)  NOT NULL DEFAULT 'user' CHECK (peran IN ('user', 'admin')),
  kota          VARCHAR(80),
  no_hp         VARCHAR(20),
  poin          INTEGER      NOT NULL DEFAULT 0,
  dibuat_pada   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

-- 2. KATEGORI BUKU
CREATE TABLE kategori (
  id        SERIAL PRIMARY KEY,
  nama      VARCHAR(80) NOT NULL UNIQUE,
  deskripsi TEXT,
  ikon      VARCHAR(30)
);

-- 3. BOOK POINT (titik penyerahan & pengambilan buku)
CREATE TABLE book_point (
  id       SERIAL PRIMARY KEY,
  nama     VARCHAR(150) NOT NULL,
  kota     VARCHAR(80)  NOT NULL,
  alamat   TEXT         NOT NULL,
  jam_buka VARCHAR(50),
  layanan  TEXT[]       NOT NULL DEFAULT '{}'
);

-- 4. BUKU (satu tabel untuk tipe: jual, tukar, donasi)
CREATE TABLE buku (
  id                SERIAL PRIMARY KEY,
  pemilik_id        INTEGER      NOT NULL REFERENCES pengguna(id) ON DELETE CASCADE,
  kategori_id       INTEGER      NOT NULL REFERENCES kategori(id),
  judul             VARCHAR(200) NOT NULL,
  penulis           VARCHAR(150) NOT NULL,
  deskripsi         TEXT,
  kondisi           VARCHAR(20)  NOT NULL CHECK (kondisi IN ('Sangat Layak', 'Baik', 'Ada Catatan')),
  tipe              VARCHAR(10)  NOT NULL CHECK (tipe IN ('jual', 'tukar', 'donasi')),
  harga             INTEGER CHECK (harga >= 0),
  lokasi            VARCHAR(80),
  foto_url          TEXT,
  status            VARCHAR(12)  NOT NULL DEFAULT 'tersedia' CHECK (status IN ('tersedia', 'diproses', 'selesai')),
  status_verifikasi VARCHAR(12)  NOT NULL DEFAULT 'menunggu' CHECK (status_verifikasi IN ('menunggu', 'disetujui', 'ditolak')),
  unggulan          BOOLEAN      NOT NULL DEFAULT FALSE,
  dibuat_pada       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  -- buku tipe jual wajib punya harga, tipe lain tidak boleh
  CONSTRAINT cek_harga_sesuai_tipe CHECK (
    (tipe = 'jual' AND harga IS NOT NULL) OR (tipe <> 'jual' AND harga IS NULL)
  )
);
CREATE INDEX idx_buku_tipe_status ON buku (tipe, status, status_verifikasi);
CREATE INDEX idx_buku_pemilik     ON buku (pemilik_id);

-- 5. TRANSAKSI (jual beli)
CREATE TABLE transaksi (
  id            SERIAL PRIMARY KEY,
  buku_id       INTEGER NOT NULL REFERENCES buku(id),
  pembeli_id    INTEGER NOT NULL REFERENCES pengguna(id),
  penjual_id    INTEGER NOT NULL REFERENCES pengguna(id),
  harga         INTEGER NOT NULL CHECK (harga >= 0),
  biaya_layanan INTEGER NOT NULL DEFAULT 0 CHECK (biaya_layanan >= 0),
  book_point_id INTEGER REFERENCES book_point(id),
  status        VARCHAR(12) NOT NULL DEFAULT 'menunggu'
                CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'selesai', 'dibatalkan')),
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (pembeli_id <> penjual_id)
);

-- 6. PERTUKARAN (tukar buku dengan buku)
CREATE TABLE pertukaran (
  id                   SERIAL PRIMARY KEY,
  buku_diminta_id      INTEGER NOT NULL REFERENCES buku(id),
  buku_ditawarkan_id   INTEGER NOT NULL REFERENCES buku(id),
  peminta_id           INTEGER NOT NULL REFERENCES pengguna(id),
  pemilik_id           INTEGER NOT NULL REFERENCES pengguna(id),
  pesan                TEXT,
  book_point_id        INTEGER REFERENCES book_point(id),
  status               VARCHAR(12) NOT NULL DEFAULT 'menunggu'
                       CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'selesai', 'dibatalkan')),
  dibuat_pada          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (buku_diminta_id <> buku_ditawarkan_id),
  CHECK (peminta_id <> pemilik_id)
);

-- 7. PERMINTAAN DONASI (pengguna/komunitas meminta buku donasi)
CREATE TABLE permintaan_donasi (
  id            SERIAL PRIMARY KEY,
  buku_id       INTEGER NOT NULL REFERENCES buku(id) ON DELETE CASCADE,
  peminta_id    INTEGER NOT NULL REFERENCES pengguna(id),
  alasan        TEXT,
  book_point_id INTEGER REFERENCES book_point(id),
  status        VARCHAR(12) NOT NULL DEFAULT 'menunggu'
                CHECK (status IN ('menunggu', 'disetujui', 'ditolak', 'selesai', 'dibatalkan')),
  dibuat_pada   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (buku_id, peminta_id)
);

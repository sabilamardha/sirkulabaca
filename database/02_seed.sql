-- Data awal. Pengguna (admin & demo) dibuat oleh scripts/init-db.js karena butuh hash password.

INSERT INTO kategori (nama, deskripsi, ikon) VALUES
  ('Fiksi & Sastra',    'Novel, cerpen, dan bacaan naratif',          'book'),
  ('Pengembangan Diri', 'Habit, komunikasi, dan produktivitas',       'spark'),
  ('Bisnis & Ekonomi',  'Manajemen, keuangan, dan kewirausahaan',     'chart'),
  ('Akademik & Sains',  'Buku kuliah, riset, dan teknologi',          'cpu'),
  ('Anak & Keluarga',   'Cerita bergambar dan bacaan ramah anak',     'heart'),
  ('Seni & Budaya',     'Desain, arsitektur, dan esai budaya',        'pen');

INSERT INTO book_point (nama, kota, alamat, jam_buka, layanan) VALUES
  ('Book Point Kedai Kopi Aksara', 'Padang', 'Jl. Khatib Sulaiman No. 24, Padang', '09.00 – 21.00 WIB',
    ARRAY['Titik Tukar Buku', 'Drop-off Donasi', 'Pengambilan COD']),
  ('Book Point Ruang Baca Jam Gadang', 'Bukittinggi', 'Jl. Ahmad Yani No. 11, Bukittinggi', '10.00 – 20.00 WIB',
    ARRAY['Titik Tukar Buku', 'Pengambilan Donasi']),
  ('Book Point Komunitas Pustaka Payakumbuh', 'Payakumbuh', 'Jl. Soekarno-Hatta No. 45, Payakumbuh', '08.30 – 18.00 WIB',
    ARRAY['Drop-off Donasi', 'Titik Tukar Buku']);

INSERT INTO buku (pemilik_id, kategori_id, judul, penulis, kondisi, tipe, harga, lokasi, foto_url, status_verifikasi, unggulan) VALUES
  ((SELECT id FROM pengguna WHERE email = 'shofi@contoh.com'), (SELECT id FROM kategori WHERE nama = 'Pengembangan Diri'),
    'Filosofi Teras', 'Henry Manampiring', 'Sangat Layak', 'jual', 45000, 'Padang', '/covers/filosofi-teras.jpg', 'disetujui', TRUE),
  ((SELECT id FROM pengguna WHERE email = 'salma@contoh.com'), (SELECT id FROM kategori WHERE nama = 'Fiksi & Sastra'),
    'Hujan', 'Tere Liye', 'Baik', 'jual', 38000, 'Bukittinggi', '/covers/hujan.jpg', 'disetujui', TRUE),
  ((SELECT id FROM pengguna WHERE email = 'salma@contoh.com'), (SELECT id FROM kategori WHERE nama = 'Seni & Budaya'),
    'Ruang dan Cahaya', 'Arsitek Muda', 'Sangat Layak', 'tukar', NULL, 'Bukittinggi', NULL, 'disetujui', FALSE);

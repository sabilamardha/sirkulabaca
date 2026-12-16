ALTER TABLE book_point
  ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
  ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

UPDATE book_point
SET latitude = -0.9167, longitude = 100.3543
WHERE nama = 'Book Point Kedai Kopi Aksara' AND (latitude IS NULL OR longitude IS NULL);

UPDATE book_point
SET latitude = -0.3052, longitude = 100.3694
WHERE nama = 'Book Point Ruang Baca Jam Gadang' AND (latitude IS NULL OR longitude IS NULL);

UPDATE book_point
SET latitude = -0.2244, longitude = 100.6327
WHERE nama = 'Book Point Komunitas Pustaka Payakumbuh' AND (latitude IS NULL OR longitude IS NULL);

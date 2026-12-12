// Dipanggil otomatis jika ada error di route mana pun
export function tanganiError(err, req, res, next) {
  // Error dari upload (multer) dan JSON rusak termasuk kesalahan pemakai
  if (err.name === "MulterError") {
    err = Object.assign(new Error(
      err.code === "LIMIT_FILE_SIZE" ? "Ukuran foto maksimal 2 MB." : "Unggahan tidak valid."
    ), { status: 400, kode: "UNGGAHAN_TIDAK_VALID" });
  } else if (err.type === "entity.parse.failed") {
    err = Object.assign(new Error("Format data tidak valid."), { status: 400, kode: "DATA_TIDAK_VALID" });
  }
  const status = err.status ?? 500;
  if (status >= 500) console.error(err); // error 4xx adalah kesalahan pemakai, tak perlu dilog
  res.status(status).json({
    error: {
      kode: err.kode ?? "SERVER_ERROR",
      pesan: status === 500 ? "Terjadi kesalahan pada server." : err.message,
    },
  });
}

export function routeTidakDitemukan(req, res) {
  res.status(404).json({
    error: { kode: "NOT_FOUND", pesan: "Rute tidak ditemukan." },
  });
}

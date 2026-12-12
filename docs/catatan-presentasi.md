# Catatan Presentasi SirkulaBaca

## 1. Penjelasan singkat (30 detik)

> SirkulaBaca adalah website untuk menjual, menukar, dan mendonasikan buku bekas. Tujuannya
> menerapkan ekonomi sirkular: buku yang sudah selesai dibaca tidak menumpuk atau terbuang, tetapi
> berpindah ke pembaca berikutnya. Ada tiga jalur: jual beli, tukar, dan donasi, dengan Book Point
> sebagai titik serah terima.

## 2. Arsitektur

- **Tiga lapisan:** tampilan (Vue) -> API (Express) -> database (PostgreSQL).
- Frontend tidak menyentuh database langsung; semua lewat API `/api/...`.
- Satu tabel `buku` dipakai untuk tiga jenis layanan (`jual`, `tukar`, `donasi`), dibedakan kolom `tipe`.
  Ini menghindari tabel yang berulang. Transaksinya dipisah: `transaksi`, `pertukaran`, `permintaan_donasi`.
- **Pola yang sama** dipakai di ketiga alur: *menunggu -> disetujui -> selesai* (atau ditolak/dibatalkan).

## 3. Skenario demo (urutan yang disarankan)

1. **Beranda & Jelajahi**: tunjukkan katalog, pencarian, filter, dan detail buku.
2. **Daftar akun baru** lalu login (tunjukkan navbar berubah).
3. **Unggah buku** sebagai Shofi, lalu tunjukkan statusnya "menunggu verifikasi admin".
4. **Login admin** -> Panel Admin -> Verifikasi Buku -> Setujui.
5. **Jual beli**: login sebagai Rival, ajukan beli. Login sebagai Shofi, setujui lewat halaman Pesanan, tandai selesai.
6. **Tukar buku**: ajukan tukar dengan "Ruang dan Cahaya" (milik Salma), setujui sebagai Salma, selesai.
7. **Donasi**: unggah satu buku berjenis Donasi (lewat tombol di halaman Donasi), setujui sebagai admin, minta bukunya sebagai pengguna lain, setujui, tandai tersalurkan, lalu tunjukkan angka penyaluran naik.
8. **Dashboard**: tunjukkan poin dan aktivitas, lalu **Statistik admin** (dampak platform).

Tips: sebelum demo jalankan `npm run db:init` agar data bersih, siapkan satu foto sampul buku untuk diunggah (JPG/PNG, maksimal 2 MB), dan siapkan akun admin di jendela browser terpisah (mode incognito).

## 4. Kesesuaian dengan deskripsi proyek

| Di deskripsi proyek | Di aplikasi |
|---|---|
| Marketplace buku, pencarian, detail kondisi dan foto | Halaman Jelajahi Buku, unggah foto di Jual Buku |
| Tukar buku (unggah, cari, ajukan, setujui) | Halaman Tukar Buku |
| Donasi buku (donasi, permintaan, informasi penyaluran) | Halaman Donasi + statistik penyaluran |
| Book Point | Halaman Book Point, dipilih saat serah terima |
| Dashboard pengguna & admin | Dashboard, Panel Admin |
| Verifikasi buku, statistik dampak | Verifikasi di Panel Admin, tab Statistik |
| Komisi / biaya layanan | Biaya layanan 5% pada jual beli (tercatat per transaksi, total di statistik admin) |
| Kerja sama sekolah/kampus dan sponsorship | Belum berupa fitur (bersifat kerja sama non-teknis) |

## 5. Keputusan desain yang bisa dijelaskan

- **Kenapa buku harus diverifikasi admin?** Menjaga kualitas katalog dan mencegah unggahan tidak layak.
- **Kenapa buku jadi "diproses" saat disetujui?** Agar tidak ada dua orang yang mendapat buku yang sama, dan pengajuan lain otomatis ditolak.
- **Kenapa pakai transaksi database dan penguncian baris?** Jika dua orang menekan setuju bersamaan, hanya satu yang berhasil.
- **Kenapa harga tidak dikirim dari browser?** Browser bisa dimanipulasi; harga diambil dari database.
- **Kenapa tidak ada pembayaran online?** Untuk lingkup proyek, pembayaran langsung (COD) saat serah terima di Book Point; payment gateway dicatat sebagai pengembangan lanjutan.
- **Kenapa poin?** Mendorong kontribusi; donasi diberi poin paling besar karena tidak ada imbalan finansial.
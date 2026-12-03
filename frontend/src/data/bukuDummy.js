import fotoRakAsli from '../assets/rak-buku.jpg';
import sampul1 from '../assets/covers/filosofi-teras.jpg';
import sampul2 from '../assets/covers/hujan.jpg';
//import sampul3 from '../assets/covers/basis-data.jpg';
//import sampul4 from '../assets/covers/usaha-berkelanjutan.jpg';
//import sampul5 from '../assets/covers/kancil-jagung.jpg';
//import sampul6 from '../assets/covers/ruang-cahaya.jpg';

const buatSampulEditorial = (judul, kategori, aksen = '#2C1B20', kertas = '#FAF6F0') => {
  const aman = String(judul)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const katAman = String(kategori)
    .toUpperCase()
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  const barisJudul = [];
  const kata = aman.split(/\s+/);
  let barisAktif = '';

  for (const k of kata) {
    const calon = barisAktif ? `${barisAktif} ${k}` : k;
    if (calon.length <= 20) {
      barisAktif = calon;
    } else {
      if (barisAktif) barisJudul.push(barisAktif);
      barisAktif = k;
    }
    if (barisJudul.length === 3) break;
  }
  if (barisAktif && barisJudul.length < 3) {
    barisJudul.push(barisAktif);
  }

  const tspans = barisJudul
    .map((teks, idx) => `<tspan x="36" dy="${idx === 0 ? 0 : 30}">${teks}</tspan>`)
    .join('');

  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="360" height="520" viewBox="0 0 360 520">
      <rect width="360" height="520" fill="${kertas}" />
      <rect x="0" y="0" width="12" height="520" fill="${aksen}" fill-opacity="0.16" />
      <rect x="24" y="24" width="312" height="472" fill="none" stroke="${aksen}" stroke-opacity="0.22" stroke-width="1" />
      <text x="36" y="64" fill="${aksen}" fill-opacity="0.65" font-family="Inter, sans-serif" font-size="10" font-weight="600" letter-spacing="2.4">SIRKULA / BACA</text>
      <line x1="36" y1="82" x2="324" y2="82" stroke="${aksen}" stroke-opacity="0.16" stroke-width="1" />
      <text x="36" y="168" fill="${aksen}" font-family="Newsreader, Georgia, serif" font-size="25" font-weight="400">
        ${tspans}
      </text>
      <line x1="36" y1="432" x2="324" y2="432" stroke="${aksen}" stroke-opacity="0.16" stroke-width="1" />
      <text x="36" y="456" fill="${aksen}" fill-opacity="0.7" font-family="Inter, sans-serif" font-size="10" letter-spacing="2">${katAman}</text>
      <text x="36" y="476" fill="${aksen}" fill-opacity="0.55" font-family="Inter, sans-serif" font-size="10">Sirkulasi Buku Layak Baca</text>
    </svg>
  `.trim();

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

export const DATA_BUKU = [
  {
    id: 1,
    judul: 'Filosofi Teras',
    penulis: 'Henry Manampiring',
    kategori: 'Pengembangan Diri',
    harga: 45000,
    kondisi: 'Sangat Layak',
    lokasi: 'Padang',
    penjual: 'Rizky Pratama',
    tipe: 'jual',
    unggulan: true,
    terbaru: true,
    foto: sampul1,
    fotoFallback: fotoRakAsli,
  },
  {
    id: 2,
    judul: 'Hujan',
    penulis: 'Tere Liye',
    kategori: 'Fiksi & Sastra',
    harga: 38000,
    kondisi: 'Baik',
    lokasi: 'Bukittinggi',
    penjual: 'Ayu Lestari',
    tipe: 'jual',
    unggulan: true,
    terbaru: false,
    foto: sampul2,
    fotoFallback: fotoRakAsli,
  },
  {
    id: 3,
    judul: 'Dasar Sistem Basis Data',
    penulis: 'Dr. Hendra Saputra',
    kategori: 'Akademik & Sains',
    harga: 55000,
    kondisi: 'Ada Catatan',
    lokasi: 'Padang',
    penjual: 'Dina Maharani',
    tipe: 'jual',
    unggulan: true,
    terbaru: true,
    foto: buatSampulEditorial('Dasar Sistem Basis Data', 'Akademik & Sains', '#2A3E35', '#F3EFE8'),
    fotoFallback: fotoRakAsli,
  },
  {
    id: 4,
    judul: 'Membangun Usaha Kecil Berkelanjutan',
    penulis: 'Fajar Nugroho',
    kategori: 'Bisnis & Ekonomi',
    harga: 50000,
    kondisi: 'Sangat Layak',
    lokasi: 'Padang',
    penjual: 'Tari Wulandari',
    tipe: 'jual',
    unggulan: true,
    terbaru: false,
    foto: buatSampulEditorial('Membangun Usaha Kecil Berkelanjutan', 'Bisnis & Ekonomi', '#5A2E22', '#F7F2EA'),
    fotoFallback: fotoRakAsli,
  },
  {
    id: 5,
    judul: 'Kancil & Kebun Jagung',
    penulis: 'Siti Rahmah',
    kategori: 'Anak & Keluarga',
    harga: 0,
    kondisi: 'Sangat Layak',
    lokasi: 'Payakumbuh',
    penjual: 'Komunitas Rumah Baca',
    tipe: 'donasi',
    unggulan: false,
    terbaru: true,
    foto: buatSampulEditorial('Kancil & Kebun Jagung', 'Anak & Keluarga', '#354F3E', '#F8F4EC'),
    fotoFallback: fotoRakAsli,
  },
  {
    id: 6,
    judul: 'Ruang, Cahaya, dan Material',
    penulis: 'Galih Santoso',
    kategori: 'Seni & Budaya',
    harga: 60000,
    kondisi: 'Baik',
    lokasi: 'Padang',
    penjual: 'Bagas Kurniawan',
    tipe: 'tukar',
    unggulan: false,
    terbaru: true,
    foto: buatSampulEditorial('Ruang, Cahaya, dan Material', 'Seni & Budaya', '#3D2622', '#F5EFE6'),
    fotoFallback: fotoRakAsli,
  },
];

const MASTER_KATEGORI = [
  { nama: 'Fiksi & Sastra', deskripsi: 'Novel, cerpen, dan bacaan naratif', ikon: 'book', stokDasar: 118 },
  { nama: 'Pengembangan Diri', deskripsi: 'Habit, komunikasi, dan produktivitas', ikon: 'spark', stokDasar: 94 },
  { nama: 'Bisnis & Ekonomi', deskripsi: 'Manajemen, keuangan, dan kewirausahaan', ikon: 'chart', stokDasar: 142 },
  { nama: 'Akademik & Sains', deskripsi: 'Buku kuliah, riset, dan teknologi', ikon: 'cpu', stokDasar: 176 },
  { nama: 'Anak & Keluarga', deskripsi: 'Cerita bergambar dan bacaan ramah anak', ikon: 'heart', stokDasar: 85 },
  { nama: 'Seni & Budaya', deskripsi: 'Desain, arsitektur, dan esai budaya', ikon: 'pen', stokDasar: 73 },
];

export const KATEGORI_BUKU = MASTER_KATEGORI.map((kat) => {
  const jumlahDiKatalog = DATA_BUKU.filter((b) => b.kategori === kat.nama).length;
  return {
    nama: kat.nama,
    deskripsi: kat.deskripsi,
    ikon: kat.ikon,
    jumlah: kat.stokDasar + jumlahDiKatalog,
  };
});
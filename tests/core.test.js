import test from "node:test";
import assert from "node:assert/strict";

// Pastikan JWT_SECRET tersedia untuk pengujian tanpa bergantung pada file .env
process.env.JWT_SECRET ??= "kunci-pengujian-otomatis-sirkulabaca-minimal-20-karakter";
process.env.NODE_ENV ??= "test";

const { default: app } = await import("../src/app.js");
const { bacaCookie, ambilTokenDariRequest, NAMA_COOKIE_SESI } = await import("../src/middleware/auth.js");
const { tambahPoinDenganBatas, BATAS_POIN_HARIAN } = await import("../src/db/poin.js");
const { config } = await import("../src/config.js");
const { kirimEmail } = await import("../src/services/email.js");
const { normalisasiNomorWA, kirimWhatsApp } = await import("../src/services/whatsapp.js");
const { verifikasiSignatureMidtrans, petakanStatusPembayaran, buatTransaksiSnap } = await import("../src/services/midtrans.js");
const { default: crypto } = await import("node:crypto");

function buatMockKlienPoin(totalHariIni) {
  const queries = [];
  return {
    queries,
    async query(sql, params) {
      queries.push({ sql, params });
      if (sql.includes("SUM(jumlah)")) {
        return { rows: [{ total: totalHariIni }] };
      }
      return { rows: [{ id: 1 }] };
    },
  };
}

test("bacaCookie membaca cookie sesi dengan benar", () => {
  assert.equal(bacaCookie(undefined, NAMA_COOKIE_SESI), null);
  assert.equal(bacaCookie(`lain=1; ${NAMA_COOKIE_SESI}=abc%2Edef`, NAMA_COOKIE_SESI), "abc.def");
  assert.equal(bacaCookie("lain=1", NAMA_COOKIE_SESI), null);
});

test("ambilTokenDariRequest memprioritaskan cookie HttpOnly lalu fallback ke Bearer", () => {
  assert.equal(
    ambilTokenDariRequest({
      headers: {
        cookie: `${NAMA_COOKIE_SESI}=dari-cookie`,
        authorization: "Bearer dari-header",
      },
    }),
    "dari-cookie"
  );
  assert.equal(
    ambilTokenDariRequest({
      headers: { authorization: "Bearer dari-header" },
    }),
    "dari-header"
  );
  assert.equal(ambilTokenDariRequest({ headers: {} }), null);
});

test("tambahPoinDenganBatas memberi poin penuh bila masih di bawah batas harian", async () => {
  const klien = buatMockKlienPoin(10);
  const hasil = await tambahPoinDenganBatas(klien, {
    penggunaId: 7,
    jumlah: 30,
    sumber: "donasi",
    referensiId: 12,
  });
  assert.deepEqual(hasil, { diberikan: 30, terpotong: false, batasHarian: BATAS_POIN_HARIAN });
  assert.ok(klien.queries.some((q) => q.sql.includes("INSERT INTO riwayat_poin")));
});

test("tambahPoinDenganBatas memotong poin sesuai sisa kuota harian", async () => {
  const klien = buatMockKlienPoin(40);
  const hasil = await tambahPoinDenganBatas(klien, {
    penggunaId: 7,
    jumlah: 30,
    sumber: "donasi",
    referensiId: 13,
  });
  assert.deepEqual(hasil, { diberikan: 10, terpotong: true, batasHarian: BATAS_POIN_HARIAN });
});

test("tambahPoinDenganBatas memberi 0 poin bila batas harian sudah habis", async () => {
  const klien = buatMockKlienPoin(BATAS_POIN_HARIAN);
  const hasil = await tambahPoinDenganBatas(klien, {
    penggunaId: 7,
    jumlah: 10,
    sumber: "pertukaran",
    referensiId: 14,
  });
  assert.deepEqual(hasil, { diberikan: 0, terpotong: true, batasHarian: BATAS_POIN_HARIAN });
  assert.ok(!klien.queries.some((q) => q.sql.includes("INSERT INTO riwayat_poin")));
});

test("kirimEmail melewati pengiriman jika RESEND_API_KEY belum diisi", async () => {
  const lamaKey = config.resendApiKey;
  const lamaFrom = config.emailFrom;
  config.resendApiKey = "";
  config.emailFrom = "";
  try {
    const hasil = await kirimEmail({
      ke: "uji@contoh.com",
      nama: "Uji",
      judul: "Tes",
      pesan: "Isi pesan",
      tautan: "/pesanan",
    });
    assert.deepEqual(hasil, { terkirim: false, alasan: "EMAIL_BELUM_DIKONFIGURASI" });
  } finally {
    config.resendApiKey = lamaKey;
    config.emailFrom = lamaFrom;
  }
});

test("kirimEmail memanggil Resend HTTP API dan meng-escape HTML", async () => {
  const lamaKey = config.resendApiKey;
  const lamaFrom = config.emailFrom;
  config.resendApiKey = "re_test_key";
  config.emailFrom = "SirkulaBaca <onboarding@resend.dev>";

  let tertangkap = null;
  const mockFetch = async (url, init) => {
    tertangkap = { url, init, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ id: "email_1" }), { status: 200 });
  };

  try {
    const hasil = await kirimEmail(
      {
        ke: "pembaca@contoh.com",
        nama: "Budi",
        judul: "Buku disetujui",
        pesan: "Buku <script>alert(1)</script> sudah tayang.",
        tautan: "/jual-buku",
      },
      { fetchImpl: mockFetch }
    );
    assert.deepEqual(hasil, { terkirim: true });
    assert.equal(tertangkap.url, "https://api.resend.com/emails");
    assert.equal(tertangkap.init.headers.Authorization, "Bearer re_test_key");
    assert.deepEqual(tertangkap.body.to, ["pembaca@contoh.com"]);
    assert.ok(!tertangkap.body.html.includes("<script>"));
    assert.ok(tertangkap.body.html.includes("&lt;script&gt;"));
  } finally {
    config.resendApiKey = lamaKey;
    config.emailFrom = lamaFrom;
  }
});

test("normalisasiNomorWA mengubah format Indonesia menjadi digit 62...", () => {
  assert.equal(normalisasiNomorWA("0812-3456-7890"), "6281234567890");
  assert.equal(normalisasiNomorWA("+62 812 3456 7890"), "6281234567890");
  assert.equal(normalisasiNomorWA("81234567890"), "6281234567890");
  assert.equal(normalisasiNomorWA("123"), null);
  assert.equal(normalisasiNomorWA(""), null);
});

test("kirimWhatsApp melewati pengiriman jika WA_API_TOKEN belum diisi", async () => {
  const lama = config.waApiToken;
  config.waApiToken = "";
  try {
    const hasil = await kirimWhatsApp({
      ke: "081234567890",
      nama: "Uji",
      judul: "Tes",
      pesan: "Isi pesan",
      tautan: "/pesanan",
    });
    assert.deepEqual(hasil, { terkirim: false, alasan: "WA_BELUM_DIKONFIGURASI" });
  } finally {
    config.waApiToken = lama;
  }
});

test("kirimWhatsApp mengirim request form-urlencoded ke Fonnte API", async () => {
  const lamaToken = config.waApiToken;
  const lamaUrl = config.waApiUrl;
  config.waApiToken = "token-fonnte-test";
  config.waApiUrl = "https://api.fonnte.com/send";

  let tertangkap = null;
  const mockFetch = async (url, init) => {
    tertangkap = { url, init, params: new URLSearchParams(init.body) };
    return new Response(JSON.stringify({ status: true }), { status: 200 });
  };

  try {
    const hasil = await kirimWhatsApp(
      {
        ke: "0812-3456-7890",
        nama: "Rina",
        judul: "Pesanan disetujui",
        pesan: "Silakan ambil buku di Book Point.",
        tautan: "/pesanan",
      },
      { fetchImpl: mockFetch }
    );
    assert.deepEqual(hasil, { terkirim: true, target: "6281234567890" });
    assert.equal(tertangkap.url, "https://api.fonnte.com/send");
    assert.equal(tertangkap.init.headers.Authorization, "token-fonnte-test");
    assert.equal(tertangkap.params.get("target"), "6281234567890");
    assert.ok(tertangkap.params.get("message").includes("Pesanan disetujui"));
  } finally {
    config.waApiToken = lamaToken;
    config.waApiUrl = lamaUrl;
  }
});

test("verifikasiSignatureMidtrans memvalidasi signature SHA-512 dengan aman", () => {
  const lama = config.midtransServerKey;
  config.midtransServerKey = "SB-Mid-server-test123";
  try {
    const order_id = "SB-1-12345";
    const status_code = "200";
    const gross_amount = "50000.00";
    const validSig = crypto
      .createHash("sha512")
      .update(`${order_id}${status_code}${gross_amount}${config.midtransServerKey}`)
      .digest("hex");

    assert.equal(verifikasiSignatureMidtrans({ order_id, status_code, gross_amount, signature_key: validSig }), true);
    assert.equal(verifikasiSignatureMidtrans({ order_id, status_code, gross_amount, signature_key: "salah" }), false);
  } finally {
    config.midtransServerKey = lama;
  }
});

test("petakanStatusPembayaran memetakan status Midtrans dengan benar", () => {
  assert.equal(petakanStatusPembayaran("settlement"), "lunas");
  assert.equal(petakanStatusPembayaran("capture", "accept"), "lunas");
  assert.equal(petakanStatusPembayaran("capture", "challenge"), "menunggu");
  assert.equal(petakanStatusPembayaran("pending"), "menunggu");
  assert.equal(petakanStatusPembayaran("expire"), "kadaluarsa");
  assert.equal(petakanStatusPembayaran("cancel"), "gagal");
  assert.equal(petakanStatusPembayaran("status_asing"), null);
});

test("buatTransaksiSnap memanggil Midtrans Snap API dengan Basic auth", async () => {
  const lamaKey = config.midtransServerKey;
  const lamaProd = config.midtransIsProduction;
  config.midtransServerKey = "SB-Mid-server-test123";
  config.midtransIsProduction = false;

  let tertangkap = null;
  const mockFetch = async (url, init) => {
    tertangkap = { url, init, body: JSON.parse(init.body) };
    return new Response(
      JSON.stringify({ token: "snap-tok", redirect_url: "https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-tok" }),
      { status: 201 }
    );
  };

  try {
    const hasil = await buatTransaksiSnap(
      { orderId: "SB-1-999", total: 52500, judulBuku: "Filosofi Teras", namaPembeli: "Shofi", emailPembeli: "shofi@contoh.com" },
      { fetchImpl: mockFetch }
    );
    assert.equal(hasil.redirect_url, "https://app.sandbox.midtrans.com/snap/v2/vtweb/snap-tok");
    assert.equal(tertangkap.url, "https://app.sandbox.midtrans.com/snap/v1/transactions");
    assert.ok(tertangkap.init.headers.Authorization.startsWith("Basic "));
    assert.equal(tertangkap.body.transaction_details.gross_amount, 52500);
  } finally {
    config.midtransServerKey = lamaKey;
    config.midtransIsProduction = lamaProd;
  }
});

test("endpoint API dasar: health, proteksi auth, logout HttpOnly, dan 404", async () => {
  const server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: "ok", layanan: "sirkulabaca-api" });

    const me = await fetch(`${base}/api/auth/me`);
    assert.equal(me.status, 401);

    const admin = await fetch(`${base}/api/admin/pengguna`);
    assert.equal(admin.status, 401);

    const pesan = await fetch(`${base}/api/pesan/percakapan`);
    assert.equal(pesan.status, 401);

    const logout = await fetch(`${base}/api/auth/logout`, { method: "POST" });
    assert.equal(logout.status, 200);
    const setCookie = logout.headers.get("set-cookie") ?? "";
    assert.ok(setCookie.includes(`${NAMA_COOKIE_SESI}=`));
    assert.ok(setCookie.toLowerCase().includes("httponly"));

    const tidakAda = await fetch(`${base}/api/tidak-ada`);
    assert.equal(tidakAda.status, 404);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

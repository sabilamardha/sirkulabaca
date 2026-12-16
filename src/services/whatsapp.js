import { config } from "../config.js";

/**
 * Mengubah format nomor HP Indonesia (08..., +62..., 62...) menjadi digit 62...
 * Mengembalikan null bila tidak valid.
 */
export function normalisasiNomorWA(noHp) {
  if (!noHp) return null;
  let digit = String(noHp).replace(/\D/g, "");
  if (!digit) return null;
  if (digit.startsWith("0")) digit = `62${digit.slice(1)}`;
  else if (digit.startsWith("8")) digit = `62${digit}`;
  if (digit.length < 10 || digit.length > 15) return null;
  return digit;
}

export function whatsappAktif() {
  return Boolean(config.waApiUrl && config.waApiToken);
}

/**
 * Mengirim notifikasi WhatsApp melalui Fonnte HTTP API.
 * Mengembalikan { terkirim: false, alasan } bila WA_API_TOKEN belum diisi atau nomor kosong.
 */
export async function kirimWhatsApp(
  { ke, nama, judul, pesan, tautan },
  { fetchImpl = fetch } = {}
) {
  if (!whatsappAktif()) {
    return { terkirim: false, alasan: "WA_BELUM_DIKONFIGURASI" };
  }
  const target = normalisasiNomorWA(ke);
  if (!target) {
    return { terkirim: false, alasan: "NOMOR_WA_TIDAK_VALID" };
  }

  const urlTautan = tautan?.startsWith("/") ? `${config.appUrl}${tautan}` : config.appUrl;
  const teks = [
    `*SirkulaBaca — ${judul}*`,
    `Halo ${nama || "Pengguna"},`,
    pesan,
    `Buka: ${urlTautan}`,
  ].join("\n\n");

  const body = new URLSearchParams({ target, message: teks });

  const res = await fetchImpl(config.waApiUrl, {
    method: "POST",
    headers: {
      Authorization: config.waApiToken,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: body.toString(),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`WhatsApp HTTP ${res.status}: ${detail}`);
  }

  return { terkirim: true, target };
}

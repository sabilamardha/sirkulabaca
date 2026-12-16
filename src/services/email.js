import { config } from "../config.js";

const escapeHtml = (teks) =>
  String(teks ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

export function emailAktif() {
  return Boolean(config.resendApiKey && config.emailFrom);
}

/**
 * Mengirim email melalui Resend HTTP API (tanpa port SMTP sehingga aman di hosting online).
 * Mengembalikan { terkirim: false, alasan } bila RESEND_API_KEY belum diisi.
 */
export async function kirimEmail(
  { ke, nama, judul, pesan, tautan },
  { fetchImpl = fetch } = {}
) {
  if (!emailAktif()) {
    return { terkirim: false, alasan: "EMAIL_BELUM_DIKONFIGURASI" };
  }
  if (!ke) {
    return { terkirim: false, alasan: "EMAIL_TUJUAN_KOSONG" };
  }

  const urlTautan = tautan?.startsWith("/") ? `${config.appUrl}${tautan}` : config.appUrl;
  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;background:#faf6f0;color:#241e1a;border-radius:12px;border:1px solid #e6dccb;">
      <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.12em;color:#a95530;">SIRKULABACA</p>
      <h2 style="margin:0 0 12px;font-size:20px;color:#241e1a;">${escapeHtml(judul)}</h2>
      <p style="margin:0 0 10px;font-size:14px;">Halo ${escapeHtml(nama || "Pengguna")},</p>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.55;color:#463b33;">${escapeHtml(pesan)}</p>
      <a href="${escapeHtml(urlTautan)}" style="display:inline-block;background:#a95530;color:#fffdf9;text-decoration:none;padding:10px 18px;border-radius:8px;font-size:14px;font-weight:600;">
        Buka SirkulaBaca
      </a>
      <p style="margin:24px 0 0;font-size:11px;color:#8c7f73;">
        Email otomatis dari SirkulaBaca — Buku Berputar, Pengetahuan Menyebar.
      </p>
    </div>
  `.trim();

  const teks = `Halo ${nama || "Pengguna"},\n\n${judul}\n${pesan}\n\nBuka: ${urlTautan}`;

  const res = await fetchImpl("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.resendApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.emailFrom,
      to: [ke],
      subject: `[SirkulaBaca] ${judul}`,
      html,
      text: teks,
    }),
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Resend HTTP ${res.status}: ${detail}`);
  }

  return { terkirim: true };
}

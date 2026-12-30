// Email ke pembeli lewat Resend. Isi email dan link di dalamnya tidak pernah ditulis ke log.
// Untuk mencoba di PC: EMAIL_LOKAL = folder, emailnya disimpan jadi file .html dan tidak dikirim.
const fs = require('fs'), path = require('path');
const { env, esc, situs } = require('./umum');

const DARI = 'Harinesia <hello@harinesia.id>', WA = 'https://wa.me/6285155334644', WANO = '0851 5533 4644';
const depan = (nama) => String(nama || '').trim().split(/\s+/)[0].slice(0, 40);
const sapa = (nama) => (depan(nama) ? 'Halo ' + depan(nama) : 'Halo');

// { subjek, judul, isi: [paragraf], tombol: [teks, link], catatan: [paragraf] }. **teks** jadi tebal.
const ISI = {
  welcome: (d) => ({ subjek: 'Makasih udah beli Harinesia Motion! Ini akses kamu', judul: sapa(d.nama) + ', makasih ya!',
    isi: ['Tinggal satu langkah: bikin password, terus semua isinya langsung kebuka.'], tombol: ['Buat password', d.link],
    catatan: ['Email login kamu: **' + d.email + '**', 'Di dalamnya ada 5 video panduan, skill, ebook, dan bonus. Pasang skill-nya nanti di laptop ya.', 'Tombolnya berlaku 7 hari. Kalau udah lewat, minta link baru di harinesia.id/lupa.'] }),
  // pembeli lama, dikirim sekali saat peluncuran (alat/kirim-pembeli-lama.js)
  lama: (d) => ({ subjek: 'Harinesia Motion sekarang punya dashboard. Ini akses kamu', judul: sapa(d.nama) + ', ada yang baru!',
    isi: ['Semua isi Harinesia Motion yang kamu beli sekarang ada di satu tempat: 5 video panduan, skill versi terbaru, ebook, dan bonus.', 'Tinggal bikin password, terus langsung kebuka.'], tombol: ['Buat password', d.link],
    catatan: ['Email login kamu: **' + d.email + '**', 'Tombolnya berlaku 7 hari. Kalau udah lewat, minta link baru di harinesia.id/lupa.', 'Nggak ada biaya tambahan. Ini bagian dari paket yang udah kamu beli.'] }),
  punyaAkun: (d) => ({ subjek: 'Makasih udah beli Harinesia Motion lagi!', judul: sapa(d.nama) + ', makasih ya!',
    isi: ['Akun kamu udah ada, jadi tinggal masuk pakai password yang biasa.'], tombol: ['Masuk ke dashboard', situs() + '/masuk/'],
    catatan: ['Email login kamu: **' + d.email + '**', 'Lupa password? Minta link di harinesia.id/lupa.'] }),
  lupa: (d) => ({ subjek: 'Link buat bikin password Harinesia Motion', judul: sapa(d.nama) + ', ini link-nya',
    isi: ['Klik tombol ini buat bikin password baru. Habis itu kamu langsung masuk.'], tombol: ['Buat password baru', d.link],
    catatan: ['Berlaku 60 menit dan cuma bisa dipakai sekali.', 'Nggak merasa minta? Abaikan aja email ini. Password kamu nggak berubah.'] }),
  diganti: (d) => ({ subjek: 'Password Harinesia Motion kamu udah diganti', judul: sapa(d.nama) + ', password kamu udah diganti',
    isi: ['Kalau ini memang kamu, nggak perlu ngapa-ngapain. Perangkat lain otomatis keluar.'], tombol: ['Bukan kamu? Chat WhatsApp', WA], catatan: [] }),
};
const tebal = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b style="color:#0f1a30">$1</b>');
function susun(jenis, d) {
  const m = ISI[jenis](d), [label, link] = m.tombol, p = (s, x = '') => `<p style="margin:0 0 14px;${x}">${tebal(s)}</p>`;
  const F = "font-family:Poppins,'Segoe UI',Arial,sans-serif;", salin = d.link ? `<p style="margin:14px 0 0;font-size:14px;color:#4a5672">Tombolnya nggak jalan? Salin link ini:<br><span style="word-break:break-all">${esc(link)}</span></p>` : '';
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(m.subjek)}</title></head>
<body style="margin:0;background:#eef3f8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f8"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;${F}color:#0f1a30;font-size:16px;line-height:1.6">
<tr><td style="padding:0 4px 14px"><img src="${situs()}/apple-touch-icon.png" width="44" height="44" alt="" style="vertical-align:middle;border-radius:12px"> <span style="font-size:20px;font-weight:800;vertical-align:middle">harinesia</span></td></tr>
<tr><td style="background:#ffffff;border:3px solid #0f1a30;border-radius:20px;padding:26px 22px">
<h1 style="margin:0 0 12px;font-size:25px;line-height:1.2;font-weight:800">${esc(m.judul)}</h1>${m.isi.map((s) => p(s)).join('')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td align="center" bgcolor="#cf3c4b" style="border:3px solid #0f1a30;border-radius:14px"><a href="${esc(link)}" style="display:block;padding:15px 20px;color:#ffffff;font-weight:800;text-decoration:none">${esc(label)}</a></td></tr></table>
${m.catatan.map((s) => p(s, 'font-size:15px;color:#4a5672;')).join('')}${salin}</td></tr>
<tr><td align="center" style="padding:20px 8px 0;font-size:14px;color:#4a5672">Macet? Balas email ini atau chat WhatsApp <a href="${WA}" style="color:#a3303c;white-space:nowrap">${WANO}</a>.</td></tr></table></td></tr></table></body></html>`;
  const text = [m.judul + '.', ...m.isi, label + ':\n' + link, ...m.catatan, `Macet? Balas email ini atau chat WhatsApp ${WANO}: ${WA}`].join('\n\n').replace(/\*\*/g, '');
  return { subject: m.subjek, html, text };
}
// d.ke: alamat tujuan kalau bukan pembelinya sendiri (mode uji).
// kunciDobel: kiriman kedua dengan kunci yang sama tidak dikirim lagi oleh Resend (24 jam)
async function kirim(jenis, d, kunciDobel) {
  const isi = susun(jenis, d), folder = process.env.VERCEL ? '' : String(process.env.EMAIL_LOKAL || '').trim();
  if (folder) { fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(path.join(folder, 'terakhir-' + jenis + '.html'), isi.html); return; }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000),
    headers: { Authorization: 'Bearer ' + env('RESEND_API_KEY'), 'Content-Type': 'application/json', ...(kunciDobel ? { 'Idempotency-Key': kunciDobel } : {}) },
    body: JSON.stringify({ from: DARI, to: [d.ke || d.email], reply_to: 'hello@harinesia.id', ...isi }) });
  if (r.status === 409 && kunciDobel) return;   // sudah pernah dikirim dengan kunci ini (link di dalamnya beda, jadi Resend menjawab 409)
  if (!r.ok) throw new Error('Resend menolak email ' + jenis + ' (' + r.status + ')');
}
module.exports = { kirim, susun };

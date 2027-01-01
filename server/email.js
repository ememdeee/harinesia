// Email ke pembeli lewat Resend. Isi email dan link di dalamnya tidak pernah ditulis ke log.
// Untuk mencoba di PC: EMAIL_LOKAL = folder, emailnya disimpan jadi file .html dan tidak dikirim.
const fs = require('fs'), path = require('path');
const { env, esc, situs } = require('./umum');

const DARI = 'Harinesia <hello@harinesia.id>', WA = 'https://wa.me/6285155334644', WANO = '0851 5533 4644';
const depan = (nama) => String(nama || '').trim().split(/\s+/)[0].slice(0, 40);
const sapa = (nama) => (depan(nama) ? 'Halo ' + depan(nama) : 'Halo');

// { subjek, judul, isi: [paragraf], kotak?: [judul, [langkah]], tombol: [teks, link], catatan: [paragraf], banner?: 'update' | 'beta' }. **teks** jadi tebal, [teks](alamat) jadi link.
// Banner selalu ada: assets/img/email-umum.jpg, email-update.jpg, atau email-beta.jpg, dibuat alat/banner-email.py.
const ISI = {
  welcome: (d) => ({ subjek: 'Makasih udah beli Harinesia Motion! Ini akses kamu', judul: sapa(d.nama) + ', makasih ya!',
    isi: ['Tinggal satu langkah: bikin password, terus semua isinya langsung kebuka.'], tombol: ['Buat password', d.link],
    catatan: ['Email login kamu: **' + d.email + '**', 'Di dalamnya ada 5 video panduan, skill, ebook, dan bonus. Pasang skill-nya nanti di laptop ya.', 'Tombolnya berlaku 7 hari. Kalau udah lewat, minta link baru di harinesia.id/lupa.'] }),
  // pembeli lama, dikirim sekali saat peluncuran (alat/kirim-pembeli-lama.js)
  lama: (d) => ({ subjek: 'Harinesia Motion ' + (d.versi ? 'versi ' + d.versi : 'versi baru') + ' udah ada! Ini akses kamu', judul: sapa(d.nama) + ', skill kamu ada versi barunya!', banner: 'update',
    isi: ['Harinesia Motion sekarang **versi ' + (d.versi || 'baru') + '**' + (d.baru ? ': ' + d.baru : '.'), 'Ambilnya di dashboard baru kamu. Video panduan, ebook, dan bonusnya juga ada di sana. Nggak ada biaya tambahan.'],
    kotak: ['Cara update-nya, 3 langkah', ['Buka email ini di laptop, klik tombol di bawah, terus bikin password.', 'Salin **prompt update** yang muncul sesudahnya.', 'Tempel di Claude, di sesi baru, terus kirim. Claude yang unduh dan pasang.']],
    tombol: ['Bikin password dan update', d.link.replace('/#', '/?ke=update#')],
    catatan: ['Versi lamamu nggak dihapus, cuma nggak dipakai lagi. API Key dan suara pilihanmu tetap sama.', 'Udah punya password? [Lihat cara update bergambar](' + situs() + '/dashboard/bantuan/#update-skill).', 'Email login kamu: **' + d.email + '**', 'Tombolnya berlaku 7 hari. Kalau udah lewat, minta link baru di harinesia.id/lupa.'] }),
  // versi 3D (Beta): pemberitahuan untuk pembeli yang sudah punya akses. Versi utama tetap d.versi.
  // pengumuman: wajib ada d.berhenti (sandi.linkBerhenti), link berhenti di bagian bawah email.
  beta: (d) => ({ pengumuman: true, subjek: 'Harinesia Motion versi 3D (Beta) udah bisa dicoba', judul: sapa(d.nama) + ', versi 3D (Beta) udah bisa dicoba!', banner: 'beta',
    isi: ['Sekarang kamu bisa bikin video animasi dengan **latar 3D**. Ada 20 tempat siap pakai, misalnya dapur, sawah, dan kota malam. Nggak ada biaya tambahan.', 'Ini versi percobaan, jadi versi utamanya tetap **' + d.versi + '**. Beta dipasang di sampingnya, dan versi yang biasa kamu pakai nggak berubah.'],
    kotak: ['Cara pasangnya, 3 langkah', ['Buka email ini di laptop, klik tombol di bawah, terus masuk.', 'Di kartu **Coba versi 3D (Beta)**, klik **Salin prompt pasang**.', 'Tempel di Claude, di sesi baru, terus kirim. Claude yang unduh dan pasang.']],
    tombol: ['Buka halaman Unduhan', situs() + '/masuk/?ke=unduhan'],
    catatan: ['Sesudah terpasang, buka sesi baru lagi, terus tulis **bikin video 3D tentang** topikmu. Kalau nggak pakai kata 3D, yang jalan tetap versi biasa.', 'Bikin video 3D lebih lama dan butuh laptop kuat. Saran kami: RAM 16 GB dengan kartu grafis terpisah, atau Mac chip Apple dengan RAM 16 GB. Kalau laptopmu di bawah itu, pakai versi biasa dulu aja.', 'API Key dan suara pilihanmu tetap sama, jadi nggak perlu setup ulang.', 'Namanya juga beta, mungkin masih ada yang kurang pas. Kalau nemu, lapor dengan balas email ini ya. Laporanmu kami catat, terus kami perbaiki di update berikutnya.', 'Email login kamu: **' + d.email + '**', 'Lupa atau belum bikin password? Minta link di harinesia.id/lupa.'] }),
  punyaAkun: (d) => ({ subjek: 'Makasih udah beli Harinesia Motion lagi!', judul: sapa(d.nama) + ', makasih ya!',
    isi: ['Akun kamu udah ada, jadi tinggal masuk pakai password yang biasa.'], tombol: ['Masuk ke dashboard', situs() + '/masuk/'],
    catatan: ['Email login kamu: **' + d.email + '**', 'Lupa password? Minta link di harinesia.id/lupa.'] }),
  lupa: (d) => ({ subjek: 'Link buat bikin password Harinesia Motion', judul: sapa(d.nama) + ', ini link-nya',
    isi: ['Klik tombol ini buat bikin password baru. Habis itu kamu langsung masuk.'], tombol: ['Buat password baru', d.link],
    catatan: ['Berlaku 60 menit dan cuma bisa dipakai sekali.', 'Nggak merasa minta? Abaikan aja email ini. Password kamu nggak berubah.'] }),
  diganti: (d) => ({ subjek: 'Password Harinesia Motion kamu udah diganti', judul: sapa(d.nama) + ', password kamu udah diganti',
    isi: ['Kalau ini memang kamu, nggak perlu ngapa-ngapain. Perangkat lain otomatis keluar.'], tombol: ['Bukan kamu? Chat WhatsApp', WA], catatan: [] }),
};
const BANNER = { umum: ['#ffc93c', 'Harinesia Motion: bikin video animasi sendiri'], update: ['#ffc2cd', 'Skill Harinesia Motion: versi baru udah ada!'], beta: ['#b9e3ff', 'Harinesia Motion Beta: sekarang bisa 3D!'] };
const tebal = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b style="color:#0f1a30">$1</b>').replace(/\[(.+?)\]\((https?:[^\s)]+)\)/g, '<a href="$2" style="color:#a3303c;font-weight:600">$1</a>');
function susun(jenis, d) {
  const m = ISI[jenis](d);
  if (m.pengumuman && !d.berhenti) throw new Error('Email pengumuman harus punya link berhenti');
  const [label, link] = m.tombol, gambar = m.banner || 'umum', [latar, alt] = BANNER[gambar], p = (s, x = '') => `<p style="margin:0 0 14px;${x}">${tebal(s)}</p>`;
  const F = "font-family:Poppins,'Segoe UI',Arial,sans-serif;", salin = d.link ? `<p style="margin:14px 0 0;font-size:14px;color:#4a5672">Tombolnya nggak jalan? Salin link ini:<br><span style="word-break:break-all">${esc(link)}</span></p>` : '';
  const kotak = m.kotak ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 18px"><tr><td style="background:#fff3cc;border:2px solid #0f1a30;border-radius:14px;padding:16px 16px 6px"><p style="margin:0 0 10px;font-weight:800">${esc(m.kotak[0])}</p><table role="presentation" width="100%" cellpadding="0" cellspacing="0">${m.kotak[1].map((x, i) => `<tr><td width="40" valign="top" style="padding:0 0 12px"><div style="width:26px;height:26px;line-height:26px;text-align:center;font-size:14px;font-weight:800;background:#ffc93c;border:2px solid #0f1a30;border-radius:15px">${i + 1}</div></td><td valign="top" style="padding:2px 0 12px;font-size:15px">${tebal(x)}</td></tr>`).join('')}</table></td></tr></table>` : '';
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(m.subjek)}</title></head>
<body style="margin:0;background:#eef3f8"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef3f8"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;${F}color:#0f1a30;font-size:16px;line-height:1.6">
<tr><td style="padding:0 4px 14px"><img src="${situs()}/apple-touch-icon.png" width="44" height="44" alt="" style="vertical-align:middle;border-radius:12px"> <span style="font-size:20px;font-weight:800;vertical-align:middle">harinesia</span></td></tr>
<tr><td bgcolor="${latar}" style="background:${latar};border:3px solid #0f1a30;border-bottom:0;border-radius:20px 20px 0 0;font-size:20px;font-weight:800;text-align:center;line-height:1.3"><img src="${situs()}/assets/img/email-${gambar}.jpg" width="514" alt="${esc(alt)}" style="display:block;width:100%;max-width:100%;height:auto;border:0;border-radius:17px 17px 0 0"></td></tr>
<tr><td style="background:#ffffff;border:3px solid #0f1a30;border-radius:0 0 20px 20px;padding:24px 22px">
<h1 style="margin:0 0 12px;font-size:25px;line-height:1.2;font-weight:800">${esc(m.judul)}</h1>${m.isi.map((s) => p(s)).join('')}${kotak}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 18px"><tr><td align="center" bgcolor="#cf3c4b" style="border:3px solid #0f1a30;border-radius:14px"><a href="${esc(link)}" style="display:block;padding:15px 20px;color:#ffffff;font-weight:800;text-decoration:none">${esc(label)}</a></td></tr></table>
${m.catatan.map((s) => p(s, 'font-size:15px;color:#4a5672;')).join('')}${salin}</td></tr>
<tr><td align="center" style="padding:20px 8px 0;font-size:14px;color:#4a5672">Macet? Balas email ini atau chat WhatsApp <a href="${WA}" style="color:#a3303c;white-space:nowrap">${WANO}</a>.<br>Kamu dapat email ini karena beli Harinesia Motion.${m.pengumuman ? `<br>Nggak mau dapat email info lagi? <a href="${esc(d.berhenti)}" style="color:#4a5672">Berhenti di sini</a>.` : ''}</td></tr></table></td></tr></table></body></html>`;
  const text = [/[.!?]$/.test(m.judul) ? m.judul : m.judul + '.', ...m.isi, ...(m.kotak ? [m.kotak[0] + ':\n' + m.kotak[1].map((x, i) => i + 1 + '. ' + x).join('\n')] : []), label + ':\n' + link, ...m.catatan, `Macet? Balas email ini atau chat WhatsApp ${WANO}: ${WA}`, 'Kamu dapat email ini karena beli Harinesia Motion.', ...(m.pengumuman ? ['Nggak mau dapat email info lagi? Berhenti di sini: ' + d.berhenti] : [])].join('\n\n').replace(/\*\*/g, '').replace(/\[(.+?)\]\((https?:[^\s)]+)\)\.?/g, '$1: $2');
  return { subject: m.subjek, html, text };
}
// d.ke: alamat tujuan kalau bukan pembelinya sendiri (mode uji).
// kunciDobel: kiriman kedua dengan kunci yang sama tidak dikirim lagi oleh Resend (24 jam)
// d.jadwal (Date): Resend menyimpan emailnya dan mengirim di jam itu (maksimal 30 hari). Hasilnya id email di Resend, dipakai kalau mau dibatalkan.
async function kirim(jenis, d, kunciDobel) {
  const isi = susun(jenis, d), folder = process.env.VERCEL ? '' : String(process.env.EMAIL_LOKAL || '').trim();
  if (folder) { fs.mkdirSync(folder, { recursive: true }); fs.writeFileSync(path.join(folder, 'terakhir-' + jenis + '.html'), isi.html); return; }
  const r = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000),
    headers: { Authorization: 'Bearer ' + env('RESEND_API_KEY'), 'Content-Type': 'application/json', ...(kunciDobel ? { 'Idempotency-Key': kunciDobel } : {}) },
    body: JSON.stringify({ from: DARI, to: [d.ke || d.email], reply_to: 'hello@harinesia.id', ...isi, ...(d.jadwal ? { scheduled_at: d.jadwal.toISOString() } : {}) }) });
  if (r.status === 409 && kunciDobel) return;   // sudah pernah dikirim dengan kunci ini (link di dalamnya beda, jadi Resend menjawab 409)
  if (!r.ok) throw new Error('Resend menolak email ' + jenis + ' (' + r.status + ')');
  return (await r.json().catch(() => ({}))).id;
}
async function batal(id) {   // email yang masih terjadwal
  const r = await fetch('https://api.resend.com/emails/' + encodeURIComponent(id) + '/cancel', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { Authorization: 'Bearer ' + env('RESEND_API_KEY') } });
  if (!r.ok) throw new Error(r.status === 401 ? 'kunci API ini cuma boleh mengirim, batalkan di resend.com/emails' : 'Resend tidak bisa membatalkan (' + r.status + ')');
}
module.exports = { kirim, batal, susun };

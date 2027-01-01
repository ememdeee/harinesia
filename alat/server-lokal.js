// Menjalankan situs di PC: node alat/server-lokal.js [port]. Hanya bisa dibuka dari PC ini, dan file rahasia (.env, .git) ditolak.
// API ikut jalan kalau ada .env.lokal yang berisi sheet PERCOBAAN. Tanpa file itu, /api/ dimatikan.
// Mode contoh: node alat/server-lokal.js contoh. Halaman pembeli jalan penuh dengan pembeli palsu di memori, tanpa internet.
// Tambah kata beta (contoh beta) untuk melihat versi yang belum dirilis, dari laporan/isi-paket/beta-draf.json.
// Emailnya tidak dikirim, tapi tampil di /email-uji/. Email pengumuman beta ada di /email-beta/. Buka /masuk-contoh/ untuk langsung masuk sebagai Rina (pembeli palsu), tanpa password.
const http = require('http'), fs = require('fs'), path = require('path');
const AKAR = fs.realpathSync.native(path.join(__dirname, '..')), CONTOH = process.argv.includes('contoh');
const PORT = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) || process.env.PORT || 8080);
const JENIS = { html: 'text/html', css: 'text/css', js: 'text/javascript', json: 'application/json', xml: 'application/xml', txt: 'text/plain', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', ico: 'image/x-icon', mp4: 'video/mp4', webm: 'video/webm', mp3: 'audio/mpeg', woff2: 'font/woff2', pdf: 'application/pdf', webmanifest: 'application/manifest+json' };
const TUTUP = new Set(['api', 'server', 'alat', 'node_modules']);

const bacaEnv = (f) => { try { return Object.fromEntries(fs.readFileSync(path.join(AKAR, f), 'utf8').split(/\r?\n/).map((b) => /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(b)).filter(Boolean).map((m) => [m[1], m[2].replace(/^(["'])(.*)\1$/, '$2')])); } catch { return null; } };
const uji = bacaEnv('.env.lokal'), asli = bacaEnv('.env') || {};
// Salinan isi.json + draf beta di folder sementara. isi.json yang asli tidak diubah, jadi beta tidak bisa ikut terunggah.
function denganBeta(asal) {
  const baca = (n) => JSON.parse(fs.readFileSync(path.join(asal, n), 'utf8')), isi = baca('isi.json'), sumber = baca('sumber.json'), draf = baca('beta-draf.json');
  const letak = Object.fromEntries(Object.values(isi.berkas).map((b) => [b.kunci, sumber[b.kunci] || path.join(asal, b.kunci)])), tujuan = path.join(require('os').tmpdir(), 'harinesia-contoh-beta');
  fs.mkdirSync(tujuan, { recursive: true });
  fs.writeFileSync(path.join(tujuan, 'isi.json'), JSON.stringify({ ...isi, ...draf.isi, berkas: { ...isi.berkas, ...draf.isi.berkas } }));
  fs.writeFileSync(path.join(tujuan, 'sumber.json'), JSON.stringify({ ...letak, ...draf.sumber }));
  return tujuan;
}
let apiMati = '';
if (CONTOH) {
  for (const k of Object.keys(asli)) delete process.env[k];
  const acak = () => require('crypto').randomBytes(32).toString('base64url');
  Object.assign(process.env, { SHEET_ID: 'contoh', TELEGRAM_BOT_TOKEN: 'contoh', TELEGRAM_CHAT_ID: '0', PASSWORD_KUNCI: acak(), SESI_KUNCI: acak(), SITUS_LOKAL: 'http://localhost:' + PORT,
    EMAIL_LOKAL: path.join(AKAR, 'laporan', 'email-uji'), BERKAS_LOKAL: process.argv.includes('beta') ? denganBeta(path.join(AKAR, 'laporan', 'isi-paket')) : path.join(AKAR, 'laporan', 'isi-paket') });
  const contoh = require('./tiruan').pasangTiruan().tab['Order Lynk'], pemilik = [...contoh[3]]; Object.assign(pemilik, { 0: 'akun-pemilik', 2: 'Harinesia', 3: 'hello@harinesia.id' }); contoh.push(pemilik);   // supaya pemilik bisa mencoba akunnya sendiri
} else if (!uji) apiMati = 'API dimatikan: .env.lokal belum ada.';
else if (!uji.SHEET_ID) apiMati = 'API dimatikan: SHEET_ID di .env.lokal masih kosong.';
else if (uji.SHEET_ID === asli.SHEET_ID) apiMati = 'API dimatikan: SHEET_ID di .env.lokal sama dengan sheet asli. Isi dengan sheet percobaan.';
else { for (const k of Object.keys(asli)) delete process.env[k]; Object.assign(process.env, uji); }   // nilai asli tidak pernah ikut terpakai

// Header dari vercel.json ikut dipasang, supaya aturan keamanannya ketahuan di PC dulu
const HEADER = JSON.parse(fs.readFileSync(path.join(AKAR, 'vercel.json'), 'utf8')).headers.map((h) => [new RegExp('^' + h.source + '$'), h.headers.filter((x) => x.key !== 'Cache-Control')]);
const headerUntuk = (jalur) => Object.fromEntries(HEADER.filter(([r]) => r.test(jalur)).flatMap(([, l]) => l.map((x) => [x.key, x.value])));

// Isi paket untuk mencoba di PC: letak file aslinya di sumber.json
function cariBerkas(kunci) {
  const dir = String(process.env.BERKAS_LOKAL || '');
  if (!dir) return null;
  try {
    const isi = JSON.parse(fs.readFileSync(path.join(dir, 'isi.json'), 'utf8')).berkas, sumber = JSON.parse(fs.readFileSync(path.join(dir, 'sumber.json'), 'utf8')), k = decodeURIComponent(kunci);
    return Object.values(isi).some((b) => b.kunci === k) ? fs.realpathSync.native(sumber[k] || path.join(dir, k)) : null;
  } catch { return null; }
}
function cariFile(alamat) {   // path file yang boleh dibuka, atau null
  let p; try { p = decodeURIComponent(alamat); } catch { return null; }
  if (/[\\:\0]/.test(p)) return null;
  try {
    let f = fs.realpathSync.native(path.join(AKAR, p));   // nama asli di disk, jadi .ENV atau ENV~1 tetap ketahuan
    if (fs.statSync(f).isDirectory()) f = fs.realpathSync.native(path.join(f, 'index.html'));
    const bagian = path.relative(AKAR, f).split(path.sep);
    return path.isAbsolute(bagian[0]) || bagian.some((b) => b.startsWith('.')) || TUTUP.has(bagian[0].toLowerCase()) ? null : f;
  } catch { return null; }
}
function kirim(req, res, f, kode = 200, lain = {}) {
  const besar = fs.statSync(f).size, h = { 'Content-Type': (JENIS[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream') + (/\.(html|css|js|json|xml|txt)$/i.test(f) ? '; charset=utf-8' : ''), 'Cache-Control': 'no-store', 'Accept-Ranges': 'bytes', ...headerUntuk(req.url.split('?')[0]), ...lain };
  let a = 0, z = besar - 1; const m = kode === 200 && /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');   // video perlu potongan
  if (m && (m[1] || m[2])) {
    if (m[1]) { a = Number(m[1]); if (m[2]) z = Math.min(z, Number(m[2])); } else a = Math.max(0, besar - Number(m[2]));
    if (a > z) { res.writeHead(416, { 'Content-Range': 'bytes */' + besar }); return res.end(); }
    kode = 206; h['Content-Range'] = `bytes ${a}-${z}/${besar}`;
  }
  res.writeHead(kode, { ...h, 'Content-Length': Math.max(0, z - a + 1) });
  if (req.method === 'HEAD' || !besar) return res.end();
  fs.createReadStream(f, { start: a, end: z }).on('error', () => res.destroy()).pipe(res);
}
const srv = http.createServer(async (req, res) => {
  const teks = (k, t) => { res.writeHead(k, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(t); };
  // Menolak situs lain yang menyamar lewat nama domain yang diarahkan ke PC ini
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(req.headers.host || '')) return teks(403, 'Hanya untuk localhost.');
  const [jalur, tanya] = req.url.split('?'), api = /^\/api\/([a-z-]+)\/?$/.exec(jalur);
  if (api) {
    if (apiMati) return teks(503, apiMati);
    if (!fs.existsSync(path.join(AKAR, 'api', api[1] + '.js'))) return teks(404, 'API tidak ada.');
    req.query = Object.fromEntries(new URLSearchParams(tanya || ''));
    try { return await require('../api/' + api[1])(req, res); } catch (e) { console.error('/api/' + api[1], e.message); return res.headersSent ? res.end() : teks(500, 'API error.'); }
  }
  if (jalur.startsWith('/berkas-lokal/')) {
    const b = cariBerkas(jalur.slice(14)), nama = new URLSearchParams(tanya || '').get('unduh');
    return b ? kirim(req, res, b, 200, nama ? { 'Content-Disposition': `attachment; filename="${nama.replace(/[^\w.-]/g, '')}"` } : {}) : teks(404, 'File tidak ada.');
  }
  // Langsung masuk (?admin = sebagai admin). Cuma ada di file ini (tidak ikut jalan di Vercel) dan cuma di mode contoh, yang datanya palsu.
  if (CONTOH && /^\/masuk-contoh\/?$/.test(jalur)) {
    const pembeli = require('../server/pembeli'), sandi = require('../server/sandi'), admin = tanya === 'admin', email = admin ? 'hello@harinesia.id' : 'rina@contoh.com';
    let p = await pembeli.cari(email, true);
    if (!p.hash) { await pembeli.simpanHash(p, await sandi.buatHash(require('crypto').randomBytes(24).toString('base64url'), email)); p = await pembeli.cari(email, true); }
    res.writeHead(302, { Location: admin ? '/daftar-link/' : '/dashboard/', 'Set-Cookie': sandi.cookieMasuk(email, p.hash), 'Cache-Control': 'no-store' });
    return res.end();
  }
  if (CONTOH && jalur.startsWith('/email-uji/')) {   // email terakhir yang "dikirim"
    const dir = process.env.EMAIL_LOKAL, x = fs.existsSync(dir) ? fs.readdirSync(dir).filter((n) => n.endsWith('.html')).map((n) => path.join(dir, n)).sort((p, q) => fs.statSync(q).mtimeMs - fs.statSync(p).mtimeMs) : [];
    return x[0] ? kirim(req, res, x[0]) : teks(404, 'Belum ada email.');
  }
  if (CONTOH && /^\/email-beta\/?$/.test(jalur)) {   // email pengumuman beta untuk Rina, link berhentinya bisa dicoba
    const e = 'rina@contoh.com', isi = await require('../server/berkas').bacaIsi();
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    return res.end(require('../server/email').susun('beta', { nama: 'Rina', email: e, versi: isi.versi, berhenti: require('../server/sandi').linkBerhenti(e) }).html);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return teks(405, 'Tidak didukung.');
  const f = cariFile(jalur);
  if (f && !jalur.endsWith('/') && path.basename(f) === 'index.html' && !/index\.html$/i.test(jalur)) { res.writeHead(302, { Location: jalur.replace(/^\/+/, '/') + '/' + (tanya ? '?' + tanya : '') }); return res.end(); }
  // Link pendek (harinesia.id/<kode>), sama seperti "rewrites" di vercel.json. Tidak menyentuh Sheet, jadi selalu jalan.
  const pendek = !f && /^\/([A-Za-z0-9-]+)\/?$/.exec(jalur);
  if (pendek) { req.query = { ...Object.fromEntries(new URLSearchParams(tanya || '')), kode: pendek[1] }; return require('../api/link')(req, res); }
  const hilang = path.join(AKAR, '404.html');
  return f ? kirim(req, res, f) : fs.existsSync(hilang) ? kirim(req, res, hilang, 404) : teks(404, 'Tidak ada.');
});
srv.listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${srv.address().port}  ${CONTOH ? 'Mode contoh: buka /masuk-contoh/ untuk langsung masuk' : apiMati || 'API memakai sheet percobaan.'}`));

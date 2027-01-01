// Tes login pembeli dari ujung ke ujung: node alat/uji-akun.js. Sheet, Telegram, dan Resend ditiru di memori; tidak membaca .env.
const assert = require('assert'), http = require('http'), crypto = require('crypto');
const fetchAsli = globalThis.fetch, acak = (n = 32) => crypto.randomBytes(n).toString('base64url');
for (const k of ['VERCEL', 'SITUS_LOKAL', 'EMAIL_LOKAL', 'BERKAS_LOKAL']) delete process.env[k];
Object.assign(process.env, { SHEET_ID: 'tes', TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '7', RESEND_API_KEY: 'tes', PASSWORD_KUNCI: acak(), SESI_KUNCI: acak(), CRON_SECRET: 'cron', R2_ACCOUNT_ID: 'akun', R2_ACCESS_KEY_ID: 'id', R2_SECRET_ACCESS_KEY: 'rahasia', R2_BUCKET: 'paket' });
const T = require('./tiruan').pasangTiruan(), denganTiruan = globalThis.fetch;
const ISI = { versi: '9', promptUpdate: 'Unduh dari {link} ya', rahasiaPaket: 'isi berbayar', beta: { versi: '9-beta', prompt: 'Pasang dari {link} ya' }, berkas: { beta: { kunci: 'skill/beta.zip', unduh: 'harinesia-motion-beta.zip' }, zip: { kunci: 'skill/a b.zip', unduh: 'harinesia-motion.zip' }, 'video-1': { kunci: 'video/1.mp4' }, ebook: { kunci: 'pdf/e.pdf' } } };
globalThis.fetch = async (u, o) => (String(u).startsWith('https://akun.r2.cloudflarestorage.com/paket/isi.json?') ? new Response(JSON.stringify(ISI)) : denganTiruan(u, o));
const { atur, bersihkan } = require('../server/akun'), sandi = require('../server/sandi'), pembeli = require('../server/pembeli'), { tandaiLink } = require('../server/berkas');
atur.jedaLupa = 0;
const log = []; for (const k of ['log', 'warn', 'error']) { const asli = console[k]; console[k] = (...a) => { log.push(a.map(String).join(' ')); if (k === 'log') asli(...a); }; }
let geser = 0; const jam = Date.now.bind(Date); Date.now = () => jam() + geser;
const MENIT = 60000, maju = (m) => { geser += m * MENIT; };

(async () => {
  const srv = http.createServer((q, s) => require('../api/' + q.url.split('/')[2].split('?')[0])(q, s)); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const host = '127.0.0.1:' + srv.address().port; let ip = 1;
  async function api(aksi, lain = {}, { cookie, h } = {}) {
    const r = await fetchAsli(`http://${host}/api/akun`, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://' + host, 'X-Real-IP': '10.0.0.' + ip++, ...(cookie ? { Cookie: cookie } : {}), ...h }, body: JSON.stringify({ aksi, ...lain }) });
    const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; }
    return { s: r.status, d, cookie: (r.headers.get('set-cookie') || '').split(';')[0], utuh: r.headers.get('set-cookie') };
  }
  const unduh = async (q, cookie, h) => { const r = await fetchAsli(`http://${host}/api/unduh?${q}`, { redirect: 'manual', headers: { ...(cookie ? { Cookie: cookie } : {}), ...h } }); return { s: r.status, ke: r.headers.get('location') || '' }; };
  const tandaEmail = (i = T.email.length - 1) => /#([\w.-]+)/.exec(T.email[i].text)[1];
  const barisRina = T.tab['Order Lynk'][2], barisBudi = T.tab['Order Lynk'][3], A = acak(9), B = acak(9), C = acak(9), RINA = 'rina@contoh.com';

  // link bertanda tangan cocok dengan contoh resmi AWS
  assert.match(tandaiLink({ host: 'examplebucket.s3.amazonaws.com', jalur: '/test.txt', kunciId: 'AKIAIOSFODNN7EXAMPLE', rahasia: 'wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY', wilayah: 'us-east-1', detik: 86400, kini: new Date('2013-05-24T00:00:00Z') }), /X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404$/);
  // produk yang berhak
  for (const [p, y] of [['Beli Panduan Harinesia', 1], ['Panduan Harinesia Motion: Bikin Video', 1], ['Jasa X + Beli Panduan Harinesia', 1], ['Jasa Bikin Video', 0], ['', 0], ['Panduan Harinesia Motionless', 0]]) assert.equal(pembeli.berhak(p), !!y, p);

  // permintaan dari luar ditolak
  assert.equal((await api('cek', {}, { h: { Origin: 'https://jahat.com' } })).s, 403);
  assert.equal((await fetchAsli(`http://${host}/api/akun`, { method: 'POST', body: '{}' })).status, 403);
  assert.equal((await fetchAsli(`http://${host}/api/akun`)).status, 405);
  for (const x of ['constructor', '__proto__', '', undefined, 5]) assert.equal((await api(x)).d.error, 'aksi');

  // tanpa login tidak ada isi maupun file
  for (const c of ['', '__Host-hm=ngawur', '__Host-hm=sesi.e30.x']) { const r = await api('data', {}, { cookie: c }); assert.equal(r.s, 401); assert.deepEqual(r.d, { ok: false, error: 'masuk-lagi' }); }
  assert.deepEqual(await unduh('f=zip'), { s: 302, ke: '/masuk/?sesi=habis' });
  assert.equal((await unduh('f=video-1', '', { 'Sec-Fetch-Dest': 'video' })).s, 401);
  assert.equal((await unduh('t=unduh.e30.x')).s, 403);

  // /lupa/: jawaban sama untuk semua orang, email hanya ke pembeli yang boleh masuk
  const jawab = [];
  for (const e of [' RINA@contoh.com', 'gagal@contoh.com', 'lain@contoh.com', 'tutup@contoh.com', 'asing@contoh.com']) { const r = await api('lupa', { email: e }); jawab.push(JSON.stringify([r.s, r.d, r.utuh])); }
  assert.equal(new Set(jawab).size, 1); assert.equal(T.email.length, 1); assert.deepEqual(T.email[0].to, [RINA]);
  assert.match(T.email[0].text, /https:\/\/www\.harinesia\.id\/buat-password\/#reset\./); assert.equal((await api('lupa', { email: 'bukan' })).d.error, 'email');

  // buat password: hanya dengan link yang benar, sekali pakai
  const link1 = tandaEmail(0);
  assert.deepEqual((await api('cek-link', { tanda: link1 })).d, { ok: true, email: RINA });
  assert.equal((await api('buat', { tanda: link1, sandi: '12345678' })).d.error, 'sandi'); assert.equal((await api('buat', { tanda: link1 + 'x', sandi: A })).d.error, 'link');
  assert.equal((await api('buat', { tanda: link1.replace('reset', 'welcome'), sandi: A })).d.error, 'link');
  const dua = await Promise.all([api('buat', { tanda: link1, sandi: A }), api('buat', { tanda: link1, sandi: A })]);   // ditekan dua kali
  assert.ok(dua.some((r) => r.d.ok)); const s1 = dua.find((r) => r.d.ok);
  assert.match(s1.utuh, /HttpOnly; Secure; SameSite=Lax/); assert.match(barisRina[15], /^s1\$/); assert.match(barisRina[16], /^\d{4}-/);
  assert.ok(!T.tab['Order Lynk'][1][15], 'baris EXPIRED tidak ditulis'); assert.equal((await api('buat', { tanda: link1, sandi: B })).d.error, 'link', 'link sekali pakai');
  assert.equal(T.email.length, 1, 'password pertama tidak perlu email pemberitahuan');

  // masuk
  const m = await api('masuk', { email: 'Rina@contoh.com ', sandi: A }); assert.ok(m.d.ok && m.cookie); assert.match(barisRina[17], /^\d{4}-/);
  const tolak = [];
  for (const [e, s] of [[RINA, B], ['asing@contoh.com', A], ['gagal@contoh.com', A], ['lain@contoh.com', A], ['budi@contoh.com', A]]) { const r = await api('masuk', { email: e, sandi: s }); assert.ok(!r.cookie); tolak.push(JSON.stringify([r.s, r.d])); }
  assert.equal(new Set(tolak).size, 1); assert.deepEqual(JSON.parse(tolak[0]), [200, { ok: false, error: 'salah' }]);
  for (const x of [{ email: RINA }, { email: { a: 1 }, sandi: A }, { email: RINA, sandi: ['a'] }, {}]) assert.equal((await api('masuk', x)).d.error, 'salah');
  barisBudi[15] = barisRina[15]; assert.equal((await api('masuk', { email: 'budi@contoh.com', sandi: A })).d.error, 'salah', 'hash yang disalin ke baris lain tidak berlaku'); barisBudi[15] = '';

  // isi dan file
  const d = await api('data', {}, { cookie: m.cookie }); assert.equal(d.d.isi.rahasiaPaket, 'isi berbayar'); assert.equal(d.d.isi.berkas, undefined); assert.equal(d.d.akun.email, RINA); assert.ok(!JSON.stringify(d.d).includes('s1$'));
  const z = await unduh('f=zip', m.cookie); assert.equal(z.s, 302); assert.match(z.ke, /^https:\/\/akun\.r2\.cloudflarestorage\.com\/paket\/skill\/a%20b\.zip\?X-Amz-.*X-Amz-Expires=600&.*attachment/);
  assert.match((await unduh('f=video-1', m.cookie)).ke, /X-Amz-Expires=10800&/); for (const f of ['isi.json', 'constructor', '', '../x']) assert.equal((await unduh('f=' + f, m.cookie)).s, 404);
  const t24 = /\?t=(\S+)/.exec(d.d.isi.promptUpdate)[1]; assert.match((await unduh('t=' + t24)).ke, /skill\/a%20b\.zip/); assert.match((await unduh('t=' + t24 + '&f=ebook')).ke, /zip/, 'link prompt hanya untuk zip');
  const tBeta = /^Pasang dari \S+\/api\/unduh\?t=(\S+) ya$/.exec(d.d.isi.beta.prompt)[1], zBeta = (await unduh('t=' + tBeta)).ke; assert.match(zBeta, /\/skill\/beta\.zip\?.*harinesia-motion-beta\.zip/); assert.match((await unduh('f=beta', m.cookie)).ke, /\/skill\/beta\.zip/);
  assert.match((await unduh('t=' + t24 + '&f=beta')).ke, /skill\/a%20b\.zip/, 'link versi utama tidak bisa dibelokkan ke beta'); assert.match((await unduh('t=' + tBeta + '&f=zip')).ke, /beta\.zip/);
  assert.equal((await unduh('t=' + tBeta.replace('unduh-beta.', 'unduh.'))).s, 403, 'jenis link tidak bisa ditukar'); assert.equal((await api('cek', {}, { cookie: '__Host-hm=' + tBeta })).s, 401); assert.equal((await unduh('f=beta')).ke, '/masuk/?sesi=habis');
  const betaAsli = ISI.beta, zipBeta = ISI.berkas.beta; delete ISI.beta; delete ISI.berkas.beta; maju(2);   // belum dirilis: isi.json tanpa beta
  assert.equal((await api('data', {}, { cookie: m.cookie })).d.isi.beta, undefined); assert.equal((await unduh('f=beta', m.cookie)).s, 404); assert.equal((await unduh('t=' + tBeta)).s, 404); ISI.beta = betaAsli; ISI.berkas.beta = zipBeta; maju(2);
  assert.equal((await api('cek', {}, { cookie: '__Host-hm=' + t24 })).s, 401, 'link prompt tidak bisa dipakai login');

  // daftar link: cuma untuk admin yang sudah login, dan tidak pernah ada di file yang publik
  const ADMIN = 'hello@harinesia.id', barisAdmin = Array(20).fill(''); Object.assign(barisAdmin, { 0: 'akun-pemilik', 3: ' Hello@Harinesia.id', 5: 'Panduan Harinesia Motion', 9: 'SUCCESS', 15: await sandi.buatHash(A, ADMIN) }); T.tab['Order Lynk'].push(barisAdmin);
  const daftar = require('../data/link.json').link;
  for (const c of ['', '__Host-hm=ngawur', '__Host-hm=' + t24]) { const r = await api('link', {}, { cookie: c }); assert.equal(r.s, 401); assert.deepEqual(r.d, { ok: false, error: 'masuk-lagi' }); }
  assert.deepEqual((await api('link', { role: 'admin', email: ADMIN }, { cookie: m.cookie })).d, { ok: false, error: 'bukan-admin' });
  const adm = await api('masuk', { email: ADMIN, sandi: A }), dl = await api('link', {}, { cookie: adm.cookie }); assert.ok(adm.d.ok); assert.equal(dl.d.link.length, daftar.length);
  assert.equal(dl.d.link.find((l) => l.kode === 'ig').panjang, 'https://www.harinesia.id/panduan/?utm_source=instagram&utm_medium=bio');
  barisAdmin[18] = 'Blokir'; maju(1.1); assert.equal((await api('link', {}, { cookie: adm.cookie })).d.error, 'blokir'); T.tab['Order Lynk'].pop();
  for (const f of ['daftar-link/index.html', 'assets/js/daftar-link.js', 'assets/css/daftar-link.css']) { const s = require('fs').readFileSync(require('path').join(__dirname, '..', f), 'utf8'); for (const l of daftar) assert.ok(!s.includes(l.pasang) && !s.includes('harinesia.id/' + l.kode), 'daftar link bocor di ' + f); }

  // ganti password: sesi dan link lama mati
  await api('lupa', { email: RINA }); const link2 = tandaEmail();
  assert.equal((await api('ganti', { lama: B, sandi: C }, { cookie: m.cookie })).d.error, 'salah'); assert.equal((await api('ganti', { lama: A, sandi: C })).s, 401);
  const g = await api('ganti', { lama: A, sandi: B }, { cookie: m.cookie }); assert.ok(g.d.ok);
  assert.match(T.email[T.email.length - 1].subject, /udah diganti/); assert.ok((await api('cek', {}, { cookie: g.cookie })).d.ok);
  for (const c of [m.cookie, s1.cookie]) assert.equal((await api('cek', {}, { cookie: c })).s, 401);
  assert.equal((await unduh('t=' + t24)).s, 403); assert.equal((await unduh('t=' + tBeta)).s, 403, 'link beta ikut mati'); assert.equal((await api('cek-link', { tanda: link2 })).d.error, 'link');
  assert.equal((await api('masuk', { email: RINA, sandi: A })).d.error, 'salah'); assert.match((await api('keluar')).utuh, /Max-Age=0/);

  // 10 kali salah: ditahan 15 menit walau password-nya benar, lalu terbuka lagi. Percobaan serentak juga tertahan.
  maju(61);
  const serbu = await Promise.all(Array.from({ length: 30 }, () => api('masuk', { email: RINA, sandi: C }))); assert.ok(serbu.filter((r) => r.d.error === 'sibuk').length >= 20, 'serbuan tertahan');
  maju(61); let akhir;
  for (let i = 0; i < 10; i++) { if (i === 5) maju(1); akhir = await api('masuk', { email: RINA, sandi: C }); if (i < 9) assert.equal(akhir.d.error, 'salah', 'ke-' + (i + 1)); }
  assert.equal(akhir.d.error, 'kunci'); maju(1); const tahan = await api('masuk', { email: RINA, sandi: B }); assert.equal(tahan.d.error, 'kunci'); assert.ok(tahan.d.menit <= 15 && !tahan.cookie);
  await api('lupa', { email: RINA }); const buka = await api('buat', { tanda: tandaEmail(), sandi: C }); assert.ok(buka.d.ok); assert.ok((await api('masuk', { email: RINA, sandi: C })).d.ok, 'password baru membuka jeda');
  maju(2); for (let i = 0; i < 10; i++) { if (i === 5) maju(1); await api('masuk', { email: 'asing@contoh.com', sandi: C }); } maju(1); assert.equal((await api('masuk', { email: 'asing@contoh.com', sandi: C })).d.error, 'kunci', 'bukan pembeli juga dijeda'); maju(16); assert.equal((await api('masuk', { email: 'asing@contoh.com', sandi: C })).d.error, 'salah');

  // batas per IP, 3 link per jam, 50 link per hari
  const satuIp = await Promise.all(Array.from({ length: 25 }, (_, i) => api('masuk', { email: `x${i}@contoh.com`, sandi: A }, { h: { 'X-Real-IP': '9.9.9.9' } }))); assert.equal(satuIp.filter((r) => r.s === 429).length, 5);
  maju(61); let n = T.email.length; for (let i = 0; i < 5; i++) await api('lupa', { email: RINA }); assert.equal(T.email.length - n, 3);
  maju(61); n = T.email.length; const bot = T.tab['Bot Data'], hari = bot.find((r) => r[0] === 'akun-lupa-hari'); hari[1] = '50|' + Date.now(); assert.ok((await api('lupa', { email: RINA })).d.ok); assert.equal(T.email.length, n); assert.match(T.tele[T.tele.length - 1].text, /Batas 50/);

  // Blokir berlaku paling lama 60 detik kemudian; link kedaluwarsa; sheet gangguan; kolom belum siap
  const s2 = (await api('masuk', { email: RINA, sandi: C })).cookie; assert.ok((await api('data', {}, { cookie: s2 })).d.ok); barisRina[18] = ' blokir '; maju(1.1);
  assert.equal((await api('data', {}, { cookie: s2 })).d.error, 'blokir'); assert.equal((await unduh('f=zip', s2)).s, 403); assert.equal((await api('masuk', { email: RINA, sandi: C })).d.error, 'blokir'); barisRina[18] = '';
  const w = sandi.buatTanda('welcome', 'budi@contoh.com', ''); maju(7 * 24 * 60 - 1); assert.ok((await api('cek-link', { tanda: w })).d.ok); maju(2); assert.equal((await api('cek-link', { tanda: w })).d.error, 'link');
  T.gangguSheet = true; const x = await api('masuk', { email: RINA, sandi: C }); assert.equal(x.s, 500); assert.deepEqual(x.d, { ok: false, error: 'server' }); T.gangguSheet = false;
  // berhenti dapat email pengumuman: tanggal di kolom V semua order email itu, orang lain tidak ikut; link-nya tidak membuka apa pun
  const lb = (e) => sandi.linkBerhenti(e).split('#')[1], tabOrder = T.tab['Order Lynk'], barisExp = tabOrder[1], kepalaV = tabOrder[0]; kepalaV[21] = ''; maju(2);
  assert.equal((await api('berhenti', { tanda: lb(RINA) })).s, 500, 'kolom V belum berjudul: tidak ditulis'); assert.ok(!barisRina[21]); kepalaV[21] = 'Berhenti email';
  for (const k of [undefined, '', 'ngawur', lb(RINA) + 'x', sandi.buatTanda('reset', RINA, barisRina[15]), lb('asing@contoh.com')]) assert.equal((await api('berhenti', { tanda: k })).d.error, 'link');
  assert.deepEqual((await api('berhenti', { tanda: lb(RINA) })).d, { ok: true, email: RINA });
  assert.match(barisRina[21], /^\d{4}-/); assert.match(barisExp[21], /^\d{4}-/); assert.ok(!barisBudi[21] && !barisRina[20]);
  const sejak = barisRina[21]; maju(3); assert.ok((await api('berhenti', { tanda: lb(RINA) })).d.ok); assert.equal(barisRina[21], sejak, 'diklik lagi: tanggal pertama tetap');
  const so = await require('../server/order').semuaOrder(); assert.ok(so.filter((o) => o.email === RINA).every((o) => o.berhenti) && !so.find((o) => o.email === 'budi@contoh.com').berhenti);
  assert.equal((await api('cek-link', { tanda: lb(RINA) })).d.error, 'link'); assert.equal((await unduh('t=' + lb(RINA))).s, 403); assert.ok((await api('masuk', { email: RINA, sandi: C })).d.ok, 'tetap bisa masuk');
  n = T.email.length; maju(61); await api('lupa', { email: RINA }); assert.equal(T.email.length, n + 1, 'email password tetap dikirim');
  // baris bergeser tepat saat menyimpan: tidak dianggap berhasil
  const w2 = sandi.buatTanda('welcome', 'budi@contoh.com', ''); T.sebelumTulis = (tab, a1) => { if (/^P/.test(a1)) { T.sebelumTulis = null; T.tab['Order Lynk'].splice(1, 0, Array(20).fill('')); } };
  const geserBaris = await api('buat', { tanda: w2, sandi: A }); assert.ok(!geserBaris.d.ok && !geserBaris.cookie); T.tab['Order Lynk'].splice(1, 1);
  const kepala = T.tab['Order Lynk'][0], judul = kepala[15]; kepala[15] = ''; assert.equal((await api('masuk', { email: RINA, sandi: C })).s, 500); kepala[15] = judul;

  // bersih-bersih malam: catatan login lama kosong, catatan lain utuh
  bot.push(['lynk:abc', '2026-01-01']); maju(25 * 60); assert.ok((await bersihkan()) > 3); assert.ok(!bot.some((r) => String(r[0]).startsWith('akun-'))); assert.ok(bot.some((r) => r[0] === 'lynk:abc'));

  // tidak ada rahasia di log atau Telegram
  const semua = log.join('\n') + JSON.stringify(T.tele); for (const r of [A, B, C, 's1$', 'reset.', 'welcome.', 'sesi.', 'berhenti.', '@contoh.com', process.env.SESI_KUNCI]) assert.ok(!semua.includes(r), 'bocor ke log');
  srv.close(); console.log('Semua tes akun lolos.');
})().catch((e) => { process.stderr.write((e.stack || e) + '\n' + log.slice(-5).join('\n') + '\n'); process.exit(1); });

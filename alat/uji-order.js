// Tes order Lynk -> sheet, email welcome, cek harian, dan kirim pembeli lama: node alat/uji-order.js. Semua ditiru di memori; tidak membaca .env.
const assert = require('assert'), http = require('http'), crypto = require('crypto');
const fetchAsli = globalThis.fetch;
for (const k of ['VERCEL', 'SITUS_LOKAL', 'EMAIL_LOKAL', 'BERKAS_LOKAL', 'EMAIL_WELCOME', 'EMAIL_UJI']) delete process.env[k];
Object.assign(process.env, { UJI_TIRUAN: '1', SHEET_ID: 'tes', TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '7', RESEND_API_KEY: 'tes', PASSWORD_KUNCI: 'p'.repeat(43), SESI_KUNCI: 's'.repeat(43), LYNK_MERCHANT_KEY: 'kunci', CRON_SECRET: 'cron' });
const setel = {}, T = require('./tiruan').pasangTiruan({ catat: setel });
const O = require('../server/order'), { jalan } = require('./kirim-pembeli-lama'); O.atur.tunggu = 1;
const log = []; for (const k of ['log', 'warn', 'error']) { const asli = console[k]; console[k] = (...a) => { log.push(a.map(String).join(' ')); if (k === 'log' && !diam) asli(...a); }; } let diam = false;
const tab = T.tab['Order Lynk'], PRODUK = 'Panduan Harinesia Motion: Skill + 5 Video';

(async () => {
  const srv = http.createServer((q, s) => require('../api/' + q.url.split('/')[2])(q, s)); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const dasar = 'http://127.0.0.1:' + srv.address().port + '/api/';
  const badan = (ref, lain = {}, luar = {}) => ({ event: 'payment.received', ...luar, data: { message_action: 'SUCCESS', message_id: 'M' + ref, ...(luar.data || {}), message_data: { refId: ref, createdAt: '2026-12-30T20:15:09', customer: { name: 'Sari Dewi', email: ' Sari@Contoh.com', phone: '0812345677889' }, items: [{ title: PRODUK, qty: 1, price: 79000, addons: [] }], totals: { grandTotal: 74500, totalPrice: 79000, convenienceFee: -4500, discount: 0, totalAddon: 0, totalShipping: 0 }, ...lain } } });
  const lynk = async (b, tanda) => { const m = b.data.message_data; const r = await fetchAsli(dasar + 'lynk', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Lynk-Signature': tanda || crypto.createHash('sha256').update(String(m.totals.grandTotal) + m.refId + b.data.message_id + 'kunci').digest('hex') }, body: JSON.stringify(b) }); return r.status + ' ' + await r.text(); };
  const cari = (ref) => tab.filter((r) => r[0] === ref), tele = () => T.tele[T.tele.length - 1].text, surat = () => T.email[T.email.length - 1];

  // order baru: kolom A-K terisi benar, L-O tidak disentuh, email mati secara bawaan
  assert.equal(await lynk(badan('o1')), '200 terkirim');
  assert.deepEqual(cari('o1')[0], ['o1', '2026-12-30 20:15', 'Sari Dewi', 'sari@contoh.com', '62812345677889', PRODUK, '79000', '79000', '', 'SUCCESS', '🆕 Perlu minta review']);
  assert(tele().includes('Tersimpan di sheet, baris ' + (tab.indexOf(cari('o1')[0]) + 1))); assert.equal(T.email.length, 0);
  assert.equal(T.ubah[0].copyPaste.pasteType, 'PASTE_DATA_VALIDATION'); assert.equal(T.ubah[0].copyPaste.destination.startColumnIndex, 10);
  // dikirim ulang: tidak dobel dan tidak dinotif lagi
  let n = T.tele.length; assert.equal(await lynk(badan('o1')), '200 sudah'); assert.equal(cari('o1').length, 1); assert.equal(T.tele.length, n);
  // tanda tangan palsu dan data contoh Lynk tidak pernah masuk sheet
  let p = tab.length; assert.match(await lynk(badan('x1'), 'palsu'), /^401/);
  assert.equal(await lynk(badan('13f8d23beeb2aacbbc01c94060cc88d7')), '200 tes'); assert.equal(await lynk(badan('x2', { customer: { name: 'Lynk User', email: 'user@lynk.id' } })), '200 tes'); assert.equal(tab.length, p);
  // jenis notif lain (mis. gagal bayar) dilaporkan, tidak ditulis sebagai pembeli
  assert.equal(await lynk(badan('x3', {}, { event: 'payment.created' })), '200 dilewati'); assert(tele().includes('payment.created')); assert.equal(tab.length, p);
  // gagal bayar dicatat EXPIRED, tidak dobel, tidak menurunkan yang sudah SUCCESS, dan bisa naik kalau akhirnya dibayar
  assert.equal(await lynk(badan('x4', { customer: { name: 'Gagal', email: 'baru@contoh.com' } }, { event: 'payment.expired' })), '200 gagal-bayar'); assert.deepEqual(cari('x4')[0].slice(9, 11), ['EXPIRED', '🆕 Perlu follow-up']);
  assert.equal(await lynk(badan('x4', {}, { event: 'payment.expired' })), '200 sudah'); assert.equal(cari('x4').length, 1);
  assert.equal(await lynk(badan('x5', {}, { data: { message_action: 'FAILED' } })), '200 gagal-bayar'); assert.equal(cari('x5')[0][10], '✅ Jadi beli');
  assert.equal(await lynk(badan('o1', {}, { event: 'payment.expired' })), '200 sudah'); assert.equal(cari('o1')[0][9], 'SUCCESS');
  assert.equal(await lynk(badan('x4')), '200 terkirim'); assert.equal(cari('x4')[0][9], 'SUCCESS');
  // dulu EXPIRED lalu dibayar: baris yang sama naik, catatan pemilik tetap
  const lama = tab.find((r) => r[0] === 'ref-gagal'); lama[14] = 'catatan pemilik'; assert.equal(await lynk(badan('ref-gagal')), '200 terkirim'); assert.equal(lama[9], 'SUCCESS'); assert.equal(lama[14], 'catatan pemilik'); assert.equal(cari('ref-gagal').length, 1);
  // baris rumus kosong di bawah dilewati, order masuk tepat di bawah yang terakhir
  p = tab.length; for (let i = 0; i < 5; i++) tab.push(['', '', '', '', '', '', '', '', '', '', '', 'rumus']);
  await lynk(badan('o2')); assert.equal(tab[p][0], 'o2'); assert.equal(tab[p][11], 'rumus');
  // diskon, addon, dan qty; nama yang mirip rumus tidak jadi rumus
  await lynk(badan('o3', { customer: { name: '=IMPORTXML("x")', email: 'c@contoh.com' }, items: [{ title: 'A', price: '10,000', qty: 2 }, { title: 'B', price: 5000, qty: 1 }], totals: { grandTotal: 1, totalPrice: 25000, totalAddon: 50000, discount: -5000 } }));
  assert.deepEqual(cari('o3')[0].slice(2, 9), ["'=IMPORTXML(\"x\")", 'c@contoh.com', '', 'A + B', '25000', '70000', '']);
  // order lain mengisi baris yang sama tepat sebelum ditulis: dua-duanya selamat
  let sekali = true; T.sebelumTulis = (t, a) => { if (sekali && t === 'Order Lynk' && /^A\d+:K/.test(a)) { sekali = false; setTimeout(() => { const b = +/\d+/.exec(a)[0]; tab[b - 1].splice(0, 11, 'saingan', '', '', '', '', '', '', '', '', 'SUCCESS', ''); }, 0); } };
  O.atur.tunggu = 25; assert.equal(await lynk(badan('o4')), '200 terkirim'); O.atur.tunggu = 1; T.sebelumTulis = null; assert.equal(cari('o4').length, 1); assert.equal(cari('saingan').length, 1);
  // sheet mati: pemilik diperingatkan, Lynk dijawab 500, email tidak dikirim
  process.env.EMAIL_WELCOME = 'nyala'; T.gangguSheet = true; assert.match(await lynk(badan('o5')), /^500/); T.gangguSheet = false; assert(tele().includes('ORDER BELUM TERSIMPAN')); assert.equal(T.email.length, 0);
  assert.equal(await lynk(badan('o5')), '200 terkirim'); assert.equal(cari('o5').length, 1);

  // email welcome
  assert.deepEqual(surat().to, ['sari@contoh.com']); assert(surat().text.includes('/buat-password/#')); assert.match(cari('o5')[0][19], /^2\d{3}-/); assert.equal(T.kunci.pop(), 'welcome-nyala-o5');
  n = T.email.length; await lynk(badan('o5')); assert.equal(T.email.length, n, 'kiriman ulang tidak boleh mengirim email lagi');
  await lynk(badan('o6', { items: [{ title: 'Jasa Bikin Video', price: 1, qty: 1 }] })); assert.equal(T.email.length, n, 'produk lain tidak dapat akses');
  process.env.EMAIL_WELCOME = 'uji'; process.env.EMAIL_UJI = 'uji@contoh.com'; await lynk(badan('o7')); assert.deepEqual(surat().to, ['uji@contoh.com']); assert(!cari('o7')[0][19]); assert(tele().includes('belum ke pembeli'));
  process.env.EMAIL_WELCOME = 'nyala'; setel.resend = 500; assert.equal(await lynk(badan('o8')), '200 terkirim'); assert.equal(cari('o8')[0][19], 'Gagal'); assert(tele().includes('Email welcome gagal'));
  setel.resend = 409; await lynk(badan('o9')); assert.match(cari('o9')[0][19], /^2/, '409 = sudah pernah terkirim'); setel.resend = 0;

  // cek harian: order yang dinotif tapi hilang dari sheet, dan email gagal dicoba lagi
  T.tab['Bot Data'].push(['lynk:hilang<b>', 'x'], ['lynk:13f8d23beeb2aacbbc01c94060cc88d7', 'x']);
  const l = (await O.cekHarian()).join('\n'); assert(l.includes('1 order belum ada di sheet') && l.includes('hilangb') && !l.includes('13f8')); assert.match(cari('o8')[0][19], /^2/);
  T.tab['Short Form'] = [['No'], ['1', '', '', '', 'Tubuh', 'Gatal', '', 'Drafted']];
  assert.equal((await fetchAsli(dasar + 'pengingat')).status, 401); n = T.tele.length; assert.equal((await fetchAsli(dasar + 'pengingat', { headers: { Authorization: 'Bearer cron' } })).status, 200); assert(T.tele.slice(n).some((x) => String(x.text).includes('Cek order harian')));

  // pembeli lama: bawaan hanya melihat; tiap orang sekali; yang diblokir, gagal bayar, dan produk lain tidak ikut
  diam = true; n = T.email.length; await jalan([]); assert.equal(T.email.length, n);
  const berkas = require('../server/berkas'), bacaAsli = berkas.bacaIsi; berkas.bacaIsi = async () => { throw new Error('R2 mati'); };
  await jalan(['--uji']); assert.equal(T.email.length, n, 'nomor versi tidak terbaca: tidak ada email setengah jadi'); berkas.bacaIsi = async () => ({ versi: '9.8.7', baru: 'gerakan <lebih> halus.' });
  await jalan(['--uji']); assert.deepEqual(surat().to, ['uji@contoh.com']); n = T.email.length;
  assert(surat().subject.includes('versi 9.8.7')); assert(surat().text.includes('/buat-password/?ke=update#') && surat().text.includes('1. Buka email ini di laptop')); assert(surat().html.includes('email-update.jpg') && surat().html.includes('gerakan &lt;lebih&gt; halus') && surat().html.includes('/dashboard/bantuan/#update-skill" style'));
  for (const j of ['welcome', 'punyaAkun', 'lupa', 'diganti']) { const s = require('../server/email').susun(j, { nama: 'Rina', email: 'r@contoh.com', link: 'https://x/#t' }); assert(s.html.includes('/assets/img/email-umum.jpg'), 'banner di ' + j); assert(!/berhenti/i.test(s.text), 'email akses tanpa link berhenti: ' + j); assert(!/undefined|\*\*/.test(s.html + s.text), j); }
  { const s = require('../server/email').susun('beta', { nama: 'Rina', email: 'r@contoh.com', versi: '9.8.7', berhenti: 'https://x/berhenti-email/#t' }); assert(s.subject.includes('3D (Beta)') && s.text.includes('/masuk/?ke=unduhan') && s.text.includes('tetap 9.8.7') && s.html.includes('email-beta.jpg')); assert(s.html.includes('href="https://x/berhenti-email/#t"') && s.text.endsWith('Berhenti di sini: https://x/berhenti-email/#t')); assert.throws(() => require('../server/email').susun('beta', { nama: 'Rina', email: 'r@contoh.com', versi: '9.8.7' }), /link berhenti/); assert(!/undefined|\*\*/.test(s.html + s.text)); }
  await assert.rejects(jalan(['--kirim', '500'])); await assert.rejects(jalan(['--kirim'])); assert.equal(T.email.length, n);
  await assert.rejects(jalan(['--ke', 'lain@contoh.com'])); await assert.rejects(jalan(['--ke'])); assert.equal(T.email.length, n);
  tab.push(['akun-pemilik', '', 'Harinesia', 'pemilik@contoh.com', '', 'Panduan Harinesia Motion (akun pemilik)', '0', '0', '', 'SUCCESS']);
  await jalan(['--ke', 'Pemilik@contoh.com']); assert.deepEqual(surat().to, ['pemilik@contoh.com']); assert(surat().text.includes('/buat-password/#')); assert.match(cari('akun-pemilik')[0][19], /^2/);
  await assert.rejects(jalan(['--ke', 'pemilik@contoh.com'])); n = T.email.length;
  // terjadwal: Resend yang mengirim, link 7 hari dihitung dari jam kirim, gagal tidak ditandai, dan bisa dibatalkan lalu dijadwalkan lagi
  const jamWib = (ms) => new Date(ms + 7 * 3600000).toISOString().slice(0, 16).replace('T', ' '), besok = jamWib(Date.now() + 86400000), kosong = () => tab.filter((r) => r[19] === besok).length;
  for (const j of [undefined, 'besok', '2026-13-40 09:00', jamWib(Date.now() - 60000), jamWib(Date.now() + 40 * 86400000)]) await assert.rejects(jalan(['--kirim', '50', '--jam', j])); assert.equal(T.email.length, n);
  setel.resend = 500; await jalan(['--kirim', '1', '--jam', besok]); assert.equal(kosong(), 0); assert(!T.email[n].to.some((e) => tab.some((r) => r[3] === e && r[19] === 'Gagal'))); setel.resend = 0; n = T.email.length;
  await jalan(['--kirim', '50', '--jam', besok]); const jml = T.email.length - n; assert(jml >= 2); assert.equal(kosong(), jml);
  for (const e of T.email.slice(n)) { assert.equal(jamWib(Date.parse(e.scheduled_at)), besok); const isi = JSON.parse(Buffer.from(/#welcome\.([\w-]+)\./.exec(e.text)[1], 'base64url')); assert.equal(isi.x * 1000, Date.parse(e.scheduled_at) + 7 * 86400000); }
  const kunciAwal = T.kunci.slice(-jml); n = T.email.length; await jalan(['--kirim', '50', '--jam', besok]); assert.equal(T.email.length, n, 'tidak dijadwalkan dua kali');
  setel.batal = 422; await jalan(['--batal']); assert.equal(kosong(), jml, 'yang gagal dibatalkan tetap tercatat'); setel.batal = 0; T.batal = [];
  await jalan(['--batal']); assert.equal(T.batal.length, jml); assert.equal(kosong(), 0);
  await jalan(['--kirim', '50', '--jam', besok]); assert.equal(T.email.length, n + jml); assert(!T.kunci.slice(-jml).some((k) => kunciAwal.includes(k)), 'kunci baru sesudah dibatalkan'); await jalan(['--batal']); n = T.email.length;
  await jalan(['--kirim', '1']); assert.equal(T.email.length, n + 1); await jalan(['--kirim', '50']); const ke = T.email.slice(n).map((e) => e.to[0]); assert.equal(new Set(ke).size, ke.length);
  assert(ke.includes('rina@contoh.com') && ke.includes('budi@contoh.com') && !ke.includes('tutup@contoh.com') && !ke.includes('lain@contoh.com')); assert(T.email[n].subject.includes('udah ada')); assert(!('scheduled_at' in T.email[n])); berkas.bacaIsi = bacaAsli;
  n = T.email.length; await jalan(['--kirim', '50']); assert.equal(T.email.length, n, 'dijalankan dua kali tidak mengirim dua kali'); diam = false;
  // alat/cek-resend.js: .env hanya berubah di baris yang diminta, dan DNS dinilai dengan benar
  const R = require('./cek-resend'); assert.equal(R.isi('A=1\nEMAIL_UJI=x\nB=$2', 'EMAIL_UJI', '$&y'), 'A=1\nEMAIL_UJI=$&y\nB=$2'); assert.equal(R.isi('A=1\n\n', 'C', '3'), 'A=1\nC=3\n'); assert.equal(R.baca('A=1\r\nB=2\r\n', 'A'), '1');
  const baik = { masuk: ['route1.mx.cloudflare.net'], balik: ['feedback-smtp.ap-northeast-1.amazonses.com'], spf: ['v=spf1 include:amazonses.com ~all'], dkim: ['p=' + 'A'.repeat(200)], dmarc: [] }, lolos = (d) => R.nilai({ ...baik, ...d }).every(([ok, , , ops]) => ok || ops);
  assert(lolos({})); for (const d of [{ masuk: ['inbound-smtp.amazonaws.com'] }, { masuk: [] }, { balik: [] }, { spf: [] }, { dkim: ['p='] }]) assert(!lolos(d));
  const cn = { balik: [], spf: [], cSend: ['send.forge.rmta.net'], cRsend: ['rsend.forge.rmta.net'] }; assert(lolos(cn)); assert(!lolos({ ...cn, cRsend: [] })); assert(!lolos({ ...cn, cSend: ['lain.com'] }));
  // tidak ada link atau email pembeli di log fungsi server
  const catatan = log.filter((x) => !/^\s*\d+\. |^(terkirim|gagal)/.test(x)).join('\n'); assert(!/buat-password\/#|sari@contoh/.test(catatan));
  srv.close(); console.log('Semua tes order lolos.');
})().catch((e) => { diam = false; console.log('GAGAL ' + e.stack); process.exit(1); });

// Tes asal order: tombol bayar di Lynk -> order sukses. node alat/uji-asal.js. Semua ditiru di memori, tidak membaca .env.
const assert = require('assert'), http = require('http'), crypto = require('crypto');
const fetchAsli = globalThis.fetch;
for (const k of ['VERCEL', 'SITUS_LOKAL', 'EMAIL_LOKAL', 'BERKAS_LOKAL', 'EMAIL_WELCOME', 'EMAIL_UJI']) delete process.env[k];
Object.assign(process.env, { UJI_TIRUAN: '1', SHEET_ID: 'tes', TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '7', RESEND_API_KEY: 'tes', PASSWORD_KUNCI: 'p'.repeat(43), SESI_KUNCI: 's'.repeat(43), LYNK_MERCHANT_KEY: 'kunci', CRON_SECRET: 'cron' });
const T = require('./tiruan').pasangTiruan(), O = require('../server/order'), A = require('../server/asal'); O.atur.tunggu = 1;
const PRODUK = 'Panduan Harinesia Motion: Skill + 5 Video', tab = T.tab['Order Lynk'], kini = Date.now(), HARI = 86400000;
const wib = (ms) => new Date(ms).toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 19);
const IKLAN_A = ['meta', 'paid', 'promo-v3', 'video-a'], IKLAN_B = ['meta', 'paid', 'promo-v3', 'video-b'];

(async () => {
  const srv = http.createServer((q, r) => require('../api/' + q.url.split('/')[2])(q, r)); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + srv.address().port, kirim = (jalur, isi, h = {}) => fetchAsli(url + '/api/' + jalur, { method: 'POST', headers: h, body: JSON.stringify(isi) });
  const bayar = async (email, utm, dari = '', h = { Origin: 'https://lynk.id' }) => { const r = await kirim('situs', { bayar: { kode: A.kodeEmail(email), utm, dari } }, h); return { s: r.status, ...(await r.json()) }; };
  const lynk = async (ref, ms = kini, email = ref + '@contoh.com') => { const b = { event: 'payment.received', data: { message_action: 'SUCCESS', message_id: 'M', message_data: { refId: ref, createdAt: wib(ms).replace(' ', 'T'), customer: { name: 'Sari', email, phone: '0812345677889' }, items: [{ title: PRODUK, qty: 1, price: 79000 }], totals: { grandTotal: 1, totalPrice: 79000 } } } };
    const r = await kirim('lynk', b, { 'X-Lynk-Signature': crypto.createHash('sha256').update('1' + ref + 'Mkunci').digest('hex') }); assert.equal(r.status, 200); return asal(ref); };
  const asal = (ref) => tab.find((x) => x[0] === ref)[20] || '', tele = () => T.tele[T.tele.length - 1].text;

  assert.equal(await lynk('sebelum-ada', kini - 3 * HARI), '');   // order sebelum pencatatan: dibiarkan kosong

  // hanya dari halaman Lynk, dan emailnya tidak tersimpan di catatan
  assert.equal((await bayar('a@contoh.com', IKLAN_A, '', {})).s, 403); assert.equal((await bayar('a@contoh.com', IKLAN_A, '', { Origin: 'https://jahat.com' })).s, 403);
  assert.equal((await (await kirim('situs', { bayar: { kode: 'xx', utm: [] } }, { Origin: 'https://lynk.id' })).json()).ok, false);
  assert.equal((await bayar(' Iklan-A@contoh.com ', IKLAN_A)).ok, true); assert.deepEqual(T.tab['Asal Bayar'][0], ['Waktu', 'UTM', 'Kode email']); assert(!/@/.test(JSON.stringify(T.tab['Asal Bayar'])));

  // dua pembeli di menit yang sama dari iklan berbeda tidak tertukar
  await bayar('iklan-b@contoh.com', IKLAN_B);
  assert.equal(await lynk('iklan-a'), 'utm_source=meta&utm_medium=paid&utm_campaign=promo-v3&utm_content=video-a'); assert(tele().includes('📍 UTM: <b>utm_source=meta&amp;utm_medium=paid&amp;utm_campaign=promo-v3&amp;utm_content=video-a</b>')); assert.equal(tab[0][20], 'UTM');
  assert.equal(await lynk('iklan-b'), 'utm_source=meta&utm_medium=paid&utm_campaign=promo-v3&utm_content=video-b');
  const n = T.tele.length; await lynk('iklan-a'); assert.equal(T.tele.length, n);   // kiriman ulang

  // bukan iklan, langsung, langsung di Lynk, dan skrip diblokir
  await bayar('bio@contoh.com', ['instagram', 'bio', '', '']); assert.equal(await lynk('bio'), 'utm_source=instagram&utm_medium=bio');
  await bayar('langsung@contoh.com', ['langsung', '', '', '']); assert.equal(await lynk('langsung'), 'utm_source=langsung');
  await bayar('dilynk@contoh.com', ['', '', '', ''], 'l.instagram.com'); assert.equal(await lynk('dilynk'), 'Tanpa UTM (dari l.instagram.com)');
  assert.equal(await lynk('diblokir'), 'Tidak terbaca');
  // gagal bayar dulu lewat iklan A, coba lagi lewat iklan B: yang terakhir dipakai. Isi berbahaya dibersihkan.
  await bayar('ulang@contoh.com', IKLAN_A); await bayar('ulang@contoh.com', IKLAN_B); assert.match(await lynk('ulang'), /video-b$/);
  await bayar('rumus@contoh.com', ['=IMPORTXML("x")', 'paid', '<b>', '']); assert.equal(await lynk('rumus'), 'utm_source=importxmlx&utm_medium=paid&utm_campaign=b');

  // sheet gangguan: order dan notif tetap jalan, dilengkapi malamnya
  await bayar('malam@contoh.com', IKLAN_A); const asli = A.tandaiOrder; A.tandaiOrder = async () => { throw new Error('gangguan'); };
  assert.equal(await lynk('malam'), ''); assert(tele().includes('dicoba lagi nanti malam')); A.tandaiOrder = asli;
  await O.cekHarian(); assert.match(asal('malam'), /video-a$/); assert.equal(asal('sebelum-ada'), '');

  // cookie dipasang ulang 90 hari hanya kalau isinya wajar
  const kue = async (c) => (await kirim('situs', { asal: 1 }, { Cookie: c })).headers.get('set-cookie');
  assert.equal(await kue('x=1; harinesia-asal=meta%7Cpaid%7Cp%7Cv'), 'harinesia-asal=meta%7Cpaid%7Cp%7Cv; Max-Age=7776000; Path=/; SameSite=Lax; Secure');
  assert.equal(await kue('harinesia-asal=<script>'), null); assert.equal(await kue('x=1'), null);
  srv.close(); console.log('Semua tes asal order lolos.');
})().catch((e) => { console.error(e); process.exit(1); });

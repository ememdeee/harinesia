// Tes semua fungsi di api/ tanpa internet dan tanpa data asli: node alat/uji-api.js
// Google Sheets & Telegram ditiru di memori. Dengan UJI_SHEET + UJI_TOKEN, bagian Sheets dijalankan ke Spreadsheet PERCOBAAN sungguhan.
const assert = require('assert'), http = require('http'), crypto = require('crypto');
const ASLI = process.env.UJI_SHEET, fetchAsli = globalThis.fetch;
if (ASLI && crypto.createHash('sha256').update(ASLI).digest('hex') === '5f01f22b1e03185338906bd43c24499b4cd6274e59f3aefbd9d9bc3768b80cae') throw new Error('Jangan tes di Sheet asli');
Object.assign(process.env, { SHEET_ID: ASLI || 'tes', TELEGRAM_BOT_TOKEN: 'T', TELEGRAM_CHAT_ID: '77', TELEGRAM_WEBHOOK_SECRET: 'rahasia', KUPON_PIN: 'pin-tes-123', LYNK_MERCHANT_KEY: 'kunci', CRON_SECRET: 'cron' });
const kepala = { 'Newsletter': 5, 'Kupon': 3, 'Survei': 6, 'Afiliasi': 16, 'Ide Konten': 4, 'Kompetitor & Referensi': 6 }, tab = {};
for (const [k, n] of Object.entries(kepala)) tab[k] = [Array.from({ length: n }, (_, i) => 'H' + (i + 1))];
tab['Admin Template'] = [['ID', 'Judul', 'Kanal', 'Isi', 'Status'], ['order', 'Order', 'WA', 'Halo Kak! 🙏\n\nMakasih ✅', 'Aktif'], ['afiliasi-baru', 'Baru', 'WA', 'Halo {nama} 😊', 'Aktif'], ['afiliasi-aktif', 'Aktif', 'WA', 'Link: {link_web}', 'Aktif']];
tab['Order Lynk'] = [['Ref', 'Tanggal', 'Nama', 'Email', 'WA', 'Produk', 'Harga', 'Total', 'Voucher', 'Status Lynk', 'Status follow-up']];
tab['Short Form'] = [['No', 'Hari', 'Tgl', 'Hari', 'Kategori', 'Judul', 'Desk', 'Status', 'Script'], ['1', '', '', '', 'Tubuh', 'Kenapa <gatal>', '', 'Drafted'], ['2', '', '', '', 'Alam', 'Pelangi', '', 'Not yet']];

const tele = []; let teleGagal = 0, idPesan = 100;
const kol = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
function sheetsTiruan(url, o) {
  const u = decodeURIComponent(new URL(url).pathname), isi = o.body && JSON.parse(o.body), hasil = (d, s = 200) => new Response(JSON.stringify(d), { status: s });
  if (u.endsWith(':batchUpdate')) { tab[isi.requests[0].addSheet.properties.title] = []; return hasil({}); }
  const [, nama, a1] = /'(.+)'!([^:]+(?::[A-Z]+\d*)?)/.exec(u), t = tab[nama.replace(/''/g, "'")];
  if (!t) return hasil({ error: { message: 'Unable to parse range: ' + nama } }, 400);
  const [, k1, b1, k2, b2] = /^([A-Z]+)(\d*)(?::([A-Z]+)(\d*))?$/.exec(a1), sel = (v) => new URL(url).searchParams.get('valueInputOption') === 'RAW' ? String(v) : String(v).replace(/^'/, '');
  if (u.includes(':append')) { t.push(isi.values[0].map(sel)); return hasil({ updates: { updatedRange: nama + '!A' + t.length + ':Z' + t.length } }); }
  const r1 = Number(b1 || 1) - 1;
  if (o.method === 'PUT') { isi.values.forEach((v, i) => { const r = (t[r1 + i] = t[r1 + i] || []); v.forEach((x, j) => { while (r.length < kol(k1) + j) r.push(''); r[kol(k1) + j] = sel(x); }); }); return hasil({}); }
  return hasil({ values: t.slice(r1, k2 ? (b2 ? Number(b2) : undefined) : r1 + 1).map((r) => r.slice(kol(k1), kol(k2 || k1) + 1)) });
}
globalThis.fetch = async (url, o = {}) => {
  url = String(url);
  if (url.startsWith('https://api.telegram.org/')) {
    const metode = url.split('/').pop();
    if (teleGagal > 0) { teleGagal--; return new Response(JSON.stringify({ ok: false, description: 'tes' })); }
    tele.push({ metode, ...JSON.parse(o.body) }); return new Response(JSON.stringify({ ok: true, result: { message_id: ++idPesan } }));
  }
  if (url.startsWith('https://sheets.googleapis.com/') && !ASLI) return sheetsTiruan(url, o);
  return fetchAsli(url, o);
};
const sheets = require('../server/sheets'); sheets.aturToken(async () => process.env.UJI_TOKEN || 'x');
console.error = console.warn = () => {};

(async () => {
  const srv = http.createServer((q, s) => require('../api/' + q.url.split('/')[2].split('?')[0])(q, s)); await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const pos = async (jalur, isi, h = {}) => { const r = await fetchAsli('http://127.0.0.1:' + srv.address().port + '/api/' + jalur, { method: 'POST', headers: { 'Content-Type': 'text/plain', ...h }, body: typeof isi === 'string' ? isi : JSON.stringify(isi) }); const t = await r.text(); try { return { s: r.status, d: JSON.parse(t) }; } catch { return { s: r.status, d: t }; } };
  const situs = async (b) => (await pos('situs', b)).d, akhir = () => tele[tele.length - 1];

  // formulir situs
  assert.deepEqual(await situs({ kuponAdmin: { pin: 'salah' } }), { ok: false, error: 'wrong_pin' });
  assert.equal((await situs({ kuponAdmin: { pin: 'pin-tes-123', kode: 'hari15-abc' } })).kode, 'HARI15-ABC');
  assert.deepEqual(await situs({ newsletter: { name: '=1+1', email: 'Budi@Contoh.com', source: 'tes' } }), { ok: true, kupon: 'HARI15-ABC' });
  assert.deepEqual(await situs({ newsletter: { name: 'x', email: 'budi@contoh.com' } }), { ok: true, duplicate: true, kupon: 'HARI15-ABC' });
  assert.equal((await sheets.ambil('Newsletter', 'B2:E'))[0].join('|'), (ASLI ? '' : '') + '=1+1|budi@contoh.com|tes|HARI15-ABC');
  assert.equal((await situs({ newsletter: { email: 'bukan' } })).error, 'invalid_email');
  assert.deepEqual(await situs({ survei: { alasan: 'Mahal', teks: 'a\nb' } }), { ok: true });
  assert.deepEqual(await situs({ afiliasi: { aksi: 'daftar', nama: 'Siti Aminah', email: 's@contoh.com', wa: '0812-3456-7890', tiktok: '@siti' } }), { ok: true });
  assert.deepEqual(await situs({ afiliasi: { aksi: 'cek', email: 's@contoh.com' } }), { ok: true, ada: true, nama: 'Siti Aminah', status: 'Mau daftar' });
  await sheets.tulis('Afiliasi', 'I2:J2', [['Aktif', '1234567']]);
  assert.equal((await situs({ afiliasi: { aksi: 'cek', email: 's@contoh.com' } })).uid, '1234567');
  const aff = (await sheets.ambil('Afiliasi', 'D2:P2'))[0];
  assert.equal(aff[0], '6281234567890');
  if (ASLI) {   // rumus benar-benar dihitung Google
    assert.deepEqual(aff.slice(8), ['https://harinesia.id/panduan/?uid=1234567', 'https://lynk.id/a/1234567/wnmpxd248wmr', 'https://lynk.id/a/1234567/wnmpxd248wmr/checkout', '💬 Chat WA', '✉️ Email Gmail']);
    const mentah = (await (await fetchAsli('https://sheets.googleapis.com/v4/spreadsheets/' + ASLI + "/values/'Newsletter'!A2?valueRenderOption=UNFORMATTED_VALUE", { headers: { Authorization: 'Bearer ' + process.env.UJI_TOKEN } })).json()).values[0][0];
    assert.equal(typeof mentah, 'number', 'tanggal harus tersimpan sebagai tanggal');
  }

  // Lynk
  const order = (ref, lain = {}) => ({ event: 'payment.received', data: { message_action: 'SUCCESS', message_id: 'M' + ref, message_data: { refId: ref, customer: { name: 'A <b>', email: 'a@contoh.com', phone: '0812345677889' }, items: [{ title: 'Motion', qty: 1, addons: [{ name: 'Bonus' }] }], totals: { grandTotal: 72000 }, ...lain } } });
  const tanda = (b) => crypto.createHash('sha256').update('72000' + b.data.message_data.refId + b.data.message_id + 'kunci').digest('hex');
  const lynk = (b, t) => pos('lynk', b, { 'Content-Type': 'application/json', 'X-Lynk-Signature': t || tanda(b) });
  assert.equal((await lynk(order('r1'))).d, 'terkirim');
  assert(akhir().text.includes('Rp72.000') && akhir().text.includes('A &lt;b&gt;'));
  assert.equal(akhir().reply_markup.inline_keyboard[0][0].url, 'https://wa.me/62812345677889?text=' + encodeURIComponent('Halo Kak!\n\nMakasih'));
  let n = tele.length; assert.equal((await lynk(order('r1'))).d, 'sudah'); assert.equal(tele.length, n);
  assert.equal((await lynk(order('r2'), 'palsu')).s, 401); assert(akhir().text.includes('tidak cocok'));
  assert.equal((await lynk(order('r3', { customer: { name: 'B', email: 'b@contoh.com' } }))).d, 'terkirim'); assert(akhir().reply_markup.inline_keyboard[0][0].url.includes('mail.google.com'));
  teleGagal = 2; assert.equal((await lynk(order('r4'))).s, 500); assert.equal((await lynk(order('r4'))).d, 'terkirim');
  delete process.env.LYNK_MERCHANT_KEY; assert.equal((await lynk(order('r5'))).d, 'belum aktif');

  // bot
  let uid = 1; const H = { 'X-Telegram-Bot-Api-Secret-Token': 'rahasia' }, bot = (u) => pos('telegram', { update_id: uid++, ...u }, H);
  const tulis = (text, soal) => bot({ message: { chat: { id: 77 }, text, ...(soal ? { reply_to_message: { from: { is_bot: true }, text: soal } } : {}) } });
  const tap = (d, m = { chat: { id: 77 }, message_id: 5, text: 'x\n\nisi' }, dari = 77) => bot({ callback_query: { id: 'q', from: { id: dari }, data: d, message: m } });
  assert.equal((await pos('telegram', { update_id: 0 })).s, 401);
  n = tele.length; await bot({ message: { chat: { id: 99 }, text: '/sisa' } }); assert.equal(tele.length, n, 'orang lain diabaikan');
  await tulis('/sisa'); assert(akhir().text.includes('Drafted: 1') && akhir().text.includes('#2 (Alam) Pelangi'));
  assert.equal((await pos('telegram?s=rahasia', { register: { row: 2, video_id: 11, reply_id: 12, cover_id: 13, caption: 'cap & tes' } })).d, 'REGISTERED_2');
  assert.equal((await pos('telegram?s=rahasia', { script: { row: 3, text: '=naskah' } })).d, 'SCRIPT_SAVED_3'); assert.equal((await sheets.ambil('Short Form', 'I3'))[0][0], '=naskah');
  assert.equal((await pos('telegram?s=salah', { register: { row: 2, video_id: 1 } })).s, 401);
  await tulis('/drafted'); assert.equal(akhir().reply_markup.inline_keyboard[0].length, 2);
  n = tele.length; await tap('re:2'); assert.deepEqual(tele.slice(n).map((x) => x.metode), ['copyMessage', 'copyMessage', 'copyMessage', 'answerCallbackQuery']); assert(akhir().text.includes('dikirim ulang'));
  await tap('pub:3'); assert(akhir().show_alert && akhir().text.includes('tidak diubah'));
  await tap('pub:2'); assert.equal((await sheets.ambil('Short Form', 'H2'))[0][0], 'Published');
  await tap('draft:2'); assert.equal((await sheets.ambil('Short Form', 'H2'))[0][0], 'Drafted');
  await tap('lpub:2', undefined, 99); assert.equal(akhir().text, 'Bot pribadi.');
  const cron = async (h) => (await fetchAsli('http://127.0.0.1:' + srv.address().port + '/api/pengingat', { headers: h })).status;
  assert.equal(await cron({}), 401); assert.equal(await cron({ Authorization: 'Bearer cron' }), 200); assert(akhir().text.startsWith('⏰'));
  if (!ASLI) {
    await tap('lpub:2'); assert(tele.some((x) => x.metode === 'editMessageText' && x.text.includes('Tidak ada video Drafted'))); assert.equal(await cron({ Authorization: 'Bearer cron' }), 200);
    await tulis('/ide topik baru https://a.co/x'); assert(akhir().text.includes('#1 tersimpan')); await tulis('/ide'); assert(akhir().reply_markup.force_reply);
    await tulis('ide dua', '💡 Tulis idenya (topik'); await tulis('/ideku'); assert(akhir().text.includes('2 ide') && akhir().text.includes('ide dua'));
    await tulis('/kompetitor'); await tap('ref:add:Kompetitor'); assert(akhir().text.startsWith('🎯'));
    await tulis('https://tiktok.com/@a Akun A | bagus', '🎯 Tulis kompetitor: x'); assert(akhir().text.includes('(TikTok)')); await tulis('https://tiktok.com/@a', '🎯 Tulis kompetitor: x'); assert(akhir().text.includes('sudah ada'));
    await tap('ref:list:Kompetitor'); assert(akhir().text.includes('Akun A')); await tap('ref:list:Referensi'); assert(akhir().text.includes('Belum ada'));
    await tulis('/template'); assert.equal(akhir().reply_markup.inline_keyboard.length, 4); await tap('tpl:s:order'); assert(akhir().text.startsWith('<pre>Halo Kak'));
    await tulis('Judul\nIsi & tes', '📋 Tulis template: x'); assert(akhir().text.includes('tersimpan')); await tulis('/tpl'); assert.equal(akhir().reply_markup.inline_keyboard.length, 5);
    await tap('tpl:rm:order'); await tulis('/tpl'); assert.equal(akhir().reply_markup.inline_keyboard.length, 4); await tulis('halo'); assert(akhir().text.startsWith('Perintah'));
    for (let i = 0; i < 9; i++) await situs({ kuponAdmin: { pin: 'x' } }); assert.equal((await situs({ kuponAdmin: { pin: 'pin-tes-123' } })).error, 'busy');
    assert.equal((await pos('situs', 'bukan json')).s, 400);
  }
  srv.close(); console.log('Semua tes lolos (' + (ASLI ? 'Spreadsheet percobaan' : 'offline') + ').');
})().catch((e) => { console.log('GAGAL', e.stack.split('\n').slice(0, 8).join('\n')); process.exit(1); });

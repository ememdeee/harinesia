// Tes server/sandi.js. Jalan: node alat/uji-sandi.js (kunci tes dibuat acak, tidak membaca .env)
const assert = require('assert'), crypto = require('crypto');
process.env.PASSWORD_KUNCI = crypto.randomBytes(32).toString('base64url');
process.env.SESI_KUNCI = crypto.randomBytes(32).toString('base64url');
const s = require('../server/sandi');

(async () => {
  const sandi = crypto.randomBytes(9).toString('base64url'), lain = sandi + 'x', E = 'rina@contoh.com', J = Date.now();
  // password
  for (const p of ['1234567', '12345678', 'Bismillah', 'aaaaaaaaaa', E, undefined, 'x'.repeat(201)]) assert.ok(s.periksaBaru(p, E), 'harus ditolak: ' + p);
  assert.equal(s.periksaBaru(sandi, E), '');
  const [h, h2] = await Promise.all([s.buatHash(sandi, E), s.buatHash(sandi, E)]);
  assert.notEqual(h, h2, 'garam harus beda'); assert.ok(!h.includes(sandi)); assert.match(h, /^s1\$[\w-]+\$[\w-]+$/);
  const hasil = await Promise.all([s.cocok(sandi, ' RINA@contoh.com ', h), s.cocok(lain, E, h), s.cocok(sandi, 'budi@contoh.com', h), s.cocok(sandi, E, ''), s.cocok('', E, ''), s.cocok({}, E, h), s.cocok(sandi, E, 's1$$'), s.cocok(sandi, E, 'Blokir')]);
  assert.deepEqual(hasil, [true, false, false, false, false, false, false, false]);
  const asli = process.env.PASSWORD_KUNCI; process.env.PASSWORD_KUNCI = 'k'.repeat(40);
  assert.equal(await s.cocok(sandi, E, h), false, 'kunci beda harus gagal'); process.env.PASSWORD_KUNCI = asli;
  // link: umur, sekali pakai, tidak bisa diubah, tidak bisa ditukar jenisnya
  const w = s.buatTanda('welcome', 'Rina@Contoh.com', '', J), boleh = ['welcome', 'reset'], hari = 864e5, d = s.bacaTanda(w, boleh, J);
  assert.equal(d.email, E); assert.ok(s.masihBerlaku(d, '')); assert.ok(!s.masihBerlaku(d, h), 'mati sesudah password dibuat');
  assert.ok(s.bacaTanda(w, boleh, J + 7 * hari - 5000)); assert.equal(s.bacaTanda(w, boleh, J + 7 * hari), null);
  const r = s.buatTanda('reset', E, h, J), dr = s.bacaTanda(r, boleh, J + 3590e3);
  assert.ok(s.masihBerlaku(dr, h)); assert.ok(!s.masihBerlaku(dr, h2)); assert.equal(s.bacaTanda(r, boleh, J + 3600e3), null);
  const [j, isi, t] = r.split('.'), palsu = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(isi, 'base64url')), e: 'budi@contoh.com' })).toString('base64url');
  for (const x of [`${j}.${palsu}.${t}`, `welcome.${isi}.${t}`, `sesi.${isi}.${t}`, `${j}.${isi}`, `${j}.${isi}.`, r + '.x', '', null, 'constructor.a.b', '...']) assert.equal(s.bacaTanda(x, ['welcome', 'reset', 'sesi'], J), null, String(x));
  assert.equal(s.bacaTanda(r, ['sesi'], J), null); assert.match(s.buatLink('reset', E, h), /^https:\/\/www\.harinesia\.id\/buat-password\/#reset\./);
  // sesi
  const c = s.cookieMasuk(E, h, J), req = (v) => ({ headers: { cookie: v } });
  assert.match(c, /; Path=\/; Max-Age=2592000; HttpOnly; Secure; SameSite=Lax$/);
  const ses = s.bacaSesi(req('a=1; ' + c.split(';')[0] + '; b=2'), J);
  assert.equal(ses.email, E); assert.ok(s.masihBerlaku(ses, h)); assert.ok(!s.masihBerlaku(ses, h2), 'sesi lama mati sesudah ganti password');
  assert.equal(s.bacaSesi(req(c.split(';')[0]), J + 30 * hari), null); assert.equal(s.bacaSesi({ headers: {} }), null);
  assert.equal(s.bacaSesi(req('__Host-hm=' + r), J), null, 'link reset tidak bisa jadi sesi'); assert.match(s.cookieKeluar(), /Max-Age=0/);
  process.env.SESI_KUNCI = 'pendek'; assert.throws(() => s.buatTanda('sesi', E, h), /terlalu pendek/);
  console.log('Semua tes sandi lolos.');
})().catch((e) => { console.error(e); process.exit(1); });

// Password, link aman, dan sesi login pembeli. Tidak menyentuh sheet: pemanggil yang membaca dan menyimpan hash-nya.
// Tidak ada fungsi di sini yang menulis log, supaya password, hash, dan link tidak pernah ikut tercatat.
const crypto = require('crypto');
const { env, sama, situs } = require('./umum');

const N = 2 ** 15, R = 8, P = 3, PANJANG = 32;
const HARI = 86400, UMUR = { welcome: 7 * HARI, reset: 3600, sesi: 30 * HARI, unduh: HARI, 'unduh-beta': HARI, berhenti: 730 * HARI };
const COOKIE = '__Host-hm';

const rapiEmail = (e) => String(e || '').trim().toLowerCase();
function kunci(nama) {
  const k = env(nama);
  if (k.length < 32) throw new Error(nama + ' terlalu pendek, minimal 32 karakter acak');
  return k;
}
const hmac = (nama, ...isi) => crypto.createHmac('sha256', kunci(nama)).update(JSON.stringify(isi)).digest('base64url');

// maxmem dinaikkan karena batas bawaan Node (32 MB) persis di bawah kebutuhan setelan ini
const scrypt = (sandi, garam) => new Promise((ya, gagal) => crypto.scrypt(String(sandi).normalize('NFKC'), garam, PANJANG, { N, r: R, p: P, maxmem: 64 * 1024 * 1024 }, (e, h) => (e ? gagal(e) : ya(h.toString('base64url')))));

// ---------- password ----------
const UMUM = new Set('12345678 123456789 1234567890 0123456789 87654321 11111111 00000000 88888888 12341234 11223344 password password1 password123 passw0rd qwertyui qwerty123 qwertyuiop asdfghjk 1q2w3e4r abcd1234 abc12345 iloveyou sayangku sayang123 bismillah bismillah123 indonesia indonesia123 rahasia123 katasandi harinesia harinesia123 harinesiamotion admin123 anjing123'.split(' '));
// Kalimat untuk pembeli kalau password baru belum bisa dipakai, '' kalau sudah oke
function periksaBaru(sandi, email) {
  const s = typeof sandi === 'string' ? sandi.normalize('NFKC') : '', kecil = s.toLowerCase(), e = rapiEmail(email);
  if ([...s].length < 8) return 'Password minimal 8 karakter.';
  if (s.length > 200) return 'Password-nya kepanjangan, maksimal 200 karakter.';
  if (UMUM.has(kecil) || /^(.)\1+$/.test(s) || kecil === e || kecil === e.split('@')[0]) return 'Password ini gampang ditebak. Coba yang lain, ya.';
  return '';
}
// Hash dikunci dengan PASSWORD_KUNCI bersama email, jadi hash yang tersalin ke baris orang lain tidak bisa dipakai.
async function buatHash(sandi, email) {
  const garam = crypto.randomBytes(16).toString('base64url');
  return ['s1', garam, hmac('PASSWORD_KUNCI', 'sandi', rapiEmail(email), await scrypt(sandi, garam))].join('$');
}
async function cocok(sandi, email, tersimpan) {
  const [v, garam, tanda] = String(tersimpan || '').split('$'), sah = v === 's1' && !!garam && !!tanda;
  const layak = typeof sandi === 'string' && sandi.length <= 200;
  // Tetap menghitung walau emailnya tidak ada, supaya lama jawabannya tidak membocorkan siapa yang pembeli
  const hasil = hmac('PASSWORD_KUNCI', 'sandi', rapiEmail(email), await scrypt(layak ? sandi : '', sah ? garam : 'kosong'));
  return sah && layak && sama(hasil, tanda);
}

// ---------- link aman dan sesi ----------
// Terikat pada hash saat dibuat: begitu password diganti, semua link dan sesi lama mati.
const sidik = (email, hash) => hmac('SESI_KUNCI', 'sidik', rapiEmail(email), String(hash || '')).slice(0, 22);
function buatTanda(jenis, email, hash, kini = Date.now()) {
  if (!Object.hasOwn(UMUR, jenis)) throw new Error('Jenis tanda tidak dikenal: ' + jenis);
  const isi = Buffer.from(JSON.stringify({ e: rapiEmail(email), x: Math.floor(kini / 1000) + UMUR[jenis], s: sidik(email, hash) })).toString('base64url');
  return jenis + '.' + isi + '.' + hmac('SESI_KUNCI', 'tanda', jenis, isi);
}
// { jenis, email, sidik } kalau asli dan belum lewat waktu, selain itu null. Sesudah ini pemanggil WAJIB memanggil masihBerlaku().
function bacaTanda(tanda, jenisBoleh, kini = Date.now()) {
  const [jenis, isi, ttd, lebih] = String(tanda || '').slice(0, 2000).split('.');
  if (lebih !== undefined || !Object.hasOwn(UMUR, jenis) || !jenisBoleh.includes(jenis) || !sama(hmac('SESI_KUNCI', 'tanda', jenis, isi), ttd)) return null;
  const d = JSON.parse(Buffer.from(isi, 'base64url').toString('utf8'));
  return d.x * 1000 > kini ? { jenis, email: d.e, sidik: d.s } : null;
}
const masihBerlaku = (data, hashSekarang) => !!data && sama(data.sidik, sidik(data.email, hashSekarang));

const buatLink = (jenis, email, hash, kini) => situs() + '/buat-password/#' + buatTanda(jenis, email, hash, kini);
// Link berhenti dapat email pengumuman. Hanya bisa dipakai untuk itu: tidak membuka akun, dan tetap jalan walau password diganti.
const linkBerhenti = (email) => situs() + '/berhenti-email/#' + buatTanda('berhenti', email, '');
const cookieMasuk = (email, hash, kini) => `${COOKIE}=${buatTanda('sesi', email, hash, kini)}; Path=/; Max-Age=${UMUR.sesi}; HttpOnly; Secure; SameSite=Lax`;
const cookieKeluar = () => `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
function bacaSesi(req, kini) {
  const c = String((req.headers && req.headers.cookie) || '').split(';').map((x) => x.trim()).find((x) => x.startsWith(COOKIE + '='));
  return c ? bacaTanda(c.slice(COOKIE.length + 1), ['sesi'], kini) : null;
}

module.exports = { periksaBaru, buatHash, cocok, buatTanda, bacaTanda, masihBerlaku, buatLink, linkBerhenti, cookieMasuk, cookieKeluar, bacaSesi, UMUR };

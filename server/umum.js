// Dipakai semua fungsi di api/. Semua rahasia dibaca dari environment variable Vercel, tidak ada yang ditulis di kode.
const crypto = require('crypto');

function env(nama) {
  const v = String(process.env[nama] || '').trim();
  if (!v) throw new Error('Environment variable belum diisi: ' + nama);
  return v;
}
function sama(a, b) {   // perbandingan yang tidak membocorkan isi lewat waktu
  const h = (x) => crypto.createHash('sha256').update(String(x || '')).digest();
  return !!a && !!b && crypto.timingSafeEqual(h(a), h(b));
}
// Isi request sebagai objek. Situs mengirim text/plain, Telegram & Lynk application/json. null kalau bukan JSON.
async function bacaJson(req) {
  let b;
  try { b = req.body; } catch { return null; }
  if (b === undefined) {
    const potongan = []; let n = 0;
    for await (const p of req) { n += p.length; if (n > 1e6) return null; potongan.push(p); }
    b = Buffer.concat(potongan);
  }
  if (Buffer.isBuffer(b)) b = b.toString('utf8');
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { return null; } }
  return b && typeof b === 'object' ? b : null;
}
function jawab(res, kode, isi) {
  const teks = typeof isi === 'string';
  res.statusCode = kode;
  res.setHeader('Content-Type', teks ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(teks ? isi : JSON.stringify(isi));
}
function waktu(detik) {   // "2026-12-28 16:05" (WIB), dengan :detik kalau diminta
  return new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, detik ? 19 : 16);
}
// Rem sederhana per menit. Ingatannya per instance Vercel, jadi ini pencegah banjir, bukan pengaman utama.
const hitungan = new Map();
function batas(nama, maks) {
  const k = nama + Math.floor(Date.now() / 60000), n = hitungan.get(k) || 0;
  if (hitungan.size > 200) hitungan.clear();
  if (n >= maks) return false;
  hitungan.set(k, n + 1);
  return true;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Teks dari pengunjung: satu baris, dipotong, dan tidak bisa berubah jadi rumus di Sheet.
const aman = (v, max) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, max).replace(/^([=+\-@])/, "'$1");

// Alamat situs di email dan link. SITUS_LOKAL cuma berlaku di PC sendiri (alat/server-lokal.js).
const situs = () => (!process.env.VERCEL && process.env.SITUS_LOKAL) || 'https://www.harinesia.id';

module.exports = { env, situs, sama, bacaJson, jawab, waktu, batas, esc, aman };

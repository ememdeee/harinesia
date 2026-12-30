// Isi paket di Cloudflare R2 (privat). Yang keluar dari sini cuma link sementara, bukan filenya.
// Untuk mencoba di PC: BERKAS_LOKAL = folder berisi isi.json, filenya disajikan alat/server-lokal.js.
const crypto = require('crypto'), fs = require('fs'), path = require('path');
const { env } = require('./umum');

const lokal = () => (process.env.VERCEL ? '' : String(process.env.BERKAS_LOKAL || '').trim());
const kode = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

// Link bertanda tangan, bawaannya GET (AWS Signature V4, dipakai juga oleh R2)
function tandaiLink({ metode = 'GET', host, jalur, kunciId, rahasia, wilayah = 'auto', detik, tambahan = {}, kini = new Date() }) {
  const t = kini.toISOString().replace(/[-:]|\.\d{3}/g, ''), hari = t.slice(0, 8), lingkup = `${hari}/${wilayah}/s3/aws4_request`;
  const q = { 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': kunciId + '/' + lingkup, 'X-Amz-Date': t, 'X-Amz-Expires': String(detik), 'X-Amz-SignedHeaders': 'host', ...tambahan };
  const tanya = Object.keys(q).sort().map((k) => kode(k) + '=' + kode(q[k])).join('&'), alamat = jalur.split('/').map(kode).join('/');
  const h = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
  const ringkas = crypto.createHash('sha256').update([metode, alamat, tanya, 'host:' + host, '', 'host', 'UNSIGNED-PAYLOAD'].join('\n')).digest('hex');
  const kunci = h(h(h(h('AWS4' + rahasia, hari), wilayah), 's3'), 'aws4_request');
  return `https://${host}${alamat}?${tanya}&X-Amz-Signature=${h(kunci, ['AWS4-HMAC-SHA256', t, lingkup, ringkas].join('\n')).toString('hex')}`;
}
// b = { kunci, unduh?: nama file saat diunduh, jenis?: tipe isi }
function link(b, detik) {
  if (lokal()) return '/berkas-lokal/' + b.kunci.split('/').map(kode).join('/') + (b.unduh ? '?unduh=' + kode(b.unduh) : '');
  const tambahan = {};
  if (b.unduh) tambahan['response-content-disposition'] = `attachment; filename="${b.unduh.replace(/["\\\r\n]/g, '')}"`;
  if (b.jenis) tambahan['response-content-type'] = b.jenis;
  return tandaiLink({ host: env('R2_ACCOUNT_ID') + '.r2.cloudflarestorage.com', jalur: '/' + env('R2_BUCKET') + '/' + b.kunci, kunciId: env('R2_ACCESS_KEY_ID'), rahasia: env('R2_SECRET_ACCESS_KEY'), detik, tambahan });
}

let simpanan = null;
async function bacaIsi() {   // teks dan daftar file paket; diingat 60 detik, dan yang lama dipakai kalau R2 sedang bermasalah
  if (lokal()) return JSON.parse(fs.readFileSync(path.join(lokal(), 'isi.json'), 'utf8'));
  if (simpanan && Date.now() - simpanan.kapan < 60000) return simpanan.isi;
  try {
    const r = await fetch(link({ kunci: 'isi.json' }, 60), { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('R2 ' + r.status);
    simpanan = { kapan: Date.now(), isi: await r.json() };
  } catch (e) { if (!simpanan) throw e; console.warn('isi.json: ' + e.message); }
  return simpanan.isi;
}
module.exports = { link, bacaIsi, tandaiLink };

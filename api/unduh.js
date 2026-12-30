const { jawab } = require('../server/umum');
const { unduh } = require('../server/akun');
// Membuka file paket: dicek dulu loginnya, lalu diarahkan ke link sementara di R2.
module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return jawab(res, 405, 'ditolak');
  const q = new URL(req.url, 'http://x').searchParams, t = q.get('t');
  const pindah = (url) => { res.statusCode = 302; res.setHeader('Location', url); res.setHeader('Cache-Control', 'no-store'); res.setHeader('Referrer-Policy', 'no-referrer'); res.end(); };
  try {
    const h = await unduh(req, { f: q.get('f'), t });
    if (h.url) return pindah(h.url);
    if (h.error === 'tidak-ada') return jawab(res, 404, 'File tidak ada.');
    if (h.error === 'link') return jawab(res, 403, 'Link ini sudah tidak berlaku. Buka harinesia.id/masuk, lalu salin prompt update yang baru.');
    if (h.error === 'blokir') return jawab(res, 403, 'Akun ini lagi ditutup. Chat WhatsApp 0851 5533 4644.');
    // Pemutar video dan gambar butuh kode gagal, sedangkan orang yang membuka tab butuh halaman masuk
    return /^(video|image)$/.test(req.headers['sec-fetch-dest'] || '') ? jawab(res, 401, 'masuk lagi') : pindah('/masuk/?sesi=habis');
  } catch (e) { console.error('unduh: ' + e.message); jawab(res, 500, 'Lagi ada gangguan. Coba lagi sebentar.'); }
};

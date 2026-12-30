const { bacaJson, jawab } = require('../server/umum');
const { jalankan } = require('../server/akun');
// Akun pembeli. Semua lewat POST { aksi: ... } dari halaman situs sendiri.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return jawab(res, 405, 'ditolak');
  let asal = ''; try { asal = new URL(req.headers.origin).host; } catch { /* tanpa Origin ditolak di bawah */ }
  if (!asal || asal !== req.headers.host) return jawab(res, 403, 'ditolak');
  const b = await bacaJson(req);
  if (!b) return jawab(res, 400, { ok: false, error: 'invalid' });
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || (req.socket && req.socket.remoteAddress) || '').split(',')[0].trim();
  try {
    const h = await jalankan(req, b, ip);
    if (h.cookie) res.setHeader('Set-Cookie', h.cookie);
    jawab(res, h.isi.error === 'masuk-lagi' ? 401 : h.isi.error === 'sibuk' ? 429 : 200, h.isi);
  } catch (e) { console.error('akun/' + String(b.aksi).slice(0, 20) + ': ' + e.message); jawab(res, 500, { ok: false, error: 'server' }); }
};

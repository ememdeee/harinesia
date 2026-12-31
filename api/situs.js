const { bacaJson, jawab } = require('../server/umum');
const { situs } = require('../server/situs');
const asal = require('../server/asal');
// Formulir di situs. Terbuka untuk umum, jadi tiap bagian memeriksa isinya sendiri.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return jawab(res, 405, { ok: false, error: 'method' });
  const b = await bacaJson(req);
  if (!b) return jawab(res, 400, { ok: false, error: 'invalid' });
  try {
    if (b.bayar) {   // dari halaman bayar Lynk (alat/gtm-lynk.html)
      if (req.headers.origin !== 'https://lynk.id') return jawab(res, 403, { ok: false, error: 'ditolak' });
      return jawab(res, 200, await asal.catatBayar(b.bayar));
    }
    if (b.asal) {   // cookie UTM dipasang ulang
      const c = asal.cookieUlang(req); if (c) res.setHeader('Set-Cookie', c);
      return jawab(res, 200, { ok: !!c });
    }
    jawab(res, 200, await situs(b));
  }
  catch (e) { console.error(e); jawab(res, 200, { ok: false, error: 'server' }); }
};

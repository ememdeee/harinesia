const { bacaJson, jawab } = require('../server/umum');
const { situs } = require('../server/situs');
// Formulir di situs. Terbuka untuk umum, jadi tiap bagian memeriksa isinya sendiri.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return jawab(res, 405, { ok: false, error: 'method' });
  const b = await bacaJson(req);
  if (!b) return jawab(res, 400, { ok: false, error: 'invalid' });
  try { jawab(res, 200, await situs(b)); }
  catch (e) { console.error(e); jawab(res, 200, { ok: false, error: 'server' }); }
};

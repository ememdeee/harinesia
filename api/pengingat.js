const { env, sama, jawab } = require('../server/umum');
const { pengingat } = require('../server/bot');
// Dipanggil Vercel Cron sekali sehari (vercel.json, 12:00 UTC = 19:00 WIB).
module.exports = async (req, res) => {
  try {
    if (!sama(req.headers.authorization, 'Bearer ' + env('CRON_SECRET'))) return jawab(res, 401, 'ditolak');
    jawab(res, 200, await pengingat());
  } catch (e) { console.error(e); jawab(res, 500, 'gagal'); }
};

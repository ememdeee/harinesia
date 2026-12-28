const { env, sama, bacaJson, jawab } = require('../server/umum');
const { terima, daftarkanVideo, simpanScript } = require('../server/bot');
// Update dari Telegram (header rahasia) dan kiriman skrip di PC (telegram.py / sheet_script.py, ?s=rahasia).
module.exports = async (req, res) => {
  if (req.method !== 'POST') return jawab(res, 200, 'OK');
  try {
    const s = new URL(req.url, 'http://x').searchParams.get('s'), rahasia = env('TELEGRAM_WEBHOOK_SECRET');
    if (!sama(req.headers['x-telegram-bot-api-secret-token'], rahasia) && !sama(s, rahasia)) return jawab(res, 401, 'ditolak');
    const u = await bacaJson(req);
    if (!u) return jawab(res, 200, 'OK');
    if (u.register) return jawab(res, 200, await daftarkanVideo(u.register));
    if (u.script) return jawab(res, 200, await simpanScript(u.script));
    await terima(u);
  } catch (e) { console.error(e); }
  if (!res.writableEnded) jawab(res, 200, 'OK');   // selalu 200, supaya Telegram tidak mengulang update yang sama terus
};

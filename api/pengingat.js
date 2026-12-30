const { env, sama, jawab } = require('../server/umum');
const { pengingat } = require('../server/bot');
const { bersihkan } = require('../server/akun');
const { cekHarian } = require('../server/order');
const { kirim } = require('../server/telegram-api');
// Dipanggil Vercel Cron sekali sehari (vercel.json, 12:00 UTC = 19:00 WIB).
module.exports = async (req, res) => {
  try {
    if (!sama(req.headers.authorization, 'Bearer ' + env('CRON_SECRET'))) return jawab(res, 401, 'ditolak');
    await bersihkan().catch((e) => console.warn('Bersih-bersih catatan login: ' + e.message));
    // Cek order tidak boleh menahan pengingat konten, begitu juga sebaliknya
    await cekHarian().then((l) => l.length && kirim('🛒 <b>Cek order harian</b>\n\n' + l.join('\n\n'))).catch((e) => console.error('Cek order: ' + e.message));
    jawab(res, 200, await pengingat());
  } catch (e) { console.error(e); jawab(res, 500, 'gagal'); }
};

const { bacaJson, jawab, batas } = require('../server/umum');
const { tandaCocok, orderMasuk } = require('../server/lynk');
const { kirim } = require('../server/telegram-api');
// Webhook Lynk.id (Settings -> Integrations -> Webhook). Merchant key baru muncul setelah URL ini disimpan di Lynk.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return jawab(res, 200, 'OK');
  const b = await bacaJson(req), kunci = String(process.env.LYNK_MERCHANT_KEY || '').trim();
  if (!b) return jawab(res, 400, 'invalid');
  if (!kunci) { console.warn('LYNK_MERCHANT_KEY belum diisi, notif dilewati'); return jawab(res, 200, 'belum aktif'); }
  try {
    if (!tandaCocok(b, req.headers['x-lynk-signature'], kunci)) {
      console.warn('Tanda tangan Lynk tidak cocok');
      if (b.event === 'payment.received' && batas('lynk-tanda', 1)) await kirim('⚠️ Ada notif order Lynk yang tanda tangannya tidak cocok, jadi tidak ditampilkan. Cek menu Orders di Lynk.');
      return jawab(res, 401, 'tanda tangan salah');
    }
    jawab(res, 200, await orderMasuk(b));
  } catch (e) { console.error(e); jawab(res, 500, 'gagal'); }   // 500 = Lynk boleh mencoba lagi
};

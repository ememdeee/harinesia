const { env } = require('./umum');
const OWNER = () => env('TELEGRAM_CHAT_ID');
async function tg(metode, isi) {
  const r = await fetch('https://api.telegram.org/bot' + env('TELEGRAM_BOT_TOKEN') + '/' + metode, { method: 'POST',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi) });
  const d = await r.json().catch(() => ({ ok: false, description: 'HTTP ' + r.status }));
  if (!d.ok) console.warn(metode + ': ' + d.description);
  return d;
}
const kirim = (text, lain) => tg('sendMessage', { chat_id: OWNER(), text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...lain });
module.exports = { tg, kirim, OWNER };

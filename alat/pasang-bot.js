// Dijalankan dari PC setelah situs + environment variable di Vercel siap: node alat/pasang-bot.js cek | pasang
//   cek    : memeriksa akses dan alamat webhook sekarang, tidak mengubah apa pun
//   pasang : mengarahkan bot Telegram ke https://www.harinesia.id/api/telegram (TELEGRAM_WEBAPP_URL di .env ikut diganti), memasang menu perintah, dan menyalin
//            catatan video lama (telegram.json) ke tab "Bot Data" supaya tombol "Kirim ulang" tetap jalan
// Rahasia dibaca dari master .env di Desktop (atau env HARINESIA_ENV), tidak pernah ditampilkan.
const fs = require('fs'), path = require('path'), os = require('os');
const SITUS = 'https://www.harinesia.id/api/telegram', VIDEO = path.join(__dirname, '..', '..', 'motion-video');
const berkas = process.env.HARINESIA_ENV || path.join(os.homedir(), 'Desktop', '.env'), E = {};
for (const l of fs.readFileSync(berkas, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0) E[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^["']|["']$/g, ''); }
const tg = async (m, isi) => (await fetch('https://api.telegram.org/bot' + E.TELEGRAM_BOT_TOKEN + '/' + m, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(isi || {}) })).json();
const kirim = async (isi) => { const r = await fetch(SITUS, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': E.TELEGRAM_WEBHOOK_SECRET }, body: JSON.stringify(isi) }); return { kode: r.status, teks: await r.text() }; };

(async () => {
  const aku = await tg('getMe');
  if (!aku.ok) return console.log('Token bot di .env ditolak Telegram.');
  const w = (await tg('getWebhookInfo')).result, uji = await kirim({ register: {} });   // sengaja kosong: jawaban "BAD REGISTER" = rahasianya cocok
  console.log('Bot: @' + aku.result.username + '\nWebhook sekarang: ' + (w.url || '(kosong)').split('?')[0] + (w.last_error_message ? ' | error terakhir: ' + w.last_error_message : ''));
  console.log('Situs: ' + (uji.teks === 'BAD REGISTER' ? 'siap, rahasia cocok' : 'BELUM SIAP (HTTP ' + uji.kode + '). Cek deploy dan environment variable di Vercel.'));
  if (process.argv[2] !== 'pasang') return;
  if (uji.teks !== 'BAD REGISTER') return console.log('Tidak dipasang, supaya bot lama tetap jalan.');
  const r = await tg('setWebhook', { url: SITUS, secret_token: E.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ['message', 'callback_query'] });
  console.log('setWebhook: ' + (r.ok ? 'OK' : r.description));
  if (!r.ok) return;
  fs.writeFileSync(berkas, fs.readFileSync(berkas, 'utf8').replace(/^TELEGRAM_WEBAPP_URL=.*$/m, () => 'TELEGRAM_WEBAPP_URL=' + SITUS));   // telegram.py & sheet_script.py ikut pindah
  const perintah = { sisa: 'Ringkasan status + topik berikutnya', drafted: 'Video Drafted yang belum diupload + kirim ulang', ide: 'Simpan ide konten ke sheet', ideku: '10 ide terbaru',
    kompetitor: 'Tambah / lihat kompetitor & referensi', template: 'Template pesan siap copy (DM / WA)' };
  console.log('setMyCommands: ' + (await tg('setMyCommands', { commands: Object.entries(perintah).map(([command, description]) => ({ command, description })) })).ok);
  // catatan video yang masih Drafted, langsung ke Sheet dalam sekali tulis (yang sudah ada tidak ditimpa)
  for (const l of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) { const i = l.indexOf('='); if (i > 0) process.env[l.slice(0, i)] = l.slice(i + 1); }
  const S = require('../server/sheets'), [ada, kalender] = [await S.data(), await S.ambil('Short Form', 'A2:H400')], baru = []; let beda = 0;
  for (const f of fs.existsSync(VIDEO) ? fs.readdirSync(VIDEO) : []) {
    let d; try { d = JSON.parse(fs.readFileSync(path.join(VIDEO, f, 'telegram.json'), 'utf8')); } catch { continue; }
    const v = d.row && kalender[d.row - 2], kunci = 'vid:' + d.row;
    if (!v || !d.sent || !d.sent.message_id || v[7] !== 'Drafted' || kunci in ada) continue;
    if (String(v[5]).trim() !== String(d.title || '').trim()) { beda++; continue; }   // barisnya sudah bergeser: jangan salah pasang
    baru.push([kunci, JSON.stringify({ v: d.sent.message_id, r: d.sent.reply_id || null, p: d.sent.cover_id || null, c: d.caption || '' })]);
  }
  if (baru.length) await S.tulis('Bot Data', 'A' + (Object.keys(ada).length + 2), baru, true);
  console.log('Catatan video Drafted disalin: ' + baru.length + (beda ? ', dilewati karena judul beda: ' + beda : ''));
})().catch((e) => { console.log('Gagal: ' + e.message); process.exitCode = 1; });

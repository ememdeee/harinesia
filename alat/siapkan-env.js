// Membuat file env siap impor ke Vercel: node alat/siapkan-env.js "<path file JSON service account>"
// Token, chat id, dan secret bot diambil dari master .env di Desktop; KUPON_PIN & SHEET_ID dari .env itu atau dari env dengan nama yang sama; CRON_SECRET dibuat acak.
// Hasilnya .env di folder harinesia (tidak ikut ke Git). .env di Desktop tidak diubah, dan tidak ada nilai rahasia yang ditampilkan.
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const berkas = process.env.HARINESIA_ENV || path.join(os.homedir(), 'Desktop', '.env'), hasil = path.join(__dirname, '..', '.env');
const berhenti = (t) => { console.log(t); process.exit(1); };
if (!process.argv[2]) berhenti('Sebutkan path file JSON service account.');
const sa = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
if (sa.type !== 'service_account' || !sa.private_key || !sa.client_email) berhenti('Itu bukan file kunci service account.');
if (fs.existsSync(hasil)) berhenti('Sudah ada ' + hasil + '. Hapus dulu kalau mau dibuat ulang.');
const env = fs.readFileSync(berkas, 'utf8');
const baca = (k) => ((new RegExp('^' + k + '=(.*)$', 'm').exec(env) || [])[1] || '').trim().replace(/^["']|["']$/g, '');
const nilai = { TELEGRAM_BOT_TOKEN: baca('TELEGRAM_BOT_TOKEN'), TELEGRAM_CHAT_ID: baca('TELEGRAM_CHAT_ID'), TELEGRAM_WEBHOOK_SECRET: baca('TELEGRAM_WEBHOOK_SECRET'),
  KUPON_PIN: process.env.KUPON_PIN || baca('KUPON_PIN'), CRON_SECRET: crypto.randomBytes(24).toString('hex'), SHEET_ID: process.env.SHEET_ID || baca('SHEET_ID'),
  GOOGLE_SERVICE_ACCOUNT_JSON: Buffer.from(JSON.stringify({ client_email: sa.client_email, private_key: sa.private_key })).toString('base64') };   // base64: aman dari masalah kutip & baris baru
const kosong = Object.keys(nilai).filter((k) => !nilai[k]);
if (kosong.length) berhenti('Belum ada nilainya: ' + kosong.join(', '));
fs.writeFileSync(hasil, Object.entries(nilai).map(([k, v]) => k + '=' + v).join('\n') + '\n');
console.log('Siap diimpor ke Vercel: ' + hasil + '\nIsi: ' + Object.keys(nilai).join(', ') + '\nSheet harus di-share sebagai Editor ke: ' + sa.client_email);

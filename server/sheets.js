// Google Sheets lewat service account (env GOOGLE_SERVICE_ACCOUNT_JSON). Sheet-nya harus di-share ke email service account sebagai Editor.
const crypto = require('crypto');
const { env } = require('./umum');

let simpanan = null, ambilToken = null;
const aturToken = (fn) => { ambilToken = fn; };   // hanya untuk tes

async function token() {
  if (ambilToken) return ambilToken();
  if (simpanan && simpanan.habis > Date.now()) return simpanan.token;
  const mentah = env('GOOGLE_SERVICE_ACCOUNT_JSON');   // JSON apa adanya, atau base64-nya (alat/siapkan-env.js)
  const sa = JSON.parse(mentah.startsWith('{') ? mentah : Buffer.from(mentah, 'base64').toString('utf8')), kini = Math.floor(Date.now() / 1000);
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const isi = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/spreadsheets',
    aud: 'https://oauth2.googleapis.com/token', iat: kini, exp: kini + 3600 });
  const jwt = isi + '.' + crypto.createSign('RSA-SHA256').update(isi).sign(String(sa.private_key).replace(/\\n/g, '\n'), 'base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST',
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const d = await r.json();
  if (!d.access_token) throw new Error('Login Google gagal: ' + (d.error_description || d.error || r.status));
  simpanan = { token: d.access_token, habis: Date.now() + 50 * 60000 };
  return d.access_token;
}
async function panggil(metode, jalur, isi) {
  const r = await fetch('https://sheets.googleapis.com/v4/spreadsheets/' + env('SHEET_ID') + jalur, { method: metode,
    headers: { Authorization: 'Bearer ' + await token(), 'Content-Type': 'application/json' }, body: isi ? JSON.stringify(isi) : undefined });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Sheets ' + r.status + ': ' + ((d.error && d.error.message) || ''));
  return d;
}
const alamat = (tab, a1) => encodeURIComponent("'" + tab.replace(/'/g, "''") + "'!" + a1);

// Isi sel seperti yang tampil di layar. Baris kosong di akhir tidak ikut, jadi panjang tiap baris bisa berbeda.
const ambil = async (tab, a1) => (await panggil('GET', '/values/' + alamat(tab, a1))).values || [];
// mentah = simpan apa adanya; tanpa itu nilainya diperlakukan seperti diketik (tanggal jadi tanggal, "=" jadi rumus)
const tulis = (tab, a1, nilai, mentah) => panggil('PUT', '/values/' + alamat(tab, a1) + '?valueInputOption=' + (mentah ? 'RAW' : 'USER_ENTERED'), { values: nilai });
// Menambah satu baris di paling bawah; hasilnya nomor baris itu.
async function tambah(tab, baris, mentah) {
  const d = await panggil('POST', '/values/' + alamat(tab, 'A:Z') + ':append?insertDataOption=INSERT_ROWS&valueInputOption=' +
    (mentah ? 'RAW' : 'USER_ENTERED'), { values: [baris] });
  return Number(/![A-Z]+(\d+)/.exec(d.updates.updatedRange)[1]);
}

// Catatan kecil milik bot (pengganti Script Properties): tab tersembunyi "Bot Data", A kunci · B nilai.
const DATA = 'Bot Data';
async function semuaData() {
  try { return await ambil(DATA, 'A2:B'); } catch (e) {
    if (!/Unable to parse range/.test(e.message)) throw e;
    await panggil('POST', ':batchUpdate', { requests: [{ addSheet: { properties: { title: DATA, hidden: true, gridProperties: { rowCount: 200, columnCount: 2 } } } }] });
    await tulis(DATA, 'A1:B1', [['Kunci', 'Nilai']], true);
    return [];
  }
}
async function data() { return Object.fromEntries((await semuaData()).filter((r) => r[0]).map((r) => [r[0], r[1] || ''])); }
async function simpanData(kunci, nilai) {
  const i = (await semuaData()).findIndex((r) => r[0] === kunci);
  if (i >= 0) await tulis(DATA, 'B' + (i + 2), [[String(nilai)]], true);
  else await tambah(DATA, [kunci, String(nilai)], true);
}

module.exports = { ambil, tulis, tambah, data, simpanData, aturToken };

// Email akses untuk pembeli lama (atau yang masuk lewat import), sekali saja per orang. Tanpa pilihan, hanya menampilkan daftarnya.
//   node alat/kirim-pembeli-lama.js            lihat siapa yang akan dikirimi, tidak mengirim apa pun
//   node alat/kirim-pembeli-lama.js --uji      satu contoh email ke EMAIL_UJI (atau hello@harinesia.id)
//   node alat/kirim-pembeli-lama.js --kirim 10 kirim ke 10 orang pertama (maksimal 50 per hari, batas Resend gratis)
//   node alat/kirim-pembeli-lama.js --ke nama@email.com   kirim ke satu orang saja, harus ada di daftar
//   node alat/kirim-pembeli-lama.js --kirim 47 --jam "2026-12-31 09:00"   dijadwalkan di Resend (WIB), PC boleh mati
//   node alat/kirim-pembeli-lama.js --batal    batalkan semua yang masih terjadwal, supaya bisa dikirim lagi nanti
// Memakai .env. SESI_KUNCI harus sama dengan yang di Vercel, kalau tidak link-nya tidak akan berlaku.
const fs = require('fs'), path = require('path');
if (!process.env.UJI_TIRUAN) for (const b of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(b); if (m) process.env[m[1]] = m[2].trim(); }
for (const k of ['EMAIL_LOKAL', 'SITUS_LOKAL']) delete process.env[k];
const { berhak } = require('../server/pembeli'), order = require('../server/order'), email = require('../server/email');
// Email yang terjadwal: { putaran, daftar: [{ ref, id, teks }] }. putaran naik tiap pembatalan, supaya jadwal ulang di jam yang sama tidak dianggap dobel oleh Resend.
const CATATAN = process.env.UJI_TIRUAN ? path.join(require('os').tmpdir(), 'harinesia-uji-jadwal-' + process.pid + '.json') : path.join(__dirname, '..', 'laporan', 'jadwal-email.json');
const bacaCatatan = () => fs.existsSync(CATATAN) ? JSON.parse(fs.readFileSync(CATATAN, 'utf8')) : { putaran: 0, daftar: [] }, simpan = (c) => fs.writeFileSync(CATATAN, JSON.stringify(c, null, 1));
const jeda = () => new Promise((r) => setTimeout(r, process.env.UJI_TIRUAN ? 0 : 600));
function bacaJam(teks) {   // "2026-12-31 09:00" dalam WIB
  const t = String(teks || '').trim(), jam = new Date(t.replace(' ', 'T') + ':00+07:00');
  if (!/^\d{4}-\d\d-\d\d \d\d:\d\d$/.test(t) || isNaN(jam)) throw new Error('Tulis jamnya seperti ini (WIB): --jam "2026-12-31 09:00"');
  if (jam < Date.now() + 5 * 60000 || jam > Date.now() + 29 * 86400000) throw new Error('Jamnya harus paling cepat 5 menit lagi dan paling lama 29 hari lagi.');
  return { jam, teks: t, putaran: bacaCatatan().putaran };
}
async function batalkan() {
  const c = bacaCatatan(), semua = await order.semuaOrder(), sisa = []; let batal = 0;
  for (const x of c.daftar) {
    try { await email.batal(x.id); } catch (e) { sisa.push(x); console.log('Tidak bisa dibatalkan: ' + x.ref + ' (' + e.message + ')'); continue; }
    const o = semua.find((r) => r.ref === x.ref); if (o && o.welcome === x.teks) await order.tandai(o, '');
    batal++; await jeda();
  }
  if (batal) simpan({ putaran: c.putaran + 1, daftar: sisa });
  console.log(`${batal} email dibatalkan, ${sisa.length} tidak bisa (biasanya karena sudah terkirim).`);
}

async function jalan(arg = process.argv.slice(2)) {
  if (arg.includes('--batal')) return batalkan();
  const semua = await order.semuaOrder(), punya = new Set(semua.filter((o) => o.hash || (o.welcome && o.welcome.toLowerCase() !== 'gagal')).map((o) => o.email)), tutup = new Set(semua.filter((o) => o.blokir).map((o) => o.email)), daftar = new Map();
  for (const o of semua) if (o.sukses && berhak(o.produk) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email) && !punya.has(o.email) && !tutup.has(o.email) && !daftar.has(o.email)) daftar.set(o.email, o);
  const antre = [...daftar.values()], i = arg.indexOf('--kirim'), satu = arg.indexOf('--ke');
  if (arg.includes('--uji')) {
    if (!antre[0]) return console.log('Tidak ada yang perlu dikirimi.');
    process.env.EMAIL_WELCOME = 'uji';
    return console.log('Contoh ke alamat uji: ' + await order.welcome({ ...antre[0], ref: antre[0].ref + '-' + Date.now() }, 'lama'));
  }
  if (satu >= 0) {
    const o = daftar.get(String(arg[satu + 1] || '').trim().toLowerCase());
    if (!o) throw new Error('Tidak ada di daftar: bukan pembeli, sudah pernah dikirimi, atau diblokir. Kalau cuma lupa password, pakai harinesia.id/lupa.');
    process.env.EMAIL_WELCOME = 'nyala';
    return console.log('Hasil: ' + await order.welcome(o));
  }
  if (i < 0) { antre.forEach((o, n) => console.log(String(n + 1).padStart(3) + '. ' + o.nama + ' · ' + o.email)); return console.log(`\n${antre.length} pembeli belum punya akses. Belum ada yang dikirim.`); }
  const n = Number(arg[i + 1]);
  if (!Number.isInteger(n) || n < 1 || n > 50) throw new Error('Tulis jumlahnya, 1 sampai 50. Contoh: --kirim 10');
  const jadwal = arg.includes('--jam') ? bacaJam(arg[arg.indexOf('--jam') + 1]) : undefined;
  process.env.EMAIL_WELCOME = 'nyala'; const hitung = {};
  for (const o of antre.slice(0, n)) { let h = await order.welcome(o, 'lama', jadwal);
    if (jadwal && h === 'terkirim') { h = o.idEmail ? 'terjadwal' : 'cek-resend'; if (o.idEmail) { const c = bacaCatatan(); c.daftar.push({ ref: o.ref, id: o.idEmail, teks: jadwal.teks }); simpan(c); } }
    hitung[h] = (hitung[h] || 0) + 1; console.log(h.padEnd(12) + o.nama); await new Promise((r) => setTimeout(r, process.env.UJI_TIRUAN ? 0 : 1200)); }
  console.log('\nHasil: ' + JSON.stringify(hitung) + `. Sisa ${antre.length - Math.min(n, antre.length)} orang.`);
}
module.exports = { jalan };
if (require.main === module) jalan().catch((e) => { console.error(e.message); process.exit(1); });

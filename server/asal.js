// Asal order: dari iklan mana. Lynk menerima UTM di link checkout tapi tidak mengirimnya balik, jadi dicatat sendiri:
// tombol bayar di Lynk ditekan -> alat/gtm-lynk.html mengirim UTM + kode dari email pembeli -> tab "Asal Bayar".
// Order sukses masuk dengan email yang sama -> UTM-nya ditulis di kolom U tab Order Lynk dan di notif Telegram.
const crypto = require('crypto');
const { waktu, batas, aman } = require('./umum');
const { ambil, tulis, tambah, pastikanTab } = require('./sheets');

const TAB = 'Asal Bayar', ORDER = 'Order Lynk', KEPALA = ['Waktu', 'Asal', 'Kode email'], MENIT = 60000, HARI = 86400000;
const TIDAK = 'Tidak terbaca';
const kodeEmail = (e) => crypto.createHash('sha256').update('harinesia|' + String(e || '').trim().toLowerCase()).digest('hex').slice(0, 32);   // sama dengan alat/gtm-lynk.html
const jam = (s) => Date.parse(String(s || '').trim().replace(' ', 'T') + '+07:00');   // WIB
const bersih = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9._-]/g, '').slice(0, 60);

// ["meta", "paid", "promo-v3", "video-a"] -> "Iklan meta / promo-v3 / video-a"
function label(utm, dari) {
  const [sumber, medium, campaign, content] = utm.map(bersih);
  if (!sumber) return 'Langsung di Lynk' + (bersih(dari) ? ' (dari ' + bersih(dari) + ')' : '');
  if (sumber === 'langsung') return 'Langsung buka harinesia.id';
  return (/^(paid|cpc|ads?)$/.test(medium || '') ? 'Iklan ' : '') + [sumber, campaign, content].filter(Boolean).join(' / ');
}
async function catatBayar(d) {
  const kode = String(d.kode || '');
  if (!/^[a-f0-9]{32}$/.test(kode) || !Array.isArray(d.utm)) return { ok: false, error: 'invalid' };
  if (!batas('bayar', 60)) return { ok: false, error: 'busy' };
  const baris = [waktu(true), aman(label(d.utm.slice(0, 4), d.dari), 250), kode];
  try { await tambah(TAB, baris, true); }
  catch (e) { if (!/Unable to parse range/.test(e.message)) throw e; await pastikanTab(TAB, KEPALA); await tambah(TAB, baris, true); }
  return { ok: true };
}
async function semuaBayar() {
  try { return (await ambil(TAB, 'A2:C')).map((r) => ({ kapan: jam(r[0]), asal: r[1] || '', kode: r[2] || '' })); }
  catch (e) { if (/Unable to parse range/.test(e.message)) return []; throw e; }
}

// Mengisi kolom U. Hasil: teks asalnya, atau '' kalau order ini dari sebelum pencatatan dimulai. Yang sudah terisi tidak ditimpa.
async function tandaiOrder(no, ref, bayar) {
  const r = (await ambil(ORDER, `A${no}:U${no}`))[0] || [], akhir = jam(r[1]) + 5 * MENIT;   // jam order dari Lynk hanya sampai menit
  if (r[0] !== ref || !akhir) return '';
  if (r[20]) return r[20];
  const semua = bayar || await semuaBayar(), kode = kodeEmail(r[3]);
  if (!semua.some((b) => b.kapan < akhir)) return '';
  const cocok = semua.filter((b) => b.kode === kode && b.kapan < akhir && b.kapan > akhir - 7 * HARI).pop(), asal = cocok ? cocok.asal : TIDAK;
  if (!((await ambil(ORDER, 'U1:U1'))[0] || [])[0]) await tulis(ORDER, 'U1', [['Asal order']], true);
  await tulis(ORDER, 'U' + no, [[aman(asal, 250)]], true);
  return asal;
}
// Tiap malam: order sukses 7 hari terakhir yang asalnya masih kosong, mis. karena sheet sempat gangguan
async function lengkapi() {
  const isi = await ambil(ORDER, 'A1:U'), bayar = await semuaBayar();
  for (let i = 1; i < isi.length; i++) {
    const r = isi[i];
    if (r[0] && !r[20] && String(r[9] || '').trim().toLowerCase() === 'success' && Date.now() - jam(r[1]) < 7 * HARI) await tandaiOrder(i + 1, r[0], bayar);
  }
}
// Cookie UTM di situs dipasang ulang dari server, karena Safari menghapus cookie buatan JavaScript paling lama 7 hari
function cookieUlang(req) {
  const m = /(?:^|;\s*)harinesia-asal=([a-z0-9._|%-]{1,300})(?:;|$)/i.exec(String((req.headers || {}).cookie || ''));
  return m ? `harinesia-asal=${m[1]}; Max-Age=${90 * 86400}; Path=/; SameSite=Lax; Secure` : '';
}
module.exports = { kodeEmail, label, catatBayar, tandaiOrder, lengkapi, cookieUlang };

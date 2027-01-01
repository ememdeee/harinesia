// Order Lynk -> tab Order Lynk (kolom A-K), email welcome (kolom T), dan cek harian.
// Kolom L-M berisi rumus dan N-O milik pemilik, jadi tidak pernah ditulis dari sini.
const { ambil, tulis, data, salinPilihan } = require('./sheets');
const { waktu, aman } = require('./umum');
const { berhak } = require('./pembeli');
const asal = require('./asal');
const sandi = require('./sandi'), email = require('./email'), berkas = require('./berkas');

const TAB = 'Order Lynk', SUKSES = '🆕 Perlu minta review', TINDAK = '🆕 Perlu follow-up', JADI = '✅ Jadi beli', REF_CONTOH = '13f8d23beeb2aacbbc01c94060cc88d7';
const atur = { tunggu: 700 };   // dipendekkan di tes
const jeda = (ms) => new Promise((r) => setTimeout(r, ms)), rapi = (v) => String(v || '').trim().toLowerCase();
const angka = (v) => { const n = Number(String(v == null ? '' : v).replace(/,/g, '')); return Number.isFinite(n) ? n : 0; };   // "50,000" -> 50000

// Tombol tes di Lynk mengirim data contoh dari dokumentasinya. Bukan pembeli, jadi tidak boleh masuk sheet.
const contoh = (m) => m.refId === REF_CONTOH || rapi((m.customer || {}).email) === 'user@lynk.id';

function tanggal(s) {   // createdAt Lynk sudah WIB tanpa keterangan zona. Kalau suatu saat ada zonanya, diubah dulu ke WIB.
  const t = String(s || '');
  if (/(Z|[+-]\d\d:?\d\d)$/.test(t) && Date.parse(t)) return new Date(t).toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' }).slice(0, 16);
  return /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(t) ? t.slice(0, 16).replace('T', ' ') : waktu();
}
function baris(m, nomor) {
  const c = m.customer || {}, t = m.totals || {}, item = m.items || [];
  const harga = item.reduce((n, i) => n + angka(i.price) * (Number(i.qty) || 1), 0) || angka(t.totalPrice);
  // grandTotal sudah dipotong biaya Lynk, sedangkan export menulis yang dibayar pembeli
  const total = angka(t.totalPrice) + angka(t.totalAddon) + angka(t.totalShipping) - Math.abs(angka(t.discount));
  return [String(m.refId), tanggal(m.createdAt), aman(c.name, 100), rapi(c.email).slice(0, 254), nomor(c.phone) || aman(c.phone, 30), item.map((i) => aman(i.title, 200)).join(' + '), harga, total, '', 'SUCCESS', SUKSES];
}
// { no, hasil: 'baru' | 'naik' | 'sudah', welcome, hash, blokir }. Ditulis, ditunggu sebentar, lalu dibaca ulang; kalau tertimpa order lain, diulang.
async function catat(m, nomor) {
  let hasil = 'sudah', galat;
  for (let coba = 0; coba < 4; coba++) {
    try {
      if (coba) await jeda(atur.tunggu * coba);
      const isi = await ambil(TAB, 'A1:T'), i = isi.findIndex((r, n) => n && r[0] === m.refId), r = isi[i];
      if (i > 0 && rapi(r[9]) === 'success') {
        const acuan = isi.findIndex((x, n) => n && n !== i && rapi(x[9]) === 'success');   // pilihan kolom K ikut baris SUCCESS lain
        if (hasil !== 'sudah' && acuan > 0) await salinPilihan(TAB, 10, acuan + 1, i + 1).catch((e) => console.warn('Pilihan kolom K: ' + e.message));
        return { no: i + 1, hasil, welcome: String(r[19] || ''), hash: String(r[15] || ''), blokir: rapi(r[18]) === 'blokir' };
      }
      if (coba === 3) break;
      if (i > 0) {   // dulu EXPIRED, sekarang dibayar
        if ((await ambil(TAB, 'A' + (i + 1)))[0]?.[0] !== m.refId) continue;
        await tulis(TAB, `J${i + 1}:K${i + 1}`, [['SUCCESS', SUKSES]], true); hasil = 'naik';
      } else {
        let no = isi.length; while (no > 1 && !isi[no - 1][0]) no--;   // baris terisi terakhir (rumus L-M bisa sampai bawah)
        no++;
        if ((await ambil(TAB, 'A' + no))[0]?.[0]) continue;   // baru saja diisi order lain
        await tulis(TAB, `A${no}:K${no}`, [baris(m, nomor)], true); hasil = 'baru';
      }
      await jeda(atur.tunggu);
    } catch (e) { galat = e; }
  }
  throw galat || new Error('Order belum tersimpan sesudah 3 kali coba');
}

// ---------- email welcome ----------
// EMAIL_WELCOME: mati (bawaan), uji (semua dikirim ke EMAIL_UJI, kolom T tidak diisi), atau nyala
const mode = () => { const m = rapi(process.env.EMAIL_WELCOME); return m === 'uji' || m === 'nyala' ? m : 'mati'; };
const tujuanUji = () => rapi(process.env.EMAIL_UJI) || 'hello@harinesia.id';
// o = { ref, no, nama, email, produk, hash, blokir, welcome }. Hasil: 'mati' | 'tidak-perlu' | 'terkirim' | 'uji' | 'gagal'
// jadwal = { jam: Date, teks: isi kolom T, putaran }: dikirim Resend di jam itu. o.idEmail diisi, dan yang gagal tidak ditandai supaya cek harian tidak mengirimnya duluan.
async function welcome(o, jenis, jadwal) {
  const m = mode();
  if (m === 'mati') return 'mati';
  if (!berhak(o.produk) || o.blokir || !o.email || (o.welcome && rapi(o.welcome) !== 'gagal')) return 'tidak-perlu';
  const e = rapi(o.email);
  try {
    const skill = jenis === 'lama' && !o.hash ? await berkas.bacaIsi() : {};   // nomor dan isi versi terbaru untuk email pembeli lama
    o.idEmail = await email.kirim(o.hash ? 'punyaAkun' : jenis || 'welcome', { versi: skill.versi, baru: skill.baru, nama: o.nama, email: e, link: o.hash ? '' : sandi.buatLink('welcome', e, '', jadwal && jadwal.jam.getTime()), jadwal: jadwal && jadwal.jam, ke: m === 'uji' ? tujuanUji() : e }, 'welcome-' + m + '-' + o.ref + (jadwal ? '-' + jadwal.jam.toISOString() + '-' + jadwal.putaran : ''));
  } catch (x) {
    console.error('Email welcome: ' + x.message);
    if (m === 'nyala' && !jadwal) await tandai(o, 'Gagal');
    return 'gagal';
  }
  if (m === 'nyala') await tandai(o, jadwal ? jadwal.teks : waktu());
  return m === 'uji' ? 'uji' : 'terkirim';
}
async function tandai(o, isi) {   // kolom T, hanya kalau barisnya masih milik order ini
  try { if ((await ambil(TAB, 'A' + o.no))[0]?.[0] === o.ref) await tulis(TAB, 'T' + o.no, [[isi]], true); }
  catch (e) { console.warn('Kolom T belum terisi: ' + e.message); }
}
async function semuaOrder() {
  return (await ambil(TAB, 'A1:V')).slice(1).map((r, i) => ({ no: i + 2, ref: String(r[0] || ''), nama: String(r[2] || ''), email: rapi(r[3]), produk: String(r[5] || ''), sukses: rapi(r[9]) === 'success', hash: String(r[15] || ''), blokir: rapi(r[18]) === 'blokir', welcome: String(r[19] || ''), berhenti: !!r[21] })).filter((o) => o.ref);
}

// Order yang tidak jadi dibayar -> baris EXPIRED, tanpa akses. Belum ada di dokumentasi Lynk, jadi hanya dipakai kalau notifnya memang datang.
// Order yang sudah SUCCESS tidak pernah diturunkan. Hasil: 'baru' | 'sudah'
async function catatGagal(m, nomor) {
  const isi = await ambil(TAB, 'A1:J'), b = baris(m, nomor);
  if (isi.some((r, n) => n && r[0] === b[0])) return 'sudah';
  const beli = isi.some((r) => rapi(r[9]) === 'success' && ((b[3] && rapi(r[3]) === b[3]) || (b[4] && r[4] === b[4])));
  b[9] = 'EXPIRED'; b[10] = beli ? JADI : TINDAK;
  for (let coba = 0; coba < 3; coba++) {
    const kini = await ambil(TAB, 'A1:A'); if (kini.some((r, n) => n && r[0] === b[0])) return 'baru';
    let no = kini.length; while (no > 1 && !(kini[no - 1] || [])[0]) no--;
    await tulis(TAB, `A${no + 1}:K${no + 1}`, [b], true); await jeda(atur.tunggu);
  }
  if ((await ambil(TAB, 'A1:A')).some((r) => r[0] === b[0])) return 'baru';
  throw new Error('Order gagal bayar belum tersimpan');
}

// Tiap malam: order yang pernah dinotif tapi tidak ada di sheet, dan email welcome yang gagal
async function cekHarian() {
  const [d, semua] = [await data(), await semuaOrder()], ref = new Set(semua.map((o) => o.ref)), laporan = [];
  const hilang = Object.keys(d).filter((k) => k.startsWith('lynk:')).map((k) => k.slice(5)).filter((r) => r !== REF_CONTOH && !ref.has(r));
  if (hilang.length) laporan.push('⚠️ <b>' + hilang.length + ' order belum ada di sheet.</b> Import export Lynk terbaru, ya.\nRef: ' + hilang.slice(0, 5).map((r) => r.replace(/[^\w-]/g, '').slice(0, 40)).join(', '));
  await asal.lengkapi().catch((e) => { console.error('Asal order: ' + e.message); laporan.push('⚠️ Asal order belum bisa dilengkapi malam ini.'); });
  if (mode() === 'nyala') {
    let gagal = 0;
    for (const o of semua.filter((x) => x.sukses && rapi(x.welcome) === 'gagal').slice(0, 10)) if ((await welcome(o)) === 'gagal') gagal++;
    if (gagal) laporan.push('⚠️ ' + gagal + ' email welcome masih gagal dikirim. Cek Resend.');
    const belum = new Set(semua.filter((o) => o.sukses && berhak(o.produk) && !o.blokir && !o.welcome && !o.hash).map((o) => o.email)).size;
    if (belum) laporan.push('✉️ ' + belum + ' pembeli belum menerima email akses.');
  }
  return laporan;
}
module.exports = { catat, catatGagal, welcome, tandai, cekHarian, semuaOrder, contoh, mode, atur, TAB };

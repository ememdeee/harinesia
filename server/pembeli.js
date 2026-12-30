// Pembeli = email yang punya order SUCCESS untuk produk yang berhak di tab Order Lynk.
// Kolom P password (hash) · Q password dibuat · R login terakhir · S akses · T email welcome.
const { ambil, tulis } = require('./sheets');
const { waktu } = require('./umum');

const TAB = 'Order Lynk', UMUR = 60000;
const [REF, TANGGAL, NAMA, EMAIL, PRODUK, STATUS, HASH, AKSES] = [0, 1, 2, 3, 5, 9, 15, 18];
// Role admin: boleh membuka /daftar-link/. Ditulis di kode, bukan di sheet, supaya mengubah sheet tidak bisa menambah admin.
const ADMIN = new Set(['hello@harinesia.id']);
const rapi = (v) => String(v || '').trim().toLowerCase();
const berhak = (produk) => String(produk || '').split(' + ').some((p) => rapi(p) === 'beli panduan harinesia' || /^panduan harinesia motion\b/.test(rapi(p)));

let simpanan = null;
async function semua(segar) {
  if (!segar && simpanan && Date.now() - simpanan.kapan < UMUR) return simpanan.baris;
  const [kepala = [], ...baris] = await ambil(TAB, 'A1:T');
  // Sebelum kolomnya disiapkan, jangan sampai ada yang ditulis ke kolom yang salah
  if (!/^password/i.test(String(kepala[HASH] || ''))) throw new Error('Kolom P di tab ' + TAB + ' belum berjudul Password');
  simpanan = { kapan: Date.now(), baris };
  return baris;
}
// null kalau bukan pembeli. Beli dua kali: yang dipakai baris SUCCESS paling atas.
async function cari(email, segar) {
  const e = rapi(email);
  if (!e) return null;
  const milik = (await semua(segar)).map((r, i) => ({ r, no: i + 2 })).filter((x) => rapi(x.r[EMAIL]) === e);
  const x = milik.find((y) => rapi(y.r[STATUS]) === 'success' && berhak(y.r[PRODUK]));
  if (!x) return null;
  return { no: x.no, ref: String(x.r[REF] || ''), email: e, nama: String(x.r[NAMA] || '').trim(), produk: 'Harinesia Motion', tanggal: String(x.r[TANGGAL] || ''),
    role: ADMIN.has(e) ? 'admin' : 'pembeli', hash: String(x.r[HASH] || ''), blokir: milik.some((y) => rapi(y.r[AKSES]) === 'blokir') };
}
// Menulis hanya kalau barisnya masih milik orang yang sama dan password-nya belum berubah sejak dibaca, lalu dibaca ulang.
async function simpanHash(p, hash) {
  const kini = await cari(p.email, true);
  if (!kini || kini.no !== p.no || kini.ref !== p.ref || kini.hash !== p.hash) return false;
  await tulis(TAB, `P${p.no}:Q${p.no}`, [[hash, waktu()]], true);
  const sesudah = await cari(p.email, true);
  if (!sesudah || sesudah.no !== p.no || sesudah.hash !== hash) throw new Error('Password belum tersimpan di sheet');
  return true;
}
const catatLogin = (p) => tulis(TAB, 'R' + p.no, [[waktu()]], true);
const lupakan = () => { simpanan = null; };   // untuk tes

module.exports = { cari, simpanHash, catatLogin, berhak, lupakan };

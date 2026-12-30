// Link pendek harinesia.id/<kode>. Daftarnya di data/link.json; dipakai api/link.js (redirect) dan build.js (pemeriksaan, halaman daftar).
const UTM = ['source', 'medium', 'campaign', 'content', 'term'];
const satu = (v) => String(Array.isArray(v) ? v[0] : v ?? '');

const cari = (daftar, kode) => daftar.find((l) => l.kode === satu(kode).toLowerCase()) || null;

// Alamat tujuan lengkap. `masuk` = parameter yang dibawa pengunjung (fbclid, uid afiliasi, dst.), ikut diteruskan.
// UTM dari daftar selalu menang: Instagram menempelkan utm_source=ig sendiri, dan itu yang dulu bikin nama sumbernya terpecah.
// utm_content dan utm_term dari luar cuma dipakai kalau di daftar kosong, buat membedakan iklan.
function alamat(l, masuk = {}) {
  const u = new URL(l.tujuan, 'http://situs');
  for (const [k, v] of Object.entries(masuk)) {
    if (k === 'kode' || /^utm_(?!content$|term$)/.test(k) || !satu(v)) continue;
    if (k === 'utm_content' && satu(v) === 'link_in_bio') continue;   // tempelan Instagram juga
    u.searchParams.set(k, satu(v));
  }
  for (const n of UTM) if (l[n]) u.searchParams.set('utm_' + n, l[n]);
  return u.origin === 'http://situs' ? u.pathname + u.search + u.hash : u.toString();
}

// Daftar kesalahan di data/link.json (kosong = beres). adaDiSitus(jalur) = jalur itu sudah jadi halaman atau folder.
function periksa(daftar, adaDiSitus) {
  const salah = [], kode = new Set(), jejak = new Map();
  for (const l of daftar) {
    const s = (t) => salah.push(`/${l.kode}: ${t}`);
    if (!/^[a-z0-9-]{1,30}$/.test(l.kode || '')) s('kode cuma boleh huruf kecil, angka, dan tanda hubung (maks. 30)');
    else if (adaDiSitus(l.kode)) s('bentrok dengan halaman atau folder yang sudah ada');
    if (kode.has(l.kode)) s('kode dipakai dua kali');
    kode.add(l.kode);
    for (const n of ['kelompok', 'nama', 'pasang', 'dibuat']) if (!l[n]) s(`"${n}" belum diisi`);
    if (!/^\/(?!\/)|^https:\/\//.test(l.tujuan || '')) s('"tujuan" harus diawali / atau https://');
    else if (l.tujuan[0] === '/' && !adaDiSitus(l.tujuan.replace(/[?#].*/, '').slice(1))) s(`halaman tujuan ${l.tujuan} nggak ada`);
    for (const n of UTM) if (l[n] ? !/^[a-z0-9-]{1,60}$/.test(l[n]) : n === 'source' || n === 'medium') s(`"${n}" wajib huruf kecil, angka, dan tanda hubung`);
    const j = UTM.map((n) => l[n] || '').join('|');
    if (jejak.has(j)) s(`UTM-nya sama persis dengan /${jejak.get(j)}, jadi nggak bisa dibedakan di statistik`);
    jejak.set(j, l.kode);
  }
  return salah;
}
// Isi halaman /daftar-link/. Link panjang langsung ke www, jadi tanpa redirect sama sekali.
const untukAdmin = (daftar) => daftar.map((l) => ({ ...l, pendek: 'https://harinesia.id/' + l.kode, panjang: new URL(alamat(l), 'https://www.harinesia.id').toString() }));
module.exports = { UTM, cari, alamat, periksa, untukAdmin };

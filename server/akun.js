// Login pembeli: masuk, keluar, minta link, buat dan ganti password, isi dashboard. Dipanggil api/akun.js dan api/unduh.js.
const crypto = require('crypto');
const { batas, situs } = require('./umum');
const { data, simpanData, bersihkanData } = require('./sheets');
const sandi = require('./sandi'), pembeli = require('./pembeli'), email = require('./email'), berkas = require('./berkas');
const { kirim: telegram } = require('./telegram-api');
const { untukAdmin } = require('./link'), { link: daftarLink } = require('../data/link.json');

const MENIT = 60000, MAKS_SALAH = 10, JEDA = 15 * MENIT, MAKS_LINK = 3, MAKS_LINK_HARI = 50;
const atur = { jedaLupa: 2000 };   // /lupa/ selalu menjawab selama ini, supaya lamanya tidak membocorkan siapa yang pembeli
const LOGIN = 'akun-masuk:', LUPA = 'akun-lupa:', LUPA_HARI = 'akun-lupa-hari';
const sidik = (e) => crypto.createHash('sha256').update(e).digest('hex').slice(0, 24);
const rapi = (e) => (typeof e === 'string' ? e.trim().toLowerCase().slice(0, 254) : '');
const gagal = (error, lain) => ({ isi: { ok: false, error, ...lain } });
const beres = (lain, cookie) => ({ isi: { ok: true, ...lain }, cookie });

// ---------- hitungan percobaan, disimpan di tab Bot Data sebagai "jumlah|waktu" ----------
function hitungan(d, kunci, umur) {
  const [n, t] = String(d[kunci] || '').split('|').map(Number);
  return n && Date.now() - t < umur ? { n, t } : { n: 0, t: 0 };
}
async function catatSalah(e, kini) {
  await simpanData(LOGIN + sidik(e), kini.n + 1 + '|' + Date.now());
  return kini.n + 1 >= MAKS_SALAH ? gagal('kunci', { menit: 15 }) : gagal('salah');
}
const bukaKunci = (e) => simpanData(LOGIN + sidik(e), '0|0');
const terkunci = (h) => h.n >= MAKS_SALAH && gagal('kunci', { menit: Math.max(1, Math.ceil((h.t + JEDA - Date.now()) / MENIT)) });

// ---------- sesi ----------
// Pembeli yang sedang login, { blokir: true }, atau null
async function siapa(req, tanda) {
  const t = tanda || sandi.bacaSesi(req);
  if (!t) return null;
  let p = await pembeli.cari(t.email);
  // Ingatan 60 detik bisa ketinggalan kalau password baru saja dibuat di server lain, jadi dipastikan dulu
  if (!p || !sandi.masihBerlaku(t, p.hash)) p = await pembeli.cari(t.email, true);
  return p && sandi.masihBerlaku(t, p.hash) ? p : null;
}

const AKSI = {
  async masuk(b, req, ip) {
    const e = rapi(b.email);
    if (!e || typeof b.sandi !== 'string' || !b.sandi) return gagal('salah');
    if (!batas('akun-ip:' + ip, 20) || !batas('akun-email:' + sidik(e), MAKS_SALAH)) return gagal('sibuk');
    const h = hitungan(await data(), LOGIN + sidik(e), JEDA), tahan = terkunci(h);
    if (tahan) return tahan;
    const p = await pembeli.cari(e, true);
    if (!(await sandi.cocok(b.sandi, e, p ? p.hash : ''))) return catatSalah(e, h);   // bukan pembeli dan password salah: jawabannya sama
    if (p.blokir) return gagal('blokir');
    if (h.n) await bukaKunci(e);
    await pembeli.catatLogin(p).catch((x) => console.warn('Login terakhir tidak tercatat: ' + x.message));
    return beres({}, sandi.cookieMasuk(e, p.hash));
  },
  async keluar() { return beres({}, sandi.cookieKeluar()); },
  async cek(b, req) { const p = await siapa(req); return p && !p.blokir ? beres() : gagal('masuk-lagi'); },

  // Daftar link pendek (/daftar-link/), khusus admin
  async link(b, req) {
    const p = await siapa(req);
    if (!p || p.blokir) return gagal(p ? 'blokir' : 'masuk-lagi');
    return p.role === 'admin' ? beres({ link: untukAdmin(daftarLink) }) : gagal('bukan-admin');
  },

  async lupa(b, req, ip) {
    const e = rapi(b.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) return gagal('email');
    if (!batas('akun-lupa-ip:' + ip, 6)) return gagal('sibuk');
    const kerja = kirimLink(e).catch((x) => console.error('Link password gagal: ' + x.message));
    await Promise.all([kerja, new Promise((r) => setTimeout(r, atur.jedaLupa))]);
    return beres();
  },
  // Halaman buat-password: menampilkan email dan memastikan link-nya masih bisa dipakai. Tidak menghabiskan link.
  async 'cek-link'(b, req, ip) {
    if (!batas('akun-ip:' + ip, 20)) return gagal('sibuk');
    const t = sandi.bacaTanda(b.tanda, ['welcome', 'reset']), p = t && await pembeli.cari(t.email, true);
    if (!p || !sandi.masihBerlaku(t, p.hash)) return gagal('link');
    return p.blokir ? gagal('blokir') : beres({ email: p.email });
  },
  async buat(b, req, ip) {
    if (!batas('akun-ip:' + ip, 20)) return gagal('sibuk');
    const t = sandi.bacaTanda(b.tanda, ['welcome', 'reset']), p = t && await pembeli.cari(t.email, true);
    if (!p || !sandi.masihBerlaku(t, p.hash)) return gagal('link');
    if (p.blokir) return gagal('blokir');
    const pesan = sandi.periksaBaru(b.sandi, p.email);
    if (pesan) return gagal('sandi', { pesan });
    return pasang(p, b.sandi);
  },
  // Link kecil di bawah email pengumuman. Dicatat baru sesudah tombolnya diklik, karena sebagian aplikasi email membuka link sendiri.
  async berhenti(b, req, ip) {
    if (!batas('akun-ip:' + ip, 20)) return gagal('sibuk');
    const t = sandi.bacaTanda(b.tanda, ['berhenti']);
    return t && await pembeli.berhentiEmail(t.email) ? beres({ email: t.email }) : gagal('link');
  },
  async ganti(b, req, ip) {
    const p = await siapa(req);
    if (!p || p.blokir) return gagal(p ? 'blokir' : 'masuk-lagi');
    if (!batas('akun-ip:' + ip, 20) || !batas('akun-email:' + sidik(p.email), MAKS_SALAH)) return gagal('sibuk');
    const h = hitungan(await data(), LOGIN + sidik(p.email), JEDA), tahan = terkunci(h);
    if (tahan) return tahan;
    if (!(await sandi.cocok(b.lama, p.email, p.hash))) return catatSalah(p.email, h);
    const pesan = sandi.periksaBaru(b.sandi, p.email);
    if (pesan) return gagal('sandi', { pesan });
    return pasang(p, b.sandi);
  },
  async data(b, req) {
    const p = await siapa(req);
    if (!p || p.blokir) return gagal(p ? 'blokir' : 'masuk-lagi');
    const { berkas: daftar, ...isi } = await berkas.bacaIsi();
    const link = (jenis) => situs() + '/api/unduh?t=' + sandi.buatTanda(jenis, p.email, p.hash);
    isi.promptUpdate = String(isi.promptUpdate || '').replace('{link}', link('unduh'));
    if (isi.beta) isi.beta = { ...isi.beta, prompt: String(isi.beta.prompt || '').replace('{link}', link('unduh-beta')) };
    return beres({ akun: { nama: p.nama, email: p.email, produk: p.produk, tanggal: p.tanggal }, isi });
  },
};
async function pasang(p, baru) {
  const hash = await sandi.buatHash(baru, p.email);
  if (!(await pembeli.simpanHash(p, hash))) return gagal('link');   // link dipakai dua kali bersamaan, atau barisnya berubah
  await bukaKunci(p.email).catch((x) => console.warn('Jeda login belum terbuka: ' + x.message));
  if (p.hash) await email.kirim('diganti', { nama: p.nama, email: p.email }).catch((x) => console.warn(x.message));
  return beres({}, sandi.cookieMasuk(p.email, hash));
}
async function kirimLink(e) {
  const p = await pembeli.cari(e, true);
  if (!p || p.blokir) return;
  const d = await data(), kunci = LUPA + sidik(e), h = hitungan(d, kunci, 60 * MENIT), hari = hitungan(d, LUPA_HARI, 24 * 60 * MENIT);
  if (h.n >= MAKS_LINK) return;
  if (hari.n >= MAKS_LINK_HARI) {
    if (batas('akun-lupa-penuh', 1)) await telegram('⚠️ Batas 50 link password hari ini sudah habis. Pembeli yang minta link sekarang belum menerima email.');
    return;
  }
  // Dicatat sebelum dikirim, supaya batasnya tetap berlaku walau pengirimannya bermasalah
  await simpanData(kunci, h.n + 1 + '|' + (h.t || Date.now()));
  await simpanData(LUPA_HARI, hari.n + 1 + '|' + (hari.t || Date.now()));
  await email.kirim('lupa', { nama: p.nama, email: p.email, link: sandi.buatLink('reset', p.email, p.hash) });
}
async function jalankan(req, b, ip) {
  return Object.hasOwn(AKSI, b.aksi) ? AKSI[b.aksi](b, req, ip) : gagal('aksi');
}

// ---------- file paket ----------
// f = nama di isi.json, dibuka dengan sesi login. t = link pribadi 24 jam dari prompt, hanya untuk zip di daftar ini.
const ZIP_PROMPT = { unduh: 'zip', 'unduh-beta': 'beta' };
async function unduh(req, { f, t }) {
  const tanda = t ? sandi.bacaTanda(t, Object.keys(ZIP_PROMPT)) : null;
  if (t && !tanda) return { error: 'link' };
  const p = await siapa(req, tanda);
  if (!p || p.blokir) return { error: t ? 'link' : p ? 'blokir' : 'masuk-lagi' };
  const daftar = (await berkas.bacaIsi()).berkas || {}, id = t ? ZIP_PROMPT[tanda.jenis] : String(f || '');
  if (!Object.hasOwn(daftar, id)) return { error: 'tidak-ada' };
  return { url: berkas.link(daftar[id], /^video-/.test(id) ? 3 * 3600 : 600) };
}
// Tiap malam: hitungan yang sudah lewat dikosongkan
const bersihkan = () => bersihkanData((k, v) => k.startsWith('akun-') && Date.now() - Number(String(v).split('|')[1] || 0) > 24 * 60 * MENIT);

module.exports = { jalankan, unduh, bersihkan, atur };

// Bikin semua halaman (index.html, panduan/, masuk/, dashboard/, dst.) dari data/*.json.
//   node build.js           build sekali
//   node build.js --watch   build ulang otomatis tiap file di data/ atau src/ disimpan
// Nggak butuh npm install; cukup Node.js 18 ke atas.
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const HALAMAN = [
  { nama: 'beranda', data: 'beranda.json', keluar: 'index.html', base: '', beranda: './', jalur: '' },
  // testi: versi section testimoni yang dipakai di halaman asli (1/2/3, atau hapus buat tanpa testimoni)
  { nama: 'panduan', data: 'panduan.json', keluar: 'panduan/index.html', base: '../', beranda: '../', jalur: 'panduan/', testi: 2 },
  // halaman uji testimoni (A/B): panduan + section testimoni di posisi berbeda. Nggak diindex Google.
  { nama: 'panduan', data: 'panduan.json', keluar: 'panduan-testi-v1/index.html', base: '../', beranda: '../', jalur: 'panduan-testi-v1/', noindex: true, testi: 1 },
  { nama: 'panduan', data: 'panduan.json', keluar: 'panduan-testi-v2/index.html', base: '../', beranda: '../', jalur: 'panduan-testi-v2/', noindex: true, testi: 2 },
  { nama: 'panduan', data: 'panduan.json', keluar: 'panduan-testi-v3/index.html', base: '../', beranda: '../', jalur: 'panduan-testi-v3/', noindex: true, testi: 3 },
  { nama: 'privasi', template: 'legal', data: 'privasi.json', keluar: 'privasi/index.html', base: '../', beranda: '../', jalur: 'privasi/' },
  { nama: 'syarat', template: 'legal', data: 'syarat.json', keluar: 'syarat/index.html', base: '../', beranda: '../', jalur: 'syarat/' },
  { nama: '404', data: null, keluar: '404.html', base: '/', beranda: '/', jalur: '404.html' },
  // program afiliasi: daftar / ambil link (boleh diindex Google, ditautkan dari footer)
  { nama: 'afiliasi', data: 'afiliasi.json', keluar: 'afiliasi/index.html', base: '../', beranda: '../', jalur: 'afiliasi/' },
  // rate card buat brand: harga, angka akun, garansi
  { nama: 'rate-card', data: 'rate-card.json', keluar: 'rate-card/index.html', base: '../', beranda: '../', jalur: 'rate-card/' },
  // alat internal buat bikin kode kupon (nggak ditautkan & nggak diindex Google)
  { nama: 'buat-kupon', data: 'buat-kupon.json', keluar: 'buat-kupon/index.html', base: '../', beranda: '../', jalur: 'buat-kupon/', noindex: true },
  // daftar link pendek, khusus admin. HTML-nya cuma kerangka; daftarnya diambil dari /api/akun sesudah login
  { nama: 'daftar-link', data: null, keluar: 'daftar-link/index.html', base: '../', beranda: '../', jalur: 'daftar-link/', noindex: true },
  // halaman pembeli (login). HTML-nya cuma kerangka; isi paket diambil dari /api/akun sesudah login
  { nama: 'masuk', template: 'akun', data: 'akun.json', keluar: 'masuk/index.html', base: '/', beranda: '/', jalur: 'masuk/', noindex: true },
  { nama: 'lupa', template: 'akun', data: 'akun.json', keluar: 'lupa/index.html', base: '/', beranda: '/', jalur: 'lupa/', noindex: true },
  { nama: 'buat-password', template: 'akun', data: 'akun.json', keluar: 'buat-password/index.html', base: '/', beranda: '/', jalur: 'buat-password/', noindex: true },
  // berhenti dapat email pengumuman, dibuka dari link di bawah emailnya
  { nama: 'berhenti-email', template: 'akun', data: 'akun.json', keluar: 'berhenti-email/index.html', base: '/', beranda: '/', jalur: 'berhenti-email/', noindex: true },
  { nama: 'dashboard', template: 'akun', data: 'akun.json', keluar: 'dashboard/index.html', base: '/', beranda: '/', jalur: 'dashboard/', noindex: true },
  { nama: 'panduan', template: 'akun', data: 'akun.json', keluar: 'dashboard/panduan/index.html', base: '/', beranda: '/', jalur: 'dashboard/panduan/', noindex: true },
  { nama: 'baca', template: 'akun', data: 'akun.json', keluar: 'dashboard/baca/index.html', base: '/', beranda: '/', jalur: 'dashboard/baca/', noindex: true },
  { nama: 'video', template: 'akun', data: 'akun.json', keluar: 'dashboard/video/index.html', base: '/', beranda: '/', jalur: 'dashboard/video/', noindex: true },
  { nama: 'beres', template: 'akun', data: 'akun.json', keluar: 'dashboard/beres/index.html', base: '/', beranda: '/', jalur: 'dashboard/beres/', noindex: true },
  { nama: 'unduhan', template: 'akun', data: 'akun.json', keluar: 'dashboard/unduhan/index.html', base: '/', beranda: '/', jalur: 'dashboard/unduhan/', noindex: true },
  { nama: 'bantuan', template: 'akun', data: 'akun.json', keluar: 'dashboard/bantuan/index.html', base: '/', beranda: '/', jalur: 'dashboard/bantuan/', noindex: true },
  { nama: 'profil', template: 'akun', data: 'akun.json', keluar: 'profil/index.html', base: '/', beranda: '/', jalur: 'profil/', noindex: true },
];

function bacaJson(file) {
  const teks = fs.readFileSync(path.join(ROOT, 'data', file), 'utf8').replace(/^﻿/, '');
  try {
    return JSON.parse(teks);
  } catch (e) {
    const pos = /position (\d+)/.exec(e.message);
    const baris = pos ? ` (sekitar baris ${teks.slice(0, +pos[1]).split('\n').length})` : '';
    throw new Error(`data/${file} bukan JSON yang valid${baris}.\n  ${e.message}\n  Biasanya karena koma kurang/kelebihan atau tanda kutip belum ditutup.`);
  }
}

// Harga perkenalan: selama promo jalan, dua versi harga ditulis di HTML dan browser yang milih sesuai jamnya
// (lihat promoAktif di src/bagian.js). Kalau promonya sudah lewat atau dimatikan, yang ditulis cuma harga normal.
function aturPromo(produk) {
  const pr = produk.promo;
  if (!pr) return produk;
  const akhir = Date.parse(pr.berakhir);
  if (pr.aktif && !Number.isFinite(akhir)) throw new Error('data/produk.json: promo.berakhir harus kayak "2027-01-01T00:00:00+07:00".');
  if (pr.aktif && Date.now() < akhir) return { ...produk, promo: { ...pr, akhir } };
  return {
    ...produk, promo: null,
    harga: produk.hargaNormal || produk.harga, hargaNormal: '', hemat: '',
    catatanPromo: '', catatanUrgensi: '', catatanBar: '', terjual: '',
  };
}

function build() {
  // template dimuat ulang tiap build, biar mode --watch ikut kalau src/ diedit
  for (const k of Object.keys(require.cache)) if (k.startsWith(SRC)) delete require.cache[k];
  const { peringatan } = require('./src/teks');
  peringatan.length = 0;

  const situs = bacaJson('situs.json');
  const produk = aturPromo(bacaJson('produk.json'));
  const salahLink = require('./server/link').periksa(bacaJson('link.json').link, (j) => fs.existsSync(path.join(ROOT, j)));
  if (salahLink.length) throw new Error(`data/link.json perlu dibetulkan:\n${salahLink.map((s) => `  - ${s}`).join('\n')}`);
  const laporan = [];
  for (const h of HALAMAN) {
    const ctx = {
      situs, produk, statistik: situs.statistik,
      data: h.data ? bacaJson(h.data) : null,
      base: h.base, beranda: h.beranda, jalur: h.jalur, halaman: h.nama,
      noindex: h.noindex,
      testi: h.testi,
      testimoni: h.testi ? bacaJson('testimoni.json') : null,
    };
    const out = require(`./src/halaman/${h.template || h.nama}`)(ctx);
    const file = path.join(ROOT, h.keluar);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, out);
    const ph = (out.match(/class="ph"/g) || []).length;
    laporan.push(`  ${h.keluar.padEnd(22)} ${(Buffer.byteLength(out) / 1024).toFixed(1).padStart(5)} KB${ph ? `   ${ph} placeholder belum diisi` : ''}`);
  }

  const jam = new Date().toLocaleTimeString('id-ID');
  console.log(`✓ Build selesai (${jam})\n${laporan.join('\n')}`);
  const unik = [...new Set(peringatan)];
  if (unik.length) console.log(`! Perlu dicek:\n${unik.map((p) => `  - ${p}`).join('\n')}`);
  if (String(situs.linkBeli || '#').trim() === '#') console.log(`  (linkBeli masih "#": tombol tampil "${situs.labelBeliBelumAda}", kalau diklik cuma muncul pesan)`);
}

const pantau = process.argv.includes('--watch');
try {
  build();
} catch (e) {
  console.error(`✗ ${e.message}`);
  if (!pantau) process.exit(1);
}

if (pantau) {
  let jeda;
  const ulang = () => {
    clearTimeout(jeda);
    jeda = setTimeout(() => {
      try { build(); } catch (e) { console.error(`✗ ${e.message}`); }
    }, 150);
  };
  for (const dir of ['data', 'src']) fs.watch(path.join(ROOT, dir), { recursive: true }, ulang);
  console.log('Memantau data/ dan src/ ... simpan file buat build ulang (Ctrl+C buat berhenti)');
}

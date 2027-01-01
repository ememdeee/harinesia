// Mengunggah isi paket (video, zip, PDF, gambar, isi.json) ke Cloudflare R2 yang privat. Situs, sheet, dan Vercel tidak disentuh.
//   node alat/unggah-isi.js          bandingkan file di PC dengan R2, tidak mengubah apa pun
//   node alat/unggah-isi.js kunci    simpan kunci R2 ke .env (secret-nya tidak tampil di layar)
//   node alat/unggah-isi.js unggah   unggah yang baru atau berubah, lalu periksa hasilnya
// Daftar file: laporan/isi-paket/isi.json. Letak aslinya di PC: laporan/isi-paket/sumber.json. Tidak ada file di R2 yang dihapus.
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const { isi: ganti, baca, tanya } = require('./cek-resend'), { tandaiLink } = require('../server/berkas');
const ENV = path.join(__dirname, '..', '.env'), FOLDER = path.join(__dirname, '..', 'laporan', 'isi-paket');
const NAMA = { akun: 'R2_ACCOUNT_ID', id: 'R2_ACCESS_KEY_ID', rahasia: 'R2_SECRET_ACCESS_KEY', bucket: 'R2_BUCKET' };
const BENTUK = { akun: /^[0-9a-f]{32}$/, id: /^[0-9a-f]{32}$/, rahasia: /^[0-9a-f]{64}$/, bucket: /^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/ };
const mb = (n) => (n / 1e6).toFixed(1).replace('.', ',') + ' MB';

// Isi satu file di dalam zip (cukup untuk membaca nomor versi dan nama file)
function bacaZip(b) {
  let e = b.length - 22; while (e >= 0 && b.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw new Error('File zip rusak.');
  const daftar = []; let p = b.readUInt32LE(e + 16);
  for (let i = b.readUInt16LE(e + 10); i > 0; i--) {
    const n = b.readUInt16LE(p + 28), awal = b.readUInt32LE(p + 42), cara = b.readUInt16LE(p + 10), besar = b.readUInt32LE(p + 20);
    daftar.push({ nama: b.toString('utf8', p + 46, p + 46 + n), isi: () => { const a = awal + 30 + b.readUInt16LE(awal + 26) + b.readUInt16LE(awal + 28), d = b.subarray(a, a + besar); return cara ? zlib.inflateRawSync(d) : d; } });
    p += 46 + n + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
  return daftar;
}
function periksaZip(b, versi) {
  const daftar = bacaZip(b), rahasia = daftar.find((x) => /(^|\/)\.env$/.test(x.nama));
  if (rahasia) throw new Error('Zip berisi file rahasia: ' + rahasia.nama + '. Tidak ada yang diunggah.');
  const c = daftar.find((x) => /(^|\/)hm_config\.py$/.test(x.nama)), v = c && (/SKILL_VERSION\s*=\s*["']([^"']+)/.exec(c.isi().toString('utf8')) || [])[1];
  if (v !== versi) throw new Error(`Versi di dalam zip ${v || 'tidak terbaca'}, sedangkan isi.json menyebut ${versi}. Samakan dulu. Tidak ada yang diunggah.`);
}
// Semua file dibaca dan diperiksa dulu, sebelum satu pun diunggah. isi.json paling akhir, supaya situs tidak pernah menunjuk file yang belum ada.
function siapkan(folder = FOLDER) {
  const mentah = fs.readFileSync(path.join(folder, 'isi.json')), isi = JSON.parse(mentah), sumber = JSON.parse(fs.readFileSync(path.join(folder, 'sumber.json'), 'utf8'));
  const daftar = Object.entries(isi.berkas).map(([id, b]) => ({ versi: (id === 'zip' ? isi : isi[id] || {}).versi, kunci: b.kunci, jenis: b.jenis || 'application/octet-stream', file: sumber[b.kunci] || path.join(folder, b.kunci) }));
  const hilang = daftar.filter((f) => !fs.existsSync(f.file)); if (hilang.length) throw new Error('File tidak ada di PC:\n' + hilang.map((f) => '  ' + f.file).join('\n'));
  daftar.push({ kunci: 'isi.json', jenis: 'application/json', data: mentah });
  for (const f of daftar) { const d = f.data || fs.readFileSync(f.file); f.besar = d.length; f.md5 = crypto.createHash('md5').update(d).digest('hex'); if (/\.zip$/.test(f.kunci)) periksaZip(d, f.versi); }
  return daftar;
}
// Peringatan kalau yang dipakai kemungkinan bukan versi terbaru: ada video lebih baru di folder yang sama, atau naskah .md lebih baru dari PDF-nya
function cekTerbaru(daftar) {
  const w = (f) => fs.statSync(f).mtimeMs, kata = [];
  for (const f of daftar.filter((x) => x.file)) {
    const dir = path.dirname(f.file), nama = path.basename(f.file), akhir = path.extname(nama).toLowerCase();
    if (akhir === '.mp4') for (const n of fs.readdirSync(dir)) if (n !== nama && n.toLowerCase().endsWith('.mp4') && w(path.join(dir, n)) > w(f.file)) kata.push(`${f.kunci}: ada video lebih baru, ${n}. Kalau itu yang benar, ganti letaknya di laporan/isi-paket/sumber.json.`);
    if (akhir === '.pdf') for (const m of [path.join(dir, '..', nama.replace(/pdf$/i, 'md')), path.join(dir, '..', '..', 'drive', nama.replace(/pdf$/i, 'md'))]) if (fs.existsSync(m) && w(m) > w(f.file)) kata.push(`${f.kunci}: ${path.basename(m)} lebih baru dari PDF-nya. Jalankan panduan/ebook/build.py dulu.`);
  }
  return kata;
}
const alamat = (c, metode, kunci, detik = 900) => tandaiLink({ metode, host: c.akun + '.r2.cloudflarestorage.com', jalur: '/' + c.bucket + '/' + kunci, kunciId: c.id, rahasia: c.rahasia, detik });
function tolak(s) {
  if (s === 403 || s === 401) return new Error('R2 menolak kuncinya. Cek izinnya "Object Read & Write" dan bucket-nya benar, lalu jalankan lagi dengan pilihan kunci.');
  return new Error('R2 menjawab ' + s + '. Coba lagi sebentar.');
}
async function status(c, f) {   // 'sama' | 'beda' | 'belum'
  const r = await fetch(alamat(c, 'HEAD', f.kunci), { method: 'HEAD', signal: AbortSignal.timeout(20000) });
  if (r.status === 404) return 'belum';
  if (!r.ok) throw tolak(r.status);
  return String(r.headers.get('etag') || '').replace(/^W\/|"/g, '') === f.md5 ? 'sama' : 'beda';
}
async function kirim(c, f) {
  for (let coba = 1; ; coba++) {
    try {
      const r = await fetch(alamat(c, 'PUT', f.kunci), { method: 'PUT', headers: { 'Content-Type': f.jenis }, body: f.data || fs.readFileSync(f.file), signal: AbortSignal.timeout(20 * 60000) });
      if (r.status === 404) throw Object.assign(new Error('Bucket "' + c.bucket + '" tidak ada. Buat dulu di Cloudflare, atau cek namanya.'), { henti: 1 });
      if (r.status === 401 || r.status === 403) throw Object.assign(tolak(r.status), { henti: 1 });
      if (!r.ok) throw tolak(r.status);
      if ((await status(c, f)) !== 'sama') throw new Error('Isi di R2 tidak sama dengan di PC.');
      return;
    } catch (e) { if (e.henti || coba === 3) throw new Error(f.kunci + ': ' + e.message); console.log('  diulang: ' + f.kunci); }
  }
}
function bacaKunci(teks) {
  const c = Object.fromEntries(Object.entries(NAMA).map(([k, n]) => [k, baca(teks, n)]));
  if (Object.keys(NAMA).some((k) => !BENTUK[k].test(c[k]))) throw new Error('Kunci R2 belum ada. Jalankan dulu: node alat/unggah-isi.js kunci');
  return c;
}
async function simpanKunci() {
  const periksa = (k, v, pesan) => { if (!BENTUK[k].test(v)) throw new Error(pesan + ' Tidak ada yang disimpan.'); return v; };
  const titik = await tanya('Tempel S3 endpoint atau Account ID: ');
  if (/\.(eu|us|fedramp)\.r2\.cloudflarestorage\.com/i.test(titik)) throw new Error('Bucket ini dibuat dengan jurisdiction khusus. Buat bucket baru dengan lokasi Automatic. Tidak ada yang disimpan.');
  const c = { akun: periksa('akun', (/[0-9a-f]{32}/i.exec(titik) || [''])[0].toLowerCase(), 'Account ID tidak ketemu (32 huruf dan angka).') };
  c.id = periksa('id', (await tanya('Tempel Access Key ID: ')).toLowerCase(), 'Access Key ID harus 32 huruf dan angka.');
  c.rahasia = periksa('rahasia', (await tanya('Tempel Secret Access Key (sengaja tidak tampil): ', true)).toLowerCase(), 'Secret Access Key harus 64 huruf dan angka.');
  c.bucket = periksa('bucket', (await tanya('Nama bucket (Enter = harinesia-paket): ')) || 'harinesia-paket', 'Nama bucket tidak valid.');
  let t = fs.readFileSync(ENV, 'utf8'); for (const k in NAMA) t = ganti(t, NAMA[k], c[k]);
  fs.writeFileSync(ENV, t); console.log('Tersimpan di .env. File ini tidak ikut ke GitHub.');
}
async function jalan(c, daftar, unggah) {
  const s = await Promise.all(daftar.map((f) => status(c, f))), perlu = daftar.filter((f, i) => s[i] !== 'sama');
  daftar.forEach((f, i) => console.log({ sama: '[OK]     ', beda: '[BERUBAH] ', belum: '[BELUM]  ' }[s[i]] + f.kunci + ' · ' + mb(f.besar)));
  const usang = cekTerbaru(daftar); if (usang.length) console.log('\n' + usang.map((k) => '[CEK]    ' + k).join('\n'));
  if (!perlu.length) return console.log('\nSemua file di R2 sudah sama dengan di PC.');
  const total = mb(perlu.reduce((n, f) => n + f.besar, 0));
  if (!unggah) return console.log(`\n${perlu.length} file perlu diunggah (${total}). Belum ada yang diunggah.\nUntuk mengunggah: node alat/unggah-isi.js unggah`);
  console.log(`\nMengunggah ${perlu.length} file (${total})...`);
  for (const f of perlu) { await kirim(c, f); console.log('  terunggah: ' + f.kunci); }
  console.log('\nSelesai. Semua file sudah diperiksa dan sama dengan di PC.');
}
module.exports = { cekTerbaru, siapkan, jalan, bacaKunci, periksaZip };
if (require.main === module) (async () => {
  const p = process.argv[2];
  if (p === 'kunci') return simpanKunci();
  if (p && p !== 'unggah') throw new Error('Pilihan: tanpa apa-apa, kunci, atau unggah.');
  await jalan(bacaKunci(fs.readFileSync(ENV, 'utf8')), siapkan(), p === 'unggah');
})().catch((e) => { console.error(e.message); process.exit(1); });

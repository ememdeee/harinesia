// Tes alat/unggah-isi.js: node alat/uji-unggah.js. R2 ditiru di memori, filenya palsu; tidak membaca .env.
const assert = require('assert'), fs = require('fs'), os = require('os'), path = require('path'), crypto = require('crypto'), zlib = require('zlib');
const U = require('./unggah-isi'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'uji-unggah-'));
const c = { akun: 'a'.repeat(32), id: 'b'.repeat(32), rahasia: 'c'.repeat(64), bucket: 'harinesia-paket' };

function zip(file) {   // zip kecil buatan sendiri
  const lokal = [], pusat = []; let o = 0;
  for (const [nama, isi] of Object.entries(file)) {
    const n = Buffer.from(nama), d = zlib.deflateRawSync(Buffer.from(isi)), a = Buffer.alloc(30), b = Buffer.alloc(46);
    a.writeUInt32LE(0x04034b50); a.writeUInt16LE(8, 8); a.writeUInt32LE(d.length, 18); a.writeUInt16LE(n.length, 26);
    b.writeUInt32LE(0x02014b50); b.writeUInt16LE(8, 10); b.writeUInt32LE(d.length, 20); b.writeUInt16LE(n.length, 28); b.writeUInt32LE(o, 42);
    lokal.push(a, n, d); pusat.push(b, n); o += 30 + n.length + d.length;
  }
  const p = Buffer.concat(pusat), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50); e.writeUInt16LE(Object.keys(file).length, 10); e.writeUInt32LE(p.length, 12); e.writeUInt32LE(o, 16);
  return Buffer.concat([...lokal, p, e]);
}
const r2 = new Map(), urut = []; let tolak = 0, rusak = 0, putus = 0;
globalThis.fetch = async (u, o = {}) => {
  u = new URL(u); assert.equal(u.host, c.akun + '.r2.cloudflarestorage.com'); assert(u.searchParams.get('X-Amz-Signature')); assert(!u.href.includes(c.rahasia));
  const k = decodeURIComponent(u.pathname).replace('/harinesia-paket/', '');
  if (tolak) return new Response(null, { status: tolak });
  if (o.method === 'PUT') { if (putus-- > 0) throw new Error('putus'); urut.push(k); r2.set(k, rusak-- > 0 ? Buffer.from('rusak') : Buffer.from(o.body)); return new Response(null, { status: 200 }); }
  assert.equal(o.method, 'HEAD'); const d = r2.get(k);
  return d ? new Response(null, { headers: { etag: '"' + crypto.createHash('md5').update(d).digest('hex') + '"' } }) : new Response(null, { status: 404 });
};
const log = [], asli = console.log; console.log = (...a) => log.push(a.join(' '));

(async () => {
  const tulis = (n, d) => { fs.mkdirSync(path.dirname(path.join(dir, n)), { recursive: true }); fs.writeFileSync(path.join(dir, n), d); };
  const isi = { versi: '1.5.0', berkas: { zip: { kunci: 'skill/x.zip', jenis: 'application/zip' }, v: { kunci: 'video/1.mp4', jenis: 'video/mp4' } } };
  tulis('isi.json', JSON.stringify(isi)); tulis('sumber.json', '{}'); tulis('video/1.mp4', 'video'); tulis('skill/x.zip', zip({ 'hm/SKILL.md': 'x', 'hm/hm_config.py': 'SKILL_VERSION = "1.5.0"\n' }));

  await U.jalan(c, U.siapkan(dir), false); assert.equal(r2.size, 0, 'mode lihat tidak mengunggah');
  await U.jalan(c, U.siapkan(dir), true); assert.deepEqual(urut, ['skill/x.zip', 'video/1.mp4', 'isi.json'], 'isi.json harus terakhir'); assert.equal(r2.get('video/1.mp4').toString(), 'video');
  urut.length = 0; await U.jalan(c, U.siapkan(dir), true); assert.equal(urut.length, 0, 'yang sama tidak diunggah lagi');
  tulis('video/1.mp4', 'video baru'); rusak = 1; await U.jalan(c, U.siapkan(dir), true); assert.deepEqual(urut, ['video/1.mp4', 'video/1.mp4'], 'hasil rusak diulang'); assert.equal(r2.get('video/1.mp4').toString(), 'video baru');
  tulis('video/1.mp4', 'video 3'); putus = 2; await U.jalan(c, U.siapkan(dir), true); assert.equal(r2.get('video/1.mp4').toString(), 'video 3');
  tulis('video/1.mp4', 'video 4'); putus = 3; await assert.rejects(U.jalan(c, U.siapkan(dir), true), /putus/); putus = 0;
  tolak = 403; await assert.rejects(U.jalan(c, U.siapkan(dir), true), /menolak kuncinya/); tolak = 0;

  // peringatan kalau ada video atau naskah yang lebih baru
  const lama = new Date(Date.now() - 1e8), D = () => [{ kunci: 'video/1.mp4', file: path.join(dir, 'v/a.mp4') }, { kunci: 'pdf/e.pdf', file: path.join(dir, 'ebook/pdf/E.pdf') }];
  tulis('v/a.mp4', 'a'); tulis('v/b.mp4', 'b'); tulis('ebook/pdf/E.pdf', 'p'); tulis('ebook/E.md', 'm'); fs.utimesSync(path.join(dir, 'v/b.mp4'), lama, lama); fs.utimesSync(path.join(dir, 'ebook/E.md'), lama, lama);
  assert.deepEqual(U.cekTerbaru(D()), []); fs.utimesSync(path.join(dir, 'v/a.mp4'), new Date(1e9), new Date(1e9)); fs.utimesSync(path.join(dir, 'ebook/pdf/E.pdf'), new Date(1e9), new Date(1e9));
  const kata = U.cekTerbaru(D()); assert.equal(kata.length, 2); assert(kata[0].includes('b.mp4') && kata[1].includes('E.md'));

  // zip beta punya nomor versinya sendiri, dan tidak boleh tertukar dengan versi utama
  const denganBeta = { ...isi, beta: { versi: '1.6.0-beta' }, berkas: { ...isi.berkas, beta: { kunci: 'skill/b.zip', jenis: 'application/zip' } } }, hmZip = (v) => zip({ 'hm/hm_config.py': `SKILL_VERSION = "${v}"` });
  tulis('isi.json', JSON.stringify(denganBeta)); tulis('skill/b.zip', hmZip('1.6.0-beta')); urut.length = 0; await U.jalan(c, U.siapkan(dir), true); assert(urut.includes('skill/b.zip') && urut.at(-1) === 'isi.json');
  tulis('skill/b.zip', hmZip('1.5.0')); assert.throws(() => U.siapkan(dir), /1\.6\.0-beta/); tulis('skill/b.zip', hmZip('1.6.0-beta')); tulis('skill/x.zip', hmZip('1.6.0-beta')); assert.throws(() => U.siapkan(dir), /menyebut 1\.5\.0/);
  tulis('isi.json', JSON.stringify({ ...denganBeta, beta: undefined })); tulis('skill/x.zip', hmZip('1.5.0')); assert.throws(() => U.siapkan(dir), /Versi di dalam zip/); tulis('isi.json', JSON.stringify(isi));

  // diperiksa sebelum mengunggah: versi zip, file rahasia, dan file yang hilang
  tulis('skill/x.zip', zip({ 'hm/hm_config.py': 'SKILL_VERSION = "1.4.0"' })); assert.throws(() => U.siapkan(dir), /1\.4\.0/);
  tulis('skill/x.zip', zip({ 'hm/hm_config.py': 'SKILL_VERSION = "1.5.0"', 'hm/.env': 'KUNCI=1' })); assert.throws(() => U.siapkan(dir), /rahasia/);
  fs.rmSync(path.join(dir, 'video/1.mp4')); assert.throws(() => U.siapkan(dir), /tidak ada di PC/);
  assert.throws(() => U.bacaKunci('R2_BUCKET=x\n'), /belum ada/); assert.deepEqual(U.bacaKunci(`R2_ACCOUNT_ID=${c.akun}\r\nR2_ACCESS_KEY_ID=${c.id}\r\nR2_SECRET_ACCESS_KEY=${c.rahasia}\r\nR2_BUCKET=${c.bucket}\r\n`), c);
  assert(!log.join('\n').includes(c.rahasia) && !log.join('\n').includes('X-Amz')); console.log = asli; console.log('Semua tes unggah lolos.');
})().catch((e) => { console.log = asli; console.log('GAGAL ' + e.stack); process.exitCode = 1; }).finally(() => fs.rmSync(dir, { recursive: true, force: true }));

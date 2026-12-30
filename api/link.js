const fs = require('fs'), path = require('path');
const { jawab } = require('../server/umum');
const { cari, alamat } = require('../server/link');
const { link: daftar } = require('../data/link.json');
// harinesia.id/<kode> -> halaman tujuan + UTM. vercel.json mengirim ke sini semua alamat satu kata yang bukan halaman,
// jadi yang nggak ada di daftar dijawab halaman 404 biasa.
let hilang; try { hilang = fs.readFileSync(path.join(__dirname, '..', '404.html'), 'utf8'); } catch { /* pakai teks biasa */ }
module.exports = async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return jawab(res, 405, 'ditolak');
  const q = req.query || Object.fromEntries(new URL(req.url, 'http://x').searchParams), l = cari(daftar, q.kode);
  res.setHeader('Cache-Control', 'no-store');
  if (!l) {
    res.statusCode = 404;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.end(hilang || 'Halaman tidak ada.');
  }
  res.statusCode = 302;   // sementara, supaya tujuannya bisa diganti kapan saja
  res.setHeader('Location', alamat(l, q));
  res.setHeader('X-Robots-Tag', 'noindex');
  res.end();
};

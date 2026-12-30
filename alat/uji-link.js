// Tes link pendek tanpa internet: node alat/uji-link.js
const assert = require('assert'), http = require('http'), fs = require('fs'), path = require('path');
const { link: daftar } = require('../data/link.json');
const { alamat, periksa } = require('../server/link');
(async () => {
  const srv = http.createServer((q, s) => { const u = new URL(q.url, 'http://x'); q.query = { ...Object.fromEntries(u.searchParams), kode: u.pathname.slice(1) }; require('../api/link')(q, s); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const buka = (j, o) => fetch('http://127.0.0.1:' + srv.address().port + j, { redirect: 'manual', ...o });
  const ke = async (j) => { const r = await buka(j); assert.equal(r.status, 302, j); return r.headers.get('location'); };

  for (const l of daftar) assert.equal(await ke('/' + l.kode), alamat(l));
  assert.equal(await ke('/ig'), '/panduan/?utm_source=instagram&utm_medium=bio');
  assert.equal(await ke('/IG'), '/panduan/?utm_source=instagram&utm_medium=bio');
  // tempelan Instagram kalah dari UTM kita, fbclid dan uid afiliasi tetap ikut
  assert.equal(await ke('/ig?utm_source=ig&utm_medium=social&utm_content=link_in_bio&fbclid=A1&uid=1234567'), '/panduan/?fbclid=A1&uid=1234567&utm_source=instagram&utm_medium=bio');
  assert.equal(await ke('/ig?utm_content=video-a&utm_campaign=x'), '/panduan/?utm_content=video-a&utm_source=instagram&utm_medium=bio');
  const r = await buka('/tidak-ada'); assert.equal(r.status, 404); assert((await r.text()).includes('<!doctype html>'));
  assert.equal((await buka('/constructor')).status, 404); assert.equal((await buka('/ig', { method: 'POST' })).status, 405);

  const ada = (j) => fs.existsSync(path.join(__dirname, '..', j)), dasar = { ...daftar[0], kode: 'baru', source: 'tes' };
  assert.deepEqual(periksa(daftar, ada), []); assert.deepEqual(periksa([dasar], ada), []);
  for (const [ubah, pesan] of [[{ kode: 'panduan' }, 'bentrok'], [{ kode: 'Promo' }, 'huruf kecil'], [{ tujuan: '/nggak-ada/' }, 'nggak ada'], [{ tujuan: '//jahat.com' }, 'diawali'], [{ source: 'Insta Gram' }, 'source'], [{ medium: '' }, 'medium'], [{ campaign: 'A B' }, 'campaign'], [{ pasang: '' }, 'pasang']])
    assert(periksa([{ ...dasar, ...ubah }], ada).join().includes(pesan), pesan);
  assert(periksa([dasar, { ...dasar, kode: 'lain' }], ada).join().includes('sama persis')); assert(periksa([dasar, { ...dasar, source: 'b' }], ada).join().includes('dua kali'));
  assert.equal(alamat({ tujuan: 'https://contoh.com/a?b=1#c', source: 's', medium: 'm' }), 'https://contoh.com/a?b=1&utm_source=s&utm_medium=m#c');
  srv.close(); console.log('Semua tes link lolos (' + daftar.length + ' link).');
})().catch((e) => { console.log('GAGAL', e.stack.split('\n').slice(0, 8).join('\n')); process.exit(1); });

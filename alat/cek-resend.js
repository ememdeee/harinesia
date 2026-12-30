// Menyiapkan dan mengecek email Resend. Situs, sheet, dan Vercel tidak disentuh.
//   node alat/cek-resend.js         cek DNS harinesia.id, tidak mengubah apa pun
//   node alat/cek-resend.js kunci   simpan kunci API dan alamat email uji ke .env (kuncinya tidak tampil di layar)
//   node alat/cek-resend.js kirim   kirim satu contoh email welcome ke alamat uji, bukan ke pembeli
const fs = require('fs'), path = require('path'), dns = require('dns').promises, readline = require('readline'), { Writable } = require('stream');
const BERKAS = path.join(__dirname, '..', '.env'), DOMAIN = 'harinesia.id';
const KUNCI = /^re_[A-Za-z0-9_]{16,}$/, ALAMAT = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const baca = (teks, k) => ((new RegExp('^' + k + '=(.*)$', 'm').exec(teks) || [])[1] || '').trim();
function isi(teks, k, v) {   // mengganti satu baris .env, atau menambah di bawah. Baris lain tidak berubah.
  const baris = k + '=' + v, re = new RegExp('^' + k + '=.*$', 'm');
  return re.test(teks) ? teks.replace(re, () => baris) : teks.replace(/\n*$/, '\n') + baris + '\n';
}
async function bacaDns() {
  const r = new dns.Resolver({ timeout: 5000, tries: 2 }); r.setServers(['1.1.1.1', '8.8.8.8']);
  // Langsung ke server Cloudflare milik domain: DNS publik bisa masih mengingat jawaban lama "belum ada"
  try { const ip = (await Promise.all((await r.resolveNs(DOMAIN)).map((n) => r.resolve4(n)))).flat(), x = new dns.Resolver({ timeout: 5000, tries: 2 }); x.setServers(ip); await x.resolveMx(DOMAIN); r.setServers(ip); } catch { /* jaringan menutupnya: pakai DNS publik */ }
  const cari = async (jenis, nama) => { try { return await r.resolve(nama, jenis); } catch (e) { if (['ENOTFOUND', 'ENODATA'].includes(e.code)) return []; throw new Error('DNS tidak bisa dibaca (' + e.code + '). Cek internetmu.'); } };
  const mx = async (n) => (await cari('MX', n)).map((x) => x.exchange.toLowerCase()), txt = async (n) => (await cari('TXT', n)).map((x) => x.join('')), cname = async (n) => (await cari('CNAME', n)).map((x) => x.toLowerCase());
  const [masuk, balik, spf, dkim, dmarc, cSend, cRsend] = await Promise.all([mx(DOMAIN), mx('send.' + DOMAIN), txt('send.' + DOMAIN), txt('resend._domainkey.' + DOMAIN), txt('_dmarc.' + DOMAIN), cname('send.' + DOMAIN), cname('rsend.' + DOMAIN)]);
  return { masuk, balik, spf, dkim, dmarc, cSend, cRsend };
}
// [lolos, nama, saran]. DMARC cuma saran, tidak menghalangi pengiriman.
// Resend memberi salah satu dari dua bentuk: CNAME send + rsend (baru), atau MX + SPF di send (lama).
function nilai(d) {
  const baru = (d.cSend || []).length > 0;
  return [
    [d.masuk.length > 0 && d.masuk.every((x) => x.endsWith('.mx.cloudflare.net')), 'Email masuk hello@ masih lewat Cloudflare', 'MX utama berubah. Matikan "Receiving" di Resend, lalu kembalikan MX Cloudflare di Email Routing.'],
    ...(baru ? [
      [d.cSend.some((x) => x.endsWith('.rmta.net')), 'CNAME send.' + DOMAIN, 'Isinya bukan milik Resend. Samakan dengan halaman Domains di Resend.'],
      [d.cRsend.some((x) => x.endsWith('.rmta.net')), 'CNAME rsend.' + DOMAIN, 'Belum ada. Salin dari halaman Domains di Resend ke Cloudflare (Proxy: DNS only).'],
    ] : [
      [d.balik.some((x) => x.includes('amazonses.com')), 'MX send.' + DOMAIN, 'Belum ada. Di Resend klik "Sign in to Cloudflare".'],
      [d.spf.some((x) => /^v=spf1 .*amazonses\.com/.test(x)), 'SPF send.' + DOMAIN, 'Belum ada. Ikut terpasang dari tombol yang sama.'],
    ]),
    [d.dkim.some((x) => /p=[A-Za-z0-9+/]{50,}/.test(x)), 'DKIM resend._domainkey', 'Belum ada. Ikut terpasang dari tombol yang sama.'],
    [d.dmarc.some((x) => /^v=DMARC1/i.test(x)), 'DMARC', 'Opsional, membantu supaya tidak masuk spam. TXT _dmarc isinya: v=DMARC1; p=none;', true],
  ];
}
function tanya(teks, sembunyi) {   // sembunyi: yang diketik atau ditempel tidak pernah ditulis ke layar
  process.stdout.write(teks);
  const output = sembunyi ? new Writable({ write: (c, e, lanjut) => lanjut() }) : process.stdout;
  const rl = readline.createInterface({ input: process.stdin, output, terminal: !!process.stdin.isTTY });
  return new Promise((ok, gagal) => { let j = null; rl.on('close', () => (j === null ? gagal(new Error('\nDibatalkan. Tidak ada yang disimpan.')) : ok(j))); rl.once('line', (x) => { j = x.trim(); if (sembunyi) console.log(''); rl.close(); }); });
}
async function jalan(perintah) {
  if (perintah === 'kunci') {
    let t = fs.readFileSync(BERKAS, 'utf8');
    const k = await tanya('Tempel kunci API Resend, lalu Enter (sengaja tidak tampil): ', true);
    if (!KUNCI.test(k)) throw new Error('Itu bukan kunci Resend. Kuncinya diawali re_ . Tidak ada yang disimpan.');
    const e = await tanya('Alamat Gmail kamu untuk menerima email uji: ');
    if (!ALAMAT.test(e)) throw new Error('Alamat email tidak valid. Tidak ada yang disimpan.');
    t = isi(isi(t, 'RESEND_API_KEY', k), 'EMAIL_UJI', e.toLowerCase()); fs.writeFileSync(BERKAS, t);
    return console.log('Tersimpan di .env. File ini tidak ikut ke GitHub.');
  }
  if (perintah && perintah !== 'kirim') throw new Error('Pilihan: tanpa apa-apa, kunci, atau kirim.');
  const n = nilai(await bacaDns());
  for (const [ok, nama, saran, opsional] of n) console.log((ok ? '[OK]     ' : opsional ? '[SARAN]  ' : '[BELUM]  ') + nama + (ok ? '' : '\n         ' + saran));
  const siap = n.every(([ok, , , opsional]) => ok || opsional);
  if (perintah !== 'kirim') return console.log(siap ? '\nDNS siap.' : '\nDNS belum siap. Kalau baru dipasang, tunggu beberapa menit lalu coba lagi.');
  if (!siap) throw new Error('\nEmail tidak dikirim karena DNS belum siap.');
  const t = fs.readFileSync(BERKAS, 'utf8'), kunci = baca(t, 'RESEND_API_KEY'), ke = baca(t, 'EMAIL_UJI');
  if (!KUNCI.test(kunci) || !ALAMAT.test(ke)) throw new Error('\nKunci atau alamat uji belum ada. Jalankan dulu: node alat/cek-resend.js kunci');
  process.env.RESEND_API_KEY = kunci; delete process.env.EMAIL_LOKAL; delete process.env.SITUS_LOKAL;
  await require('../server/email').kirim('welcome', { nama: 'Contoh', email: 'contoh@contoh.com', ke, link: 'https://www.harinesia.id/buat-password/#contoh' });
  console.log('\nTerkirim ke alamat uji. Cek Kotak Masuk, lalu Spam dan Promosi. Tombol di emailnya memang belum jalan.');
}
module.exports = { isi, baca, nilai, tanya, KUNCI };
if (require.main === module) jalan(process.argv[2]).catch((e) => { console.error(e.message); process.exit(1); });

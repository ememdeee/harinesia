// Google Sheets, Telegram, dan Resend tiruan di memori, dengan data palsu. Dipakai alat/uji-akun.js dan server-lokal.js mode contoh.
const kol = (s) => [...s].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
const KEPALA = ['Ref', 'Tanggal', 'Nama', 'Email', 'WA', 'Produk', 'Harga', 'Total', 'Voucher', 'Status Lynk', 'Status follow-up', 'Chat WA', 'Email Gmail', 'Tgl kontak', 'Catatan', 'Password (hash, jangan diubah)', 'Password dibuat', 'Login terakhir', 'Akses', 'Email welcome', 'UTM', 'Berhenti email'];
const order = (ref, nama, email, produk, status, akses = '') => { const r = Array(20).fill(''); Object.assign(r, { 0: ref, 1: '2026-12-30 14:05', 2: nama, 3: email, 5: produk, 9: status, 18: akses }); return r; };

function pasangTiruan({ catat = {} } = {}) {
  const tab = { 'Bot Data': [['Kunci', 'Nilai']], 'Order Lynk': [KEPALA,
    order('ref-kedaluwarsa', 'Rina Pratama', 'rina@contoh.com', 'Beli Panduan Harinesia', 'EXPIRED'),
    order('ref-rina', 'Rina Pratama', 'Rina@Contoh.com ', 'Panduan Harinesia Motion: Bikin Video Animasi', 'SUCCESS'),
    order('ref-budi', 'Budi', 'budi@contoh.com', 'Beli Panduan Harinesia', 'SUCCESS'),
    order('ref-tutup', 'Tutup', 'tutup@contoh.com', 'Beli Panduan Harinesia', 'SUCCESS', 'Blokir'),
    order('ref-gagal', 'Gagal', 'gagal@contoh.com', 'Beli Panduan Harinesia', 'EXPIRED'),
    order('ref-lain', 'Lain', 'lain@contoh.com', 'Jasa Bikin Video', 'SUCCESS'),
  ] };
  const t = { tab, email: [], tele: [], ubah: [], kunci: [], baca: 0, gangguSheet: false, sebelumTulis: null }, asli = globalThis.fetch;
  const hasil = (d, s = 200) => new Response(JSON.stringify(d), { status: s });
  function sheet(url, o) {
    if (t.gangguSheet) return hasil({ error: { message: 'gangguan' } }, 503);
    if (url.includes('?fields=')) return hasil({ sheets: Object.keys(tab).map((title, sheetId) => ({ properties: { title, sheetId } })) });
    if (url.endsWith(':batchUpdate')) { const q = JSON.parse(o.body).requests; t.ubah.push(...q); q.forEach((r) => { if (r.addSheet) tab[r.addSheet.properties.title] = []; }); return hasil({}); }
    const [, nama, a1] = /'(.+)'!(.+?)(?::append)?$/.exec(decodeURIComponent(new URL(url).pathname)), x = tab[nama], isi = o.body && JSON.parse(o.body);
    if (!x) return hasil({ error: { message: 'Unable to parse range: ' + nama } }, 400);
    if (url.includes(':append')) { while (x.length > 1 && !x[x.length - 1].some(Boolean)) x.pop(); x.push(isi.values[0].map(String)); return hasil({ updates: { updatedRange: `${nama}!A${x.length}:Z${x.length}` } }); }
    const [, k1, b1, k2, b2] = /^([A-Z]+)(\d+)(?::([A-Z]+)(\d*))?$/.exec(a1), r1 = b1 - 1;
    if (o.method === 'PUT') { if (t.sebelumTulis) t.sebelumTulis(nama, a1); isi.values.forEach((v, i) => { const r = (x[r1 + i] = x[r1 + i] || []); v.forEach((s, j) => { while (r.length < kol(k1) + j) r.push(''); r[kol(k1) + j] = String(s); }); }); return hasil({}); }
    t.baca++;
    return hasil({ values: x.slice(r1, k2 ? (b2 ? +b2 : undefined) : r1 + 1).map((r) => r.slice(kol(k1), kol(k2 || k1) + 1)) });
  }
  globalThis.fetch = async (url, o = {}) => {
    url = String(url);
    if (url.startsWith('https://sheets.googleapis.com/')) return sheet(url, o);
    if (url.startsWith('https://api.telegram.org/')) { t.tele.push(JSON.parse(o.body)); return hasil({ ok: true, result: { message_id: 1 } }); }
    if (url.startsWith('https://api.resend.com/')) { if (url.endsWith('/cancel')) { (t.batal = t.batal || []).push(url.split('/').slice(-2)[0]); return hasil({}, catat.batal || 200); } t.email.push(JSON.parse(o.body)); t.kunci.push((o.headers || {})['Idempotency-Key']); return hasil({ id: 'x' + t.email.length }, catat.resend || 200); }
    return asli(url, o);
  };
  require('../server/sheets').aturToken(async () => 'tiruan');
  return t;
}
module.exports = { pasangTiruan };

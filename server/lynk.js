// Order Lynk.id yang sudah dibayar -> notif Telegram dengan tombol "Chat WA" (sapaan sudah terisi).
const crypto = require('crypto');
const { sama, esc } = require('./umum');
const { ambil, data, simpanData } = require('./sheets');
const { tg, OWNER } = require('./telegram-api');

const SAPAAN = 'Halo Kak, makasih banyak sudah order di Harinesia!';   // cadangan kalau template "order" tidak ada

// SHA-256(grandTotal + refId + message_id + merchant key), sesuai dokumentasi webhook Lynk
function tandaCocok(b, tanda, kunci) {
  const d = b.data || {}, m = d.message_data || {}, total = m.totals ? m.totals.grandTotal : '';
  const benar = crypto.createHash('sha256').update(String(total) + String(m.refId || '') + String(d.message_id || '') + kunci).digest('hex');
  return sama(String(tanda || '').toLowerCase(), benar);
}
async function orderMasuk(b) {
  const d = b.data || {}, m = d.message_data;
  if (b.event !== 'payment.received' || !m || (d.message_action && d.message_action !== 'SUCCESS')) return 'dilewati';
  const id = m.refId || d.message_id, kunci = 'lynk:' + id;
  if (id && (await data())[kunci]) return 'sudah';               // Lynk mengirim ulang order yang sama
  const isi = await pesan(m);
  if (!(await tg('sendMessage', isi)).ok && !(await tg('sendMessage', isi)).ok) throw new Error('Telegram menolak notif order');
  if (id) await simpanData(kunci, new Date().toISOString());
  return 'terkirim';
}
async function pesan(m) {
  const c = m.customer || {}, nama = String(c.name || '').trim(), email = String(c.email || '').trim(), hp = String(c.phone || '').trim(), wa = nomor(hp);
  const produk = (m.items || []).map((i) => '📦 ' + esc((i.title || 'Produk') + (Number(i.qty) > 1 ? ' x' + i.qty : '') + (i.addons || []).map((a) => ' + ' + a.name).join('')));
  const total = m.totals && m.totals.grandTotal;
  const baris = ['🛒 <b>Order baru masuk!</b>', '', '👤 <b>' + esc(nama || 'Tanpa nama') + '</b>', ...produk];
  if (total !== undefined && total !== null && total !== '') baris.push('💰 ' + rupiah(total));
  if (wa) baris.push('📱 <code>+' + wa + '</code>');
  else baris.push(hp ? '⚠️ Nomor HP tidak lazim: <code>' + esc(hp) + '</code>' : '⚠️ Pembeli tidak isi nomor HP');
  if (email) baris.push('✉️ ' + esc(email));
  const teks = await sapaan(), out = { chat_id: OWNER(), text: baris.join('\n'), parse_mode: 'HTML', link_preview_options: { is_disabled: true } };
  const q = encodeURIComponent;
  if (wa) out.reply_markup = { inline_keyboard: [[{ text: '💬 Chat WA', url: 'https://wa.me/' + wa + '?text=' + q(tanpaEmoji(teks)) }]] };
  else if (email) out.reply_markup = { inline_keyboard: [[{ text: '✉️ Email pembeli', url: 'https://mail.google.com/mail/?view=cm&fs=1&to=' + q(email) +
    '&su=' + q('Makasih sudah order di Harinesia') + '&body=' + q(teks) }]] };
  return out;
}
// 0812-3456 / +62812 / 812 -> 62812...; nomor luar negeri dibiarkan. '' kalau tidak masuk akal.
function nomor(v) {
  let s = String(v || '').replace(/\D/g, '');
  if (s.startsWith('00')) s = s.slice(2);
  if (s.startsWith('620')) s = '62' + s.slice(3);
  else if (s.startsWith('0')) s = '62' + s.slice(1);
  else if (/^8\d{8,11}$/.test(s)) s = '62' + s;
  return /^\d{10,15}$/.test(s) ? s : '';
}
const rupiah = (n) => 'Rp' + String(Math.round(Number(String(n).replace(/[^\d.-]/g, '')) || 0)).replace(/\B(?=(\d{3})+$)/g, '.');
async function sapaan() {   // baris ber-ID "order" di tab Admin Template; gagal baca Sheet tidak boleh menahan notif
  try { const r = (await ambil('Admin Template', 'A2:D')).find((x) => String(x[0]).trim() === 'order'); if (r && String(r[3] || '').trim()) return r[3].trim(); }
  catch (e) { console.warn(e.message); }
  return SAPAAN;
}
// wa.me mengubah emoji jadi "�", jadi dibuang
const tanpaEmoji = (s) => s.replace(/😊/g, ':)').replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu, '')
  .replace(/[ \t]{2,}/g, ' ').replace(/ +([,.!?\n])/g, '$1').trim();

module.exports = { tandaCocok, orderMasuk, nomor };

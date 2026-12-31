// Order Lynk.id yang sudah dibayar -> notif Telegram dengan tombol "Chat WA" (sapaan sudah terisi).
const crypto = require('crypto');
const { sama, esc, batas } = require('./umum');
const { ambil, data, simpanData } = require('./sheets');
const { tg, kirim, OWNER } = require('./telegram-api');
const order = require('./order'), asal = require('./asal');

const SAPAAN = 'Halo Kak, makasih banyak sudah order di Harinesia!';   // cadangan kalau template "order" tidak ada

// SHA-256(grandTotal + refId + message_id + merchant key), sesuai dokumentasi webhook Lynk
function tandaCocok(b, tanda, kunci) {
  const d = b.data || {}, m = d.message_data || {}, total = m.totals ? m.totals.grandTotal : '';
  const benar = crypto.createHash('sha256').update(String(total) + String(m.refId || '') + String(d.message_id || '') + kunci).digest('hex');
  return sama(String(tanda || '').toLowerCase(), benar);
}
async function orderMasuk(b) {
  const d = b.data || {}, m = d.message_data;
  if (b.event !== 'payment.received' || (d.message_action && d.message_action !== 'SUCCESS')) {
    // Dokumentasi Lynk cuma menyebut payment.received. Kalau ternyata ada yang lain (mis. gagal bayar), pemilik diberi tahu sekali per menit.
    const nama = [b.event, d.message_action].filter(Boolean).map((x) => String(x).replace(/[^\w.-]/g, '').slice(0, 40)).join(' / ');
    if (/expire|fail|cancel/i.test(nama) && m && m.refId && !order.contoh(m)) {   // gagal bayar: dicatat, tidak pernah memberi akses
      const h = await order.catatGagal(m, nomor), c = m.customer || {};
      if (h === 'baru') await kirim('⌛ <b>Order tidak jadi dibayar</b>\n\n👤 ' + esc(String(c.name || 'Tanpa nama').slice(0, 100)) + '\nSudah dicatat di sheet sebagai EXPIRED.');
      return h === 'baru' ? 'gagal-bayar' : 'sudah';
    }
    if (batas('lynk-event', 1)) await kirim('ℹ️ Lynk mengirim jenis notif baru: <code>' + nama + '</code>. Belum dicatat ke sheet, kabari Claude supaya ditambahkan.');
    return 'dilewati';
  }
  if (!m) return 'dilewati';
  if (order.contoh(m)) { await kirim('🧪 Tes webhook Lynk masuk dan tanda tangannya cocok. Tidak dicatat ke sheet.'); return 'tes'; }

  // 1. Sheet. 2. Email, hanya kalau order sudah pasti tersimpan. 3. Telegram, apa pun hasil dua langkah tadi.
  const catatan = []; let simpan = null;
  if (m.refId) try { simpan = await order.catat(m, nomor); } catch (e) { console.error('Order belum tersimpan: ' + e.message); }
  if (simpan) {
    catatan.push('✅ Tersimpan di sheet, baris ' + simpan.no);
    try { const a = await asal.tandaiOrder(simpan.no, m.refId); if (a) catatan.unshift('📍 Asal: <b>' + esc(a) + '</b>', ''); }
    catch (e) { console.error('Asal order: ' + e.message); catatan.push('⚠️ Asal order belum tercatat, dicoba lagi nanti malam'); }
    const c = m.customer || {}, h = await order.welcome({ ...simpan, ref: m.refId, nama: c.name, email: c.email, produk: (m.items || []).map((i) => i.title).join(' + ') });
    if (h === 'terkirim') catatan.push('✉️ Email welcome terkirim');
    if (h === 'uji') catatan.push('✉️ Email welcome terkirim ke alamat uji, belum ke pembeli');
    if (h === 'gagal') catatan.push('⚠️ Email welcome gagal' + (order.mode() === 'nyala' ? ', dicoba lagi nanti malam' : ''));
  } else catatan.push('🚨 <b>ORDER BELUM TERSIMPAN</b> di sheet. Import export Lynk terbaru, ya.\nRef: <code>' + esc(m.refId || 'tidak ada') + '</code>');

  const id = m.refId || d.message_id, kunci = 'lynk:' + id;
  let sudah = false;
  if (id) try { sudah = !!(await data())[kunci]; } catch (e) { console.warn(e.message); }   // Lynk mengirim ulang order yang sama
  if (!sudah) {
    const isi = await pesan(m, catatan);
    if (!(await tg('sendMessage', isi)).ok && !(await tg('sendMessage', isi)).ok) throw new Error('Telegram menolak notif order');
    if (id) await simpanData(kunci, new Date().toISOString()).catch((e) => console.warn(e.message));
  }
  if (!simpan) throw new Error('Order belum tersimpan di sheet');   // jawaban 500, supaya Lynk boleh mencoba lagi
  return sudah ? 'sudah' : 'terkirim';
}
async function pesan(m, catatan) {
  const c = m.customer || {}, nama = String(c.name || '').trim(), email = String(c.email || '').trim(), hp = String(c.phone || '').trim(), wa = nomor(hp);
  const produk = (m.items || []).map((i) => '📦 ' + esc((i.title || 'Produk') + (Number(i.qty) > 1 ? ' x' + i.qty : '') + (i.addons || []).map((a) => ' + ' + a.name).join('')));
  const total = m.totals && m.totals.grandTotal;
  const baris = ['🛒 <b>Order baru masuk!</b>', '', '👤 <b>' + esc(nama || 'Tanpa nama') + '</b>', ...produk];
  if (total !== undefined && total !== null && total !== '') baris.push('💰 ' + rupiah(total));
  if (wa) baris.push('📱 <code>+' + wa + '</code>');
  else baris.push(hp ? '⚠️ Nomor HP tidak lazim: <code>' + esc(hp) + '</code>' : '⚠️ Pembeli tidak isi nomor HP');
  if (email) baris.push('✉️ ' + esc(email));
  baris.push('', ...catatan);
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

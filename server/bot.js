// Bot Telegram kalender konten: /sisa /drafted /ide /ideku /kompetitor /template + tombol di bawah video.
// Data konten di Google Sheet; id pesan video yang pernah dikirim di tab tersembunyi "Bot Data" (kunci "vid:<baris>").
const { waktu, esc } = require('./umum');
const { ambil, tulis, tambah, data, simpanData } = require('./sheets');
const { tg, kirim, OWNER } = require('./telegram-api');

const TAB = 'Short Form', BARIS1 = 2, BARIS_AKHIR = 400;   // A No · E Kategori · F Judul · H Status
const ICON = { 'Not yet': '⏳', 'In Progress': '🛠️', 'Drafted': '📝', 'Published': '✅' };
const IDEA_TAB = 'Ide Konten', IDEA_PROMPT = '💡 Tulis idenya';                    // A Tanggal · B Topik · C Link · D Status
const REF_TAB = 'Kompetitor & Referensi';                                         // A Tanggal · B Nama · C Link · D Platform · E Jenis · F Catatan
const REF_PROMPT = { Kompetitor: '🎯 Tulis kompetitor', Referensi: '📚 Tulis referensi' };
const TPL_TAB = 'Admin Template', TPL_PROMPT = '📋 Tulis template';               // A ID · B Judul tombol · C Kanal · D Isi · E Status
const barisSah = (n) => Number.isInteger(n) && n >= BARIS1 && n <= BARIS_AKHIR;
const jawabTombol = (q, text, lain) => tg('answerCallbackQuery', { callback_query_id: q.id, ...(text ? { text } : {}), ...lain });

// ---- pintu masuk ----
const pernah = new Set();   // Telegram kadang mengirim update yang sama dua kali
async function terima(u) {
  if (pernah.has(u.update_id)) return;
  if (pernah.size > 500) pernah.clear();
  pernah.add(u.update_id);
  if (u.callback_query) await tombol(u.callback_query);
  else if (u.message) await pesan(u.message);
}

// ---- kalender konten ----
const keInfo = (v, row) => ({ row, no: v[0] || '', kategori: v[4] || '', judul: v[5] || '', status: String(v[7] || '').trim() });
const semua = async () => (await ambil(TAB, 'A' + BARIS1 + ':H' + BARIS_AKHIR)).map((v, i) => keInfo(v, BARIS1 + i)).filter((r) => r.judul !== '');
const satu = async (row) => keInfo((await ambil(TAB, 'A' + row + ':H' + row))[0] || [], row);
const kepala = (r) => (ICON[r.status] || '') + ' <b>' + esc(r.status) + '</b> · #' + esc(r.no) + ' ' + esc(r.judul);
const tombolVideo = (r) => ({ inline_keyboard: [[r.status === 'Published'
  ? { text: '↩️ Balikin ke Drafted', callback_data: 'draft:' + r.row } : { text: '✅ Sudah upload → Published', callback_data: 'pub:' + r.row }]] });
async function ubahStatus(row, ke) {   // hanya Drafted <-> Published
  const r = await satu(row), dari = ke === 'Published' ? 'Drafted' : 'Published';
  if (r.status !== dari && r.status !== ke) return { ok: false, r };
  if (r.status !== ke) await tulis(TAB, 'H' + row, [[ke]]);
  const kini = await satu(row);
  return { ok: kini.status === ke, r: kini };
}

// ---- video yang pernah dikirim: {v: id video, r: id balasan caption, p: id cover, c: caption} ----
const terkirim = async (row) => { const s = (await data())['vid:' + row]; return s ? JSON.parse(s) : null; };
async function daftarkanVideo(d) {   // dari telegram.py; balasannya dicek skrip itu, jangan diubah
  const row = Number(d.row);
  if (!barisSah(row) || !d.video_id) return 'BAD REGISTER';
  await simpanData('vid:' + row, JSON.stringify({ v: Number(d.video_id), r: d.reply_id ? Number(d.reply_id) : null, p: d.cover_id ? Number(d.cover_id) : null, c: String(d.caption || '') }));
  return 'REGISTERED_' + row;
}
async function simpanScript(d) {     // dari sheet_script.py -> kolom "Script"
  const row = Number(d.row);
  if (!barisSah(row) || !d.text) return 'BAD_SCRIPT';
  const i = ((await ambil(TAB, 'A1:Z1'))[0] || []).findIndex((x) => String(x).trim() === 'Script');
  if (i < 0) return 'NO_SCRIPT_COLUMN';
  await tulis(TAB, String.fromCharCode(65 + i) + row, [[String(d.text).slice(0, 49000)]], true);
  return 'SCRIPT_SAVED_' + row;
}
function captionVideo(info, s) {     // null kalau tidak muat di batas 1024 karakter Telegram
  if (!s || !s.c) return null;
  const polos = (ICON[info.status] || '') + ' ' + info.status + ' · #' + info.no + ' ' + info.judul + '\n\n' + s.c;
  return polos.length <= 1024 ? kepala(info) + '\n\n<pre>' + esc(s.c) + '</pre>' : null;
}
async function kirimUlang(row, info) {
  const s = await terkirim(row);
  if (!s) return 'never';
  const cap = captionVideo(info, s), salin = (id, lain) => tg('copyMessage', { chat_id: OWNER(), from_chat_id: OWNER(), message_id: id, ...lain });
  let v = await salin(s.v, { reply_markup: tombolVideo(info), ...(cap ? { caption: cap, parse_mode: 'HTML' } : {}) });
  if (!v.ok && cap) v = await salin(s.v, { reply_markup: tombolVideo(info) });   // pesan teks (video > 50 MB) tidak punya caption
  if (!v.ok) return 'gone';
  const balas = { reply_parameters: { message_id: v.result.message_id } }, baru = { v: v.result.message_id, r: null, p: null, c: s.c };
  for (const k of ['r', 'p']) if (s[k]) { const c = await salin(s[k], balas); if (c.ok) baru[k] = c.result.message_id; }
  await simpanData('vid:' + row, JSON.stringify(baru));
  return 'ok';
}
const teksKirimUlang = (hasil, info) => hasil === 'ok' ? '🔁 #' + info.no + ' dikirim ulang.'
  : hasil === 'never' ? '#' + info.no + ' belum pernah dikirim ke Telegram, jadi belum ada yang bisa disalin. Minta Claude kirim dari PC.'
  : 'Pesan video #' + info.no + ' sudah terhapus dari chat, jadi tidak bisa disalin. Minta Claude kirim ulang dari PC.';
async function segarkanVideo(row, info, lewati) {   // samakan pesan video terakhir setelah status berubah di tempat lain
  const s = await terkirim(row);
  if (!s || s.v === lewati) return;
  const cap = captionVideo(info, s), p = { chat_id: OWNER(), message_id: s.v, reply_markup: tombolVideo(info) };
  if (!cap) return tg('editMessageReplyMarkup', p);
  if (!(await tg('editMessageCaption', { ...p, caption: cap, parse_mode: 'HTML' })).ok) await tg('editMessageText', { ...p, text: cap, parse_mode: 'HTML' });
}

async function tombol(q) {
  if (String(q.from.id) !== OWNER()) return jawabTombol(q, 'Bot pribadi.');
  const isi = q.data || '';
  if (isi.startsWith('ref:')) return tombolRef(q);
  if (isi.startsWith('tpl:')) return tombolTpl(q);
  const m = /^(pub|draft|lpub|re):(\d+)$/.exec(isi), row = m ? Number(m[2]) : 0;
  if (!m || !barisSah(row)) return jawabTombol(q, 'Tombol tidak dikenal.');
  if (m[1] === 're') {
    const info = await satu(row), hasil = await kirimUlang(row, info);
    return jawabTombol(q, teksKirimUlang(hasil, info), { show_alert: hasil !== 'ok' });
  }
  const res = await ubahStatus(row, m[1] === 'draft' ? 'Drafted' : 'Published');
  if (!res.ok) return jawabTombol(q, '#' + res.r.no + ' statusnya "' + res.r.status + '", tidak diubah.', { show_alert: true });
  const msg = q.message, dasar = { chat_id: msg.chat.id, message_id: msg.message_id, parse_mode: 'HTML' };
  if (m[1] === 'lpub') {
    const d = await drafted();
    await tg('editMessageText', { ...dasar, text: d.text, reply_markup: d.reply_markup });
  } else {
    const adaCaption = msg.caption !== undefined, teks = (adaCaption ? msg.caption : msg.text) || '';
    const pre = ((adaCaption ? msg.caption_entities : msg.entities) || []).find((x) => x.type === 'pre');
    const sisa = pre ? '<pre>' + esc(teks.substr(pre.offset, pre.length)) + '</pre>' : (teks.includes('\n\n') ? esc(teks.slice(teks.indexOf('\n\n') + 2)) : '');
    const badan = kepala(res.r) + (sisa ? '\n\n' + sisa : '');
    await tg(adaCaption ? 'editMessageCaption' : 'editMessageText', { ...dasar, reply_markup: tombolVideo(res.r), [adaCaption ? 'caption' : 'text']: badan });
  }
  await segarkanVideo(row, res.r, m[1] === 'lpub' ? null : msg.message_id);
  await jawabTombol(q, '#' + res.r.no + ' → ' + res.r.status + ' ' + (ICON[res.r.status] || ''));
}

// ---- ide konten: link pertama -> Link, sisanya -> Topik ----
const pisahLink = (t) => { const u = /https?:\/\/\S+/.exec(t); return { link: u ? u[0] : '', sisa: (u ? t.replace(u[0], '') : t).trim() }; };
const rapat = (s) => s.replace(/\s+/g, ' ').trim();
async function simpanIde(teks) {
  const { link, sisa } = pisahLink(String(teks || '').trim()), topik = rapat(sisa);
  if (!topik && !link) return null;
  return { topik, link, n: await tambah(IDEA_TAB, [waktu(), topik, link, 'Baru']) - 1 };
}
async function daftarIde() {
  const v = await ambil(IDEA_TAB, 'A2:D');
  if (!v.length) return '💡 Belum ada ide. Kirim /ide untuk menambah.';
  return '💡 <b>' + v.length + ' ide</b> (10 terbaru):\n' + v.slice(-10).map((r) =>
    '• ' + esc(r[1] || '(tanpa topik)') + (r[2] ? ' 🔗' : '') + ' <i>' + esc(r[3] || '') + '</i>').join('\n');
}

// ---- kompetitor & referensi: "link nama | catatan" ----
const PLATFORM = [['tiktok.com', 'TikTok'], ['instagram.com', 'Instagram'], ['youtu', 'YouTube'], ['facebook.com', 'Facebook'],
  ['fb.watch', 'Facebook'], ['twitter.com', 'X'], ['x.com', 'X'], ['threads.net', 'Threads'], ['linkedin.com', 'LinkedIn']];
const platform = (url) => (PLATFORM.find((x) => url.toLowerCase().includes(x[0])) || [0, url ? 'Web' : ''])[1];
async function simpanRef(jenis, teks) {
  const { link, sisa } = pisahLink(String(teks || '').trim()), bar = sisa.indexOf('|');
  const nama = rapat(bar < 0 ? sisa : sisa.slice(0, bar)), catatan = bar < 0 ? '' : rapat(sisa.slice(bar + 1));
  if (!nama && !link) return null;
  const lama = link && (await ambil(REF_TAB, 'A2:F')).find((r) => r[2] === link);
  if (lama) return { dup: true, nama: lama[1] || '' };
  return { nama, link, platform: platform(link), n: await tambah(REF_TAB, [waktu(), nama, link, platform(link), jenis, catatan]) - 1 };
}
async function daftarRef(jenis) {
  const v = (await ambil(REF_TAB, 'A2:F')).filter((r) => r[4] === jenis);
  if (!v.length) return '📂 Belum ada ' + jenis.toLowerCase() + '. Kirim /kompetitor untuk menambah.';
  return '📂 <b>' + v.length + ' ' + jenis.toLowerCase() + '</b> (10 terbaru):\n' + v.slice(-10).map((r) => {
    const label = esc(r[1] || r[2] || '(tanpa nama)');
    return '• ' + (r[2] ? '<a href="' + esc(r[2]).replace(/"/g, '&quot;') + '">' + label + '</a>' : label) + ' <i>' + esc(r[3] || '') + '</i>' + (r[5] ? ' — ' + esc(r[5]) : '');
  }).join('\n');
}
async function balasRef(jenis, teks) {
  const r = await simpanRef(jenis, teks);
  return kirim(!r ? 'Kosong, tidak disimpan.'
    : r.dup ? '⚠️ Link itu sudah ada di daftar' + (r.nama ? ' (' + esc(r.nama) + ')' : '') + ', tidak ditambah lagi.'
    : '✅ ' + jenis + ' #' + r.n + ' tersimpan' + (r.platform ? ' (' + r.platform + ')' : '') + '.\n' + esc(r.nama) + (r.link ? '\n🔗 ' + esc(r.link) : ''));
}
const menuRef = () => kirim('📂 <b>Kompetitor & Referensi</b>\nMau ngapain?'.replace('&', '&amp;'), { reply_markup: { inline_keyboard: [
  [{ text: '🎯 Tambah kompetitor', callback_data: 'ref:add:Kompetitor' }, { text: '📚 Tambah referensi', callback_data: 'ref:add:Referensi' }],
  [{ text: '📋 Daftar kompetitor', callback_data: 'ref:list:Kompetitor' }, { text: '📋 Daftar referensi', callback_data: 'ref:list:Referensi' }]] } });
async function tombolRef(q) {
  const [, aksi, jenis] = q.data.split(':');
  await jawabTombol(q);
  if (!Object.hasOwn(REF_PROMPT, jenis || '')) return;
  if (aksi === 'list') return kirim(await daftarRef(jenis));
  if (aksi === 'add') return kirim(REF_PROMPT[jenis] + ': kirim link + nama, catatan opsional setelah tanda | \nContoh: https://tiktok.com/@akun Nama Akun | hook-nya kuat',
    { reply_markup: { force_reply: true, input_field_placeholder: 'link nama | catatan' } });
}

// ---- template pesan: hanya baris Aktif yang jadi tombol, "Hapus" = status Nonaktif ----
const semuaTpl = async () => (await ambil(TPL_TAB, 'A2:E')).map((v, i) => ({ id: String(v[0] || '').trim(), judul: String(v[1] || '').trim(), text: String(v[3] || ''),
  status: String(v[4] || '').trim() || 'Aktif', row: i + 2 })).filter((t) => t.id && t.text && t.status === 'Aktif');
async function menuTpl() {
  const rows = (await semuaTpl()).map((t) => [{ text: t.judul || t.id, callback_data: 'tpl:s:' + t.id }]);
  rows.push([{ text: '➕ Tambah template', callback_data: 'tpl:add' }, { text: '🗑 Hapus', callback_data: 'tpl:del' }]);
  return kirim('📋 <b>Template pesan</b>\nPilih satu, isinya muncul di kotak. Tap kotaknya = ter-copy, tinggal paste di DM / WA.', { reply_markup: { inline_keyboard: rows } });
}
async function tombolTpl(q) {
  const [, aksi, id] = q.data.split(':'), all = await semuaTpl(), t = all.find((x) => x.id === id);
  if (aksi === 's') {
    if (!t) return jawabTombol(q, 'Template tidak ketemu.');
    await jawabTombol(q, 'Tap kotak di bawah untuk copy.');
    return kirim('<pre>' + esc(t.text) + '</pre>');
  }
  await jawabTombol(q);
  if (aksi === 'add') return kirim(TPL_PROMPT + ': baris pertama = judul tombol, baris berikutnya = isi pesan.',
    { reply_markup: { force_reply: true, input_field_placeholder: 'Judul\nIsi pesan...' } });
  if (aksi === 'del') return all.length
    ? kirim('Nonaktifkan template yang mana? (barisnya tetap ada di sheet, statusnya jadi Nonaktif)',
      { reply_markup: { inline_keyboard: all.slice(0, 40).map((x) => [{ text: '🗑 ' + (x.judul || x.id), callback_data: 'tpl:rm:' + x.id }]) } })
    : kirim('Belum ada template aktif.');
  if (aksi === 'rm') {
    if (t) await tulis(TPL_TAB, 'E' + t.row, [['Nonaktif']]);
    return kirim(t ? '🗑 Template dinonaktifkan (status di sheet: Nonaktif).' : 'Template tidak ketemu.');
  }
}
async function simpanTpl(teks) {
  const t = String(teks || '').trim(), nl = t.indexOf('\n');
  if (nl < 0 || !t.slice(nl + 1).trim()) return null;
  const judul = t.slice(0, nl).trim().slice(0, 40);
  await tambah(TPL_TAB, ['c' + Date.now(), judul, 'Telegram', t.slice(nl + 1).trim(), 'Aktif'], true);
  return judul;
}

// ---- pesan & perintah ----
async function pesan(m) {
  if (String(m.chat.id) !== OWNER()) return;
  const teks = String(m.text || '').trim(), rt = m.reply_to_message, soal = rt && rt.from && rt.from.is_bot ? String(rt.text || '') : '';
  if (soal && teks && !teks.startsWith('/')) {
    if (soal.startsWith(TPL_PROMPT)) {
      const j = await simpanTpl(teks);
      return kirim(j ? '✅ Template "' + esc(j) + '" tersimpan. Kirim /template untuk melihatnya.' : 'Format: baris pertama judul, baris berikutnya isi. Tidak disimpan.');
    }
    if (soal.startsWith(IDEA_PROMPT)) {
      const r = await simpanIde(teks);
      return kirim(r ? '✅ Ide #' + r.n + ' tersimpan (status: Baru).\n' + esc(r.topik) + (r.link ? '\n🔗 ' + esc(r.link) : '') : 'Kosong, tidak disimpan.');
    }
    const jenis = Object.keys(REF_PROMPT).find((k) => soal.startsWith(REF_PROMPT[k]));
    if (jenis) return balasRef(jenis, teks);
  }
  const cmd = teks.split(/[\s@]/)[0].toLowerCase();
  if (cmd === '/kompetitor' || cmd === '/ref') return menuRef();
  if (cmd === '/template' || cmd === '/tpl') return menuTpl();
  if (cmd === '/sisa') return kirim(await ringkasan());
  if (cmd === '/ide') {
    const r = await simpanIde(teks.replace(/^\/ide(@\S+)?\s*/i, ''));
    return r ? kirim('✅ Ide #' + r.n + ' tersimpan (status: Baru).')
      : kirim(IDEA_PROMPT + ' (topik dan/atau link), lalu kirim.', { reply_markup: { force_reply: true, input_field_placeholder: 'Topik atau link...' } });
  }
  if (cmd === '/ideku') return kirim(await daftarIde());
  if (cmd === '/drafted') { const d = await drafted(); return kirim(d.text, { reply_markup: d.reply_markup }); }
  return kirim('Perintah:\n/sisa: ringkasan status + topik berikutnya\n/drafted: video Drafted yang belum diupload\n/ide: simpan ide konten ke sheet "Ide Konten"\n' +
    '/ideku: 10 ide terbaru\n/kompetitor: menu tambah kompetitor / referensi + lihat daftar\n/template: template pesan siap copy (DM / WA)\n\n' +
    'Tombol "✅ Sudah upload" di bawah video langsung mengubah status di sheet jadi Published.');
}
async function ringkasan() {
  const rows = await semua(), jumlah = (s) => rows.filter((r) => r.status === s), next = jumlah('Not yet')[0], wip = jumlah('In Progress');
  const b = ['📊 <b>Kalender konten</b> (' + rows.length + ' topik)', ...Object.keys(ICON).map((s) => ICON[s] + ' ' + s + ': ' + jumlah(s).length)];
  if (wip.length) b.push('', '🛠️ Lagi dikerjakan: ' + wip.map((r) => '#' + r.no + ' ' + esc(r.judul)).join(', '));
  b.push('', next ? '➡️ Berikutnya: #' + next.no + ' (' + esc(next.kategori) + ') ' + esc(next.judul) : '🎉 Semua topik sudah dikerjakan.');
  return b.join('\n');
}
async function drafted() {
  const [rows, simpanan] = await Promise.all([semua(), data()]), d = rows.filter((r) => r.status === 'Drafted'), ada = (r) => 'vid:' + r.row in simpanan;
  if (!d.length) return { n: 0, text: '🎉 Tidak ada video Drafted: semua sudah Published.', reply_markup: { inline_keyboard: [] } };
  return { n: d.length, text: '📝 <b>' + d.length + ' video Drafted</b> belum diupload:\n' +
      d.map((r) => '• #' + r.no + ' ' + esc(r.judul) + (ada(r) ? '' : ' <i>(belum dikirim ke Telegram)</i>')).join('\n') + '\n\n✅ = sudah upload · 🔁 = kirim ulang video + caption',
    reply_markup: { inline_keyboard: d.slice(0, 30).map((r) => [{ text: '✅ #' + r.no + ' sudah upload', callback_data: 'lpub:' + r.row },
      ...(ada(r) ? [{ text: '🔁 Kirim ulang #' + r.no, callback_data: 're:' + r.row }] : [])]) } };
}
async function pengingat() {
  const d = await drafted();
  if (!d.n) return 'tidak ada Drafted';
  const r = await kirim('⏰ Pengingat\n' + d.text, { reply_markup: d.reply_markup });
  if (!r.ok) throw new Error('Pengingat gagal dikirim');
  return 'terkirim';
}
module.exports = { terima, daftarkanVideo, simpanScript, pengingat };

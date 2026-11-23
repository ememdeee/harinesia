/**
 * Tambahan Apps Script buat halaman /afiliasi/ (tab "Afiliasi" di Google Sheet yang sama dengan bot Telegram).
 * File ini HANYA berisi fungsi baru, tanpa token/PIN, jadi aman ada di repo.
 *
 * Cara pasang (sekali):
 *  1. Sheet -> Extensions -> Apps Script. Tempel SELURUH isi file ini di bawah kode yang sudah ada
 *     (boleh sebagai file baru "afiliasi.gs", konstanta SHEET_ID, esc_ dll. otomatis kepakai bareng).
 *  2. Di fungsi doPost yang sudah ada, ubah dua tempat (lihat "PERUBAHAN doPost" di bawah).
 *  3. Jalankan setupAfiliasiSheet() sekali dari editor (bikin header, dropdown Status, bekukan baris atas).
 *  4. Deploy -> Manage deployments -> ikon pensil -> Version: New version -> Deploy.
 *     JANGAN bikin deployment baru: URL /exec harus tetap sama, supaya website nggak perlu diubah.
 *
 * PERUBAHAN doPost (di Apps Script yang sudah ada):
 *   a) baris pengecekan awal, tambahkan satu kondisi:
 *        if (raw.indexOf('"newsletter"') >= 0 || raw.indexOf('"kuponAdmin"') >= 0 || raw.indexOf('"survei"') >= 0
 *            || raw.indexOf('"afiliasi"') >= 0) {
 *   b) di dalam try { ... } tepat di bawah baris `if (body && body.survei) ...`:
 *        if (body && body.afiliasi) return json_(afiliasi_(body.afiliasi));
 *
 * Tab "Afiliasi": A Tanggal · B Nama · C Email · D WhatsApp · E Website · F Instagram · G TikTok · H YouTube
 *                 · I Status · J UID · K Catatan · L Link Web · M Link Produk Lynk · N Link Checkout Lynk
 *                 · O Chat WA (klik) · P Email Gmail (klik)
 * Status: "Mau daftar" (otomatis) -> "Dihubungi" -> "Aktif" -> "Nonaktif". UID & Status diisi manual.
 * Kolom L:N terisi otomatis oleh onEdit() begitu kolom UID diisi (kosong selama UID kosong).
 * Kolom O:P = rumus tombol (pola sama dengan tab Order Lynk): pesannya mengikuti Status, isinya dari tab Admin Template
 * (id afiliasi-baru / afiliasi-dihubungi / afiliasi-aktif, placeholder {nama} {email} {link_web} {link_produk} {link_checkout}).
 * Nonaktif, atau Aktif tapi UID masih kosong -> tombol kosong.
 *
 * Website mengirim {"afiliasi": {aksi: "daftar" | "cek", ...}} (tanpa secret, seperti form lain):
 *   daftar: {nama, email, wa, website?, instagram?, tiktok?, youtube?, perusahaan (jebakan bot, harus kosong)}
 *           -> {ok:true} | {ok:true, duplicate:true, status} | {ok:false, error: invalid_email|invalid_name|invalid_wa|busy}
 *   cek:    {email} -> {ok:true, ada:false} | {ok:true, ada:true, nama, status, uid?}
 *           uid hanya dikirim kalau Status = Aktif dan UID-nya angka. Nomor WA & channel TIDAK pernah dikirim balik.
 */
const AFF_TAB = 'Afiliasi';
const AFF_HEAD = ['Tanggal', 'Nama', 'Email', 'WhatsApp', 'Website', 'Instagram', 'TikTok', 'YouTube', 'Status', 'UID', 'Catatan',
  'Link Web', 'Link Produk Lynk', 'Link Checkout Lynk', 'Chat WA (klik)', 'Email Gmail (klik)'];
const AFF_STATUS = ['Mau daftar', 'Dihubungi', 'Aktif', 'Nonaktif'];
const AFF_COL = { email: 3, status: 9, uid: 10, link: 12, aksi: 15 };   // nomor kolom (A = 1); link = L:N (3 kolom), aksi = O:P (2 kolom)
// warna kolom Status: [latar, teks]
const AFF_WARNA = { 'Mau daftar': ['#fff2cc', '#7f6000'], 'Dihubungi': ['#cfe2f3', '#0b5394'], 'Aktif': ['#d9ead3', '#274e13'], 'Nonaktif': ['#f4cccc', '#990000'] };
const AFF_WEB = 'https://harinesia.id/panduan/?uid=';   // link web affiliator = ini + UID
const AFF_LYNK = 'https://lynk.id/a/';                  // link Lynk = ini + UID + "/" + AFF_PRODUK + "/checkout"
const AFF_PRODUK = 'wnmpxd248wmr';
const AFF_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function afiliasi_(d) {
  if (!d) return { ok: false, error: 'invalid' };
  if (d.aksi === 'daftar') return daftarAfiliasi_(d);
  if (d.aksi === 'cek') return cekAfiliasi_(d);
  return { ok: false, error: 'invalid' };
}

// 08123456789 / +62 812-3456-789 / 8123456789 -> 628123456789. Hasil '' kalau bukan nomor HP Indonesia yang masuk akal.
function waBersih_(v) {
  let s = String(v || '').replace(/[^\d]/g, '');
  if (s.indexOf('08') === 0) s = '62' + s.slice(1);
  else if (s.indexOf('8') === 0) s = '62' + s;
  return /^628\d{8,12}$/.test(s) ? s : '';
}
function affTeks_(v, max) {   // satu baris, dipotong, dan nggak bisa jadi rumus
  return String(v || '').replace(/\s+/g, ' ').trim().slice(0, max).replace(/^([=+\-@])/, "'$1");
}
function affHandle_(v, max) { return affTeks_(String(v || '').trim().replace(/^@+/, ''), max); }
function affEmail_(v) { return String(v || '').trim().toLowerCase().slice(0, 254); }
// batasi per menit (semua pengunjung digabung, Apps Script nggak tahu IP)
function affBatas_(nama, maks) {
  const cache = CacheService.getScriptCache(), k = nama + Math.floor(Date.now() / 60000), n = Number(cache.get(k) || 0);
  if (n >= maks) return false;
  cache.put(k, String(n + 1), 120);
  return true;
}
function affSheet_(ss) {
  const sh = ss.getSheetByName(AFF_TAB) || ss.insertSheet(AFF_TAB);
  if (sh.getLastRow() < 1) sh.appendRow(AFF_HEAD);
  return sh;
}
// {row, status, nama, uid} dari baris dengan email itu, atau null
function affCari_(sh, email) {
  const n = sh.getLastRow() - 1;
  if (n < 1) return null;
  const v = sh.getRange(2, 1, n, AFF_HEAD.length).getDisplayValues();
  for (let i = 0; i < v.length; i++) {
    if (String(v[i][AFF_COL.email - 1]).trim().toLowerCase() === email) {
      return { row: i + 2, nama: String(v[i][1]).trim(), status: String(v[i][AFF_COL.status - 1]).trim() || AFF_STATUS[0],
        uid: String(v[i][AFF_COL.uid - 1]).replace(/\D/g, '') };
    }
  }
  return null;
}

// 3 nilai (Link Web, Link Produk, Link Checkout) buat sebuah UID; kosong kalau UID kosong/tidak valid.
// Sengaja TEKS BIASA, bukan rumus. Diisi otomatis oleh onEdit() tiap kali kolom UID diedit, dan oleh setupAfiliasiSheet().
function affLink_(uid) {
  uid = String(uid || '').replace(/\D/g, '');
  if (!/^\d{6,15}$/.test(uid)) return ['', '', ''];
  const produk = AFF_LYNK + uid + '/' + AFF_PRODUK;
  return [AFF_WEB + uid, produk, produk + '/checkout'];
}
// Rumus tombol "Chat WA (klik)" & "Email Gmail (klik)" buat baris r: [chat, email]. Pesannya ikut Status, diambil dari tab
// Admin Template (afiliasi-baru / afiliasi-dihubungi / afiliasi-aktif). Nonaktif, atau Aktif tapi UID kosong -> kosong.
// Pemisah argumen ";" SENGAJA: sheet ini berlokal Indonesia (sama dengan rumus di tab Order Lynk). Rumus berkoma jadi #ERROR!.
// Emoji dibuang dari teks WA (wa.me mengubahnya jadi "?"), tapi tetap ada di email.
function affAksi_(r) {
  const s = '$I' + r;
  const id = 'IF(' + s + '="Aktif";"afiliasi-aktif";IF(' + s + '="Dihubungi";"afiliasi-dihubungi";IF(' + s + '="Mau daftar";"afiliasi-baru";"")))';
  const kosong = 'AND(' + s + '="Aktif";$J' + r + '="")';
  let isi = "INDEX('Admin Template'!$D:$D;MATCH(" + id + ";'Admin Template'!$A:$A;0))";
  [['{nama}', 'IFERROR(REGEXEXTRACT(TRIM($B' + r + ');"^\\S+");$B' + r + ')'], ['{email}', '$C' + r],
   ['{link_web}', '$L' + r], ['{link_produk}', '$M' + r], ['{link_checkout}', '$N' + r]
  ].forEach(function (p) { isi = 'SUBSTITUTE(' + isi + ';"' + p[0] + '";' + p[1] + ')'; });
  const chat = '=IF(OR($D' + r + '="";' + id + '="";' + kosong + ');"";IFERROR(HYPERLINK("https://wa.me/"&$D' + r + '&"?text="&ENCODEURL(' +
    'REGEXREPLACE(REGEXREPLACE(SUBSTITUTE(' + isi + ';"😊";":)");"[\\x{1F300}-\\x{1FAFF}\\x{2600}-\\x{27BF}\\x{FE0F}]";"");" {2,}";" "));"💬 Chat WA");""))';
  const email = '=IF(OR($C' + r + '="";' + id + '="";' + kosong + ');"";IFERROR(HYPERLINK("https://mail.google.com/mail/?view=cm&fs=1&to="&$C' + r +
    '&"&su="&ENCODEURL(IF(' + s + '="Aktif";"Akun afiliasi Harinesia Motion kamu sudah aktif";IF(' + s + '="Dihubungi";"Soal pendaftaran afiliasi Harinesia Motion";"Pendaftaran afiliasi Harinesia Motion")))' +
    '&"&body="&ENCODEURL(' + isi + ');"✉️ Email Gmail");""))';
  return [chat, email];
}
// Simple trigger (jalan sendiri, tanpa dipasang): kolom UID di tab Afiliasi diedit/ditempel -> kolom link ikut terisi.
function onEdit(e) {
  if (!e || !e.range) return;
  const sh = e.range.getSheet();
  if (sh.getName() !== AFF_TAB || AFF_COL.uid < e.range.getColumn() || AFF_COL.uid > e.range.getLastColumn()) return;
  const r1 = Math.max(2, e.range.getRow()), r2 = e.range.getLastRow();
  if (r2 < r1) return;
  const uids = sh.getRange(r1, AFF_COL.uid, r2 - r1 + 1, 1).getDisplayValues();
  sh.getRange(r1, AFF_COL.link, uids.length, 3).setValues(uids.map(function (u) { return affLink_(u[0]); }));
}

function daftarAfiliasi_(d) {
  if (d.perusahaan) return { ok: true };   // bot ngisi kolom jebakan: pura-pura berhasil, nggak disimpan
  const email = affEmail_(d.email), nama = affTeks_(d.nama, 100), wa = waBersih_(d.wa);
  if (!AFF_EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email' };
  if (!nama) return { ok: false, error: 'invalid_name' };
  if (!wa) return { ok: false, error: 'invalid_wa' };
  if (!affBatas_('affdaftar', 30)) return { ok: false, error: 'busy' };   // maks. 30 pendaftaran per menit
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const ss = SpreadsheetApp.openById(SHEET_ID), sh = affSheet_(ss);
    const ada = affCari_(sh, email);
    if (ada) return { ok: true, duplicate: true, status: ada.status };   // jangan timpa data yang sudah ada
    const r = sh.getLastRow() + 1;
    sh.appendRow([
      Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm:ss'),
      nama, email, "'" + wa,
      affTeks_(d.website, 200), affHandle_(d.instagram, 100), affHandle_(d.tiktok, 100), affTeks_(d.youtube, 200),
      AFF_STATUS[0], '', '', '', '', '', '', ''
    ]);
    sh.getRange(r, AFF_COL.aksi, 1, 2).setFormulas([affAksi_(r)]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function cekAfiliasi_(d) {
  const email = affEmail_(d.email);
  if (!AFF_EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email' };
  if (!affBatas_('affcek', 20)) return { ok: false, error: 'busy' };   // maks. 20 pengecekan per menit
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(AFF_TAB);
  const a = sh ? affCari_(sh, email) : null;
  if (!a) return { ok: true, ada: false };
  const aktif = a.status.toLowerCase() === 'aktif' && /^\d{6,15}$/.test(a.uid);
  const out = { ok: true, ada: true, nama: a.nama, status: a.status };
  if (aktif) out.uid = a.uid;   // cuma nama, status, UID. WA & channel nggak ikut.
  return out;
}

// Jalankan dari editor Apps Script (sekali, dan lagi tiap kali bagian ini berubah). Aman diulang:
// header, dropdown Status, warna Status, dan kolom link di SEMUA baris (memperbaiki #ERROR! di baris lama).
function setupAfiliasiSheet() {
  const ss = SpreadsheetApp.openById(SHEET_ID), sh = affSheet_(ss);
  sh.getRange(1, 1, 1, AFF_HEAD.length).setValues([AFF_HEAD]).setFontWeight('bold');
  sh.setFrozenRows(1);
  const baris = Math.max(1, sh.getMaxRows() - 1);
  const rngStatus = sh.getRange(2, AFF_COL.status, baris, 1);
  rngStatus.setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(AFF_STATUS, true).setAllowInvalid(false).build());
  // warna: per status (kolom I), dan tombol Chat WA (hijau) / Email Gmail (biru) kalau selnya terisi.
  // Aturan lama di kolom-kolom itu diganti, aturan di kolom lain dibiarkan. Rumus aturan "=LEN(O2)>0" tanpa pemisah argumen, jadi aman di locale mana pun.
  const kolomAturan = [AFF_COL.status, AFF_COL.aksi, AFF_COL.aksi + 1];
  const rules = sh.getConditionalFormatRules().filter(function (r) {
    return !r.getRanges().some(function (g) {
      return kolomAturan.some(function (c) { return g.getColumn() <= c && g.getLastColumn() >= c; });
    });
  });
  Object.keys(AFF_WARNA).forEach(function (k) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(k)
      .setBackground(AFF_WARNA[k][0]).setFontColor(AFF_WARNA[k][1]).setBold(true).setRanges([rngStatus]).build());
  });
  [['O', '#c6edcc', '#0c7233', AFF_COL.aksi], ['P', '#cce0f7', '#194cb2', AFF_COL.aksi + 1]].forEach(function (a) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied('=LEN(' + a[0] + '2)>0')
      .setBackground(a[1]).setFontColor(a[2]).setBold(true).setRanges([sh.getRange(2, a[3], baris, 1)]).build());
  });
  sh.setConditionalFormatRules(rules);
  // isi ulang kolom link (L:N) dari UID dan tombol (O:P) di baris yang sudah ada, sekaligus menimpa rumus lama yang #ERROR!
  const n = sh.getLastRow() - 1;
  if (n > 0) {
    const uids = sh.getRange(2, AFF_COL.uid, n, 1).getDisplayValues();
    sh.getRange(2, AFF_COL.link, n, 3).setValues(uids.map(function (u) { return affLink_(u[0]); }));
    const aksi = [];
    for (let r = 2; r <= n + 1; r++) aksi.push(affAksi_(r));
    sh.getRange(2, AFF_COL.aksi, n, 2).setFormulas(aksi);
  }
  // kolom link & tombol dipotong satu baris biar baris nggak melar
  sh.getRange(2, AFF_COL.link, baris, 5).setWrapStrategy(SpreadsheetApp.WrapStrategy.CLIP).setVerticalAlignment('top');
  sh.setColumnWidth(AFF_COL.aksi, 130); sh.setColumnWidth(AFF_COL.aksi + 1, 150);
  Logger.log('OK: tab "' + AFF_TAB + '" siap (' + AFF_HEAD.length + ' kolom, dropdown + warna Status, link & tombol di ' + Math.max(n, 0) + ' baris).');
}

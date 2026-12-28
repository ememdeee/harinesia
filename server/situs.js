// Formulir di situs: newsletter/kupon, halaman /buat-kupon/, survei, dan /afiliasi/. Datanya tetap di Google Sheet.
const { env, sama, waktu, batas, aman } = require('./umum');
const { ambil, tulis, tambah, data, simpanData } = require('./sheets');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const rapiEmail = (v) => String(v || '').trim().toLowerCase().slice(0, 254);
const jagaRumus = (s) => s.replace(/^([=+\-@])/, "'$1");

async function situs(b) {
  if (b.newsletter) return newsletter(b.newsletter);
  if (b.kuponAdmin) return kuponAdmin(b.kuponAdmin);
  if (b.survei) return survei(b.survei);
  if (b.afiliasi) return afiliasi(b.afiliasi);
  return { ok: false, error: 'invalid' };
}

// ---- Newsletter: {name, email, source?, kupon?, website?}. "website" = jebakan bot, harus kosong. ----
// Jawabannya {ok, kupon}: kode aktif dari tab Kupon; "kupon" dari situs cuma cadangan kalau tab itu kosong.
const KODE_RE = /^[A-Z0-9][A-Z0-9-]{0,39}$/;
function rapiKode(v) { const k = String(v || '').trim().toUpperCase(); return KODE_RE.test(k) ? k : ''; }
async function newsletter(d) {
  if (d.website) return { ok: true };
  const email = rapiEmail(d.email);
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email' };
  if (!batas('newsletter', 30)) return { ok: false, error: 'busy' };
  const [aktif, emails] = await Promise.all([kuponAktif(), ambil('Newsletter', 'C2:C')]);
  const kupon = aktif ? aktif.kode : rapiKode(d.kupon);
  if (emails.some((r) => String(r[0] || '').trim().toLowerCase() === email)) return { ok: true, duplicate: true, kupon };
  await tambah('Newsletter', [waktu(true), aman(d.name, 100), jagaRumus(email), aman(d.source, 100), kupon ? "'" + kupon : '']);
  return { ok: true, kupon };
}

// ---- Kupon aktif = baris TERAKHIR yang kodenya valid di tab Kupon (A Tanggal · B Kode · C Sumber) ----
async function kuponAktif() {
  const v = await ambil('Kupon', 'A2:B');
  for (let i = v.length - 1; i >= 0; i--) { const kode = rapiKode(v[i][1]); if (kode) return { kode, sejak: v[i][0] || '' }; }
  return null;
}
// {pin, kode?}: dengan kode = jadikan aktif. Maksimal 10 PIN salah per 10 menit (dicatat di tab Bot Data).
async function kuponAdmin(d) {
  const pin = env('KUPON_PIN');
  if (pin.length < 8) return { ok: false, error: 'no_pin' };
  const jendela = String(Math.floor(Date.now() / 600000)), [j, n] = String((await data())['pin-salah'] || '').split(':');
  const salah = j === jendela ? Number(n) || 0 : 0;
  if (salah >= 10) return { ok: false, error: 'busy' };
  if (!sama(d.pin, pin)) { await simpanData('pin-salah', jendela + ':' + (salah + 1)); return { ok: false, error: 'wrong_pin' }; }
  if (d.kode !== undefined) {
    const kode = rapiKode(d.kode);
    if (!kode) return { ok: false, error: 'invalid_code' };
    await tambah('Kupon', [waktu(true), "'" + kode, 'halaman /buat-kupon/']);
  }
  const a = await kuponAktif();
  return { ok: true, kode: a ? a.kode : '', sejak: a ? a.sejak : '' };
}

// ---- Survei "kenapa belum beli": anonim, tanpa nama atau email ----
async function survei(d) {
  const alasan = aman(d.alasan, 60);
  if (!alasan) return { ok: false, error: 'invalid' };
  if (!batas('survei', 30)) return { ok: false, error: 'busy' };
  await tambah('Survei', [waktu(true), alasan, aman(d.teks, 300), aman(d.sumber, 30), aman(d.momen, 30), aman(d.halaman, 60)]);
  return { ok: true };
}

// ---- Afiliasi: {aksi: "daftar" | "cek", ...} ----
// Tab Afiliasi: A Tanggal · B Nama · C Email · D WhatsApp · E Website · F Instagram · G TikTok · H YouTube · I Status · J UID · K Catatan
// · L Link Web · M Link Produk Lynk · N Link Checkout Lynk · O Chat WA (klik) · P Email Gmail (klik). Status & UID diisi manual.
const AFF = 'Afiliasi';
const AFF_WEB = 'https://harinesia.id/panduan/?uid=', AFF_LYNK = 'https://lynk.id/a/', AFF_PRODUK = 'wnmpxd248wmr';
async function afiliasi(d) {
  if (d.aksi === 'daftar') return daftarAfiliasi(d);
  if (d.aksi === 'cek') return cekAfiliasi(d);
  return { ok: false, error: 'invalid' };
}
// 08123456789 / +62 812-3456-789 / 8123456789 -> 628123456789. '' kalau bukan nomor HP Indonesia yang masuk akal.
function rapiWa(v) {
  let s = String(v || '').replace(/\D/g, '');
  if (s.startsWith('08')) s = '62' + s.slice(1);
  else if (s.startsWith('8')) s = '62' + s;
  return /^628\d{8,12}$/.test(s) ? s : '';
}
const handle = (v, max) => aman(String(v || '').trim().replace(/^@+/, ''), max);
async function cariAfiliasi(email) {
  const v = (await ambil(AFF, 'A2:J')).find((r) => String(r[2] || '').trim().toLowerCase() === email);
  return v ? { nama: String(v[1] || '').trim(), status: String(v[8] || '').trim() || 'Mau daftar', uid: String(v[9] || '').replace(/\D/g, '') } : null;
}
// Rumus kolom L:N untuk baris r: link muncul sendiri begitu UID diisi (dulu dikerjakan onEdit di Apps Script).
// Pemisah argumen ";" SENGAJA: sheet ini berlokal Indonesia, rumus berkoma jadi #ERROR!.
function rumusLink(r) {
  const uid = 'TO_TEXT($J' + r + ')', kalau = (isi) => '=IF(REGEXMATCH(' + uid + ';"^\\d{6,15}$");' + isi + ';"")';
  const produk = '"' + AFF_LYNK + '"&' + uid + '&"/' + AFF_PRODUK;
  return [kalau('"' + AFF_WEB + '"&' + uid), kalau(produk + '"'), kalau(produk + '/checkout"')];
}
// Rumus tombol "Chat WA (klik)" & "Email Gmail (klik)": pesannya ikut Status, dari tab Admin Template
// (afiliasi-baru / afiliasi-dihubungi / afiliasi-aktif). Nonaktif, atau Aktif tapi UID kosong -> kosong. Emoji dibuang dari teks WA (wa.me merusaknya).
function rumusAksi(r) {
  const s = '$I' + r;
  const id = 'IF(' + s + '="Aktif";"afiliasi-aktif";IF(' + s + '="Dihubungi";"afiliasi-dihubungi";IF(' + s + '="Mau daftar";"afiliasi-baru";"")))';
  const kosong = 'AND(' + s + '="Aktif";$J' + r + '="")';
  let isi = "INDEX('Admin Template'!$D:$D;MATCH(" + id + ";'Admin Template'!$A:$A;0))";
  [['{nama}', 'IFERROR(REGEXEXTRACT(TRIM($B' + r + ');"^\\S+");$B' + r + ')'], ['{email}', '$C' + r],
   ['{link_web}', '$L' + r], ['{link_produk}', '$M' + r], ['{link_checkout}', '$N' + r]
  ].forEach((p) => { isi = 'SUBSTITUTE(' + isi + ';"' + p[0] + '";' + p[1] + ')'; });
  const chat = '=IF(OR($D' + r + '="";' + id + '="";' + kosong + ');"";IFERROR(HYPERLINK("https://wa.me/"&$D' + r + '&"?text="&ENCODEURL(' +
    'REGEXREPLACE(REGEXREPLACE(SUBSTITUTE(' + isi + ';"😊";":)");"[\\x{1F300}-\\x{1FAFF}\\x{2600}-\\x{27BF}\\x{FE0F}]";"");" {2,}";" "));"💬 Chat WA");""))';
  const email = '=IF(OR($C' + r + '="";' + id + '="";' + kosong + ');"";IFERROR(HYPERLINK("https://mail.google.com/mail/?view=cm&fs=1&to="&$C' + r +
    '&"&su="&ENCODEURL(IF(' + s + '="Aktif";"Akun afiliasi Harinesia Motion kamu sudah aktif";IF(' + s + '="Dihubungi";"Soal pendaftaran afiliasi Harinesia Motion";"Pendaftaran afiliasi Harinesia Motion")))' +
    '&"&body="&ENCODEURL(' + isi + ');"✉️ Email Gmail");""))';
  return [chat, email];
}
async function daftarAfiliasi(d) {
  if (d.perusahaan) return { ok: true };   // jebakan bot terisi: pura-pura berhasil
  const email = rapiEmail(d.email), nama = aman(d.nama, 100), wa = rapiWa(d.wa);
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email' };
  if (!nama) return { ok: false, error: 'invalid_name' };
  if (!wa) return { ok: false, error: 'invalid_wa' };
  if (!batas('affdaftar', 30)) return { ok: false, error: 'busy' };
  const ada = await cariAfiliasi(email);
  if (ada) return { ok: true, duplicate: true, status: ada.status };
  const r = await tambah(AFF, [waktu(true), nama, jagaRumus(email), "'" + wa, aman(d.website, 200), handle(d.instagram, 100), handle(d.tiktok, 100),
    aman(d.youtube, 200), 'Mau daftar']);
  await tulis(AFF, 'L' + r + ':P' + r, [[...rumusLink(r), ...rumusAksi(r)]]);
  return { ok: true };
}
async function cekAfiliasi(d) {   // hanya nama, status, dan UID (kalau Aktif). WA & channel tidak pernah dikirim balik.
  const email = rapiEmail(d.email);
  if (!EMAIL_RE.test(email)) return { ok: false, error: 'invalid_email' };
  if (!batas('affcek', 20)) return { ok: false, error: 'busy' };
  const a = await cariAfiliasi(email);
  if (!a) return { ok: true, ada: false };
  const out = { ok: true, ada: true, nama: a.nama, status: a.status };
  if (a.status.toLowerCase() === 'aktif' && /^\d{6,15}$/.test(a.uid)) out.uid = a.uid;
  return out;
}

module.exports = { situs, rumusLink };

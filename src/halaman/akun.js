// Halaman pembeli (gaya situs): masuk, lupa, buat-password, berhenti-email, dashboard (Beranda), panduan, baca (langkah 0), video, beres, unduhan, bantuan, profil. Teksnya di data/akun.json.
// HTML ini publik, jadi isi paket TIDAK boleh ditulis di sini: assets/js/akun.js mengambilnya dari /api/akun sesudah login.
// Tanpa Umami dan GTM, dan tidak diindeks Google.
const { esc, html, polos } = require("../teks");
const B = require("../bagian");

const garis = (d, w = 2.2) => `<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const IKON = {
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  silang: garis('<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>', 3.2),
  rumah: garis('<path d="M4 11l8-7 8 7v8.500h-5.500v-5h-5v5H4z"/>', 2.4),
  tanya: garis('<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.3-1 .8-1 1.600M12 16.500v.1"/>', 2.4),
  cek: garis('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3.4),
  salin: garis('<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15h-.5A1.5 1.5 0 0 1 3 13.500v-9A1.500 1.500 0 0 1 4.500 3h9A1.500 1.500 0 0 1 15 4.500V5"/>'),
  unduh: garis('<path d="M12 4v11M7 10.500l5 5 5-5M5 20h14"/>', 2.6),
  turun: garis('<path d="M6 9.500l6 6 6-6"/>', 2.6),
  kanan: garis('<path d="M9 6l6 6-6 6"/>', 2.6),
  kiri: garis('<path d="M15 6l-6 6 6 6"/>', 2.6),
  berkas: garis('<path d="M7 3h7l5 5v11.500a1.500 1.500 0 0 1-1.500 1.500h-10.500A1.500 1.500 0 0 1 5.500 19.500v-15A1.500 1.500 0 0 1 7 3zM14 3v5h5M9 13h6M9 17h6"/>'),
  mata: garis('<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="3"/>'),
  surat: garis('<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M3.500 7l8.500 6 8.500-6"/>'),
  laptop: garis('<rect x="5" y="5" width="14" height="10" rx="1.500"/><path d="M2.500 19h19"/>'),
  awas: garis('<path d="M12 3.500L2.500 20h19zM12 10v4.500M12 17.300v.1"/>'),
  putar: garis('<path d="M12 3a9 9 0 1 1-8.500 6"/>', 3),
  wa: '<path fill="#1fbf5f" d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2z"/><path fill="#fff" d="M8.600 7.200c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .6.5l.8 1.900c.1.2.1.4 0 .6l-.4.6c-.1.2-.3.3-.1.6.5.9 1.200 1.600 2 2.100.3.2.5.1.6 0l.7-.8c.2-.2.4-.2.6-.1l1.800.9c.3.1.4.2.4.4 0 .5-.2 1.400-1 1.800-.7.4-1.600.4-2.600 0a10 10 0 0 1-4.600-4.300c-.7-1.300-.6-2.500-.1-3.800z"/>',
};
const SPRITE = `<svg width="0" height="0" class="visually-hidden" aria-hidden="true" focusable="false">
  <symbol id="i-topeng" viewBox="0 0 64 32"><path d="M12 13C7 10 4 11 1.500 8M12 19c-5 1-7 4-10.500 4" fill="none" stroke="#e75562" stroke-width="3.500" stroke-linecap="round"/><rect x="10" y="4.500" width="52" height="23" rx="11.500" fill="#e75562" stroke="#0f1a30" stroke-width="3"/><circle cx="26" cy="16" r="7.500" fill="#fff" stroke="#0f1a30" stroke-width="2.500"/><circle cx="46" cy="16" r="7.500" fill="#fff" stroke="#0f1a30" stroke-width="2.500"/><path d="M22.300 17.600q3.700-4.400 7.400 0M42.300 17.600q3.700-4.400 7.400 0" fill="none" stroke="#0f1a30" stroke-width="2.400" stroke-linecap="round"/></symbol>
${Object.entries(IKON).map(([k, v]) => `  <symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join("\n")}
</svg>`;
const ik = (n, k = "") => `<svg class="ik${k ? " " + k : ""}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// maskot yang sama, tapi mulutnya cemberut
const sedih = (kelas) => B.maskot(kelas).replace(/<ellipse cx="76" cy="97"[^>]*\/><ellipse cx="76" cy="102"[^>]*\/>/, '<path d="M66 102q10-9 20 0" fill="none" stroke="#0f1a30" stroke-width="5" stroke-linecap="round"/>');

// Gambar kecil di tiap langkah update skill
const GAMBAR_UPDATE = [
  '<rect x="46" y="16" width="74" height="78" rx="10" fill="#fff"/><path d="M60 36h46M60 50h46M60 64h28"/><rect x="82" y="58" width="66" height="34" rx="11" fill="#ffc93c"/><path d="M96 75l7 7 14-15"/>',
  '<rect x="26" y="14" width="128" height="82" rx="11" fill="#fff"/><path d="M26 32h128"/><path d="M37 23h.1M47 23h.1M57 23h.1"/><rect x="66" y="42" width="78" height="22" rx="9" fill="#ffc93c"/><path d="M77 53h42"/><rect x="36" y="74" width="108" height="13" rx="6" fill="#e8eef5"/>',
  '<rect x="26" y="14" width="128" height="82" rx="11" fill="#fff"/><path d="M26 32h128"/><path d="M37 23h.1M47 23h.1M57 23h.1"/><circle cx="90" cy="64" r="22" fill="#bfeccd"/><path d="M79 65l8 8 15-17"/>',
].map((x) => `<svg class="update-gambar" viewBox="0 0 180 108" aria-hidden="true"><g fill="none" stroke="#0f1a30" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round">${x}</g></svg>`);

module.exports = function akun(ctx) {
  const d = ctx.data, h = (s) => html(s, ctx), hal = ctx.halaman, t = d[{ "buat-password": "buat", "berhenti-email": "berhenti" }[hal] || hal];
  const wa = (isi, kelas = "akun-bantu") => `<a class="${kelas}" href="${esc(d.waLink)}" target="_blank" rel="noopener">${ik("wa")}${isi}</a>`;
  const medan = (nama, label, o = {}) => `<div class="medan">
            <label for="${nama}">${label}</label>
            <span class="medan-isi"><input id="${nama}" name="${nama}"${o.mata ? ' class="ada-mata"' : ""} type="${o.jenis || "password"}" autocomplete="${o.auto}"${o.contoh ? ` placeholder="${o.contoh}"` : ""}${o.jenis === "email" ? ' inputmode="email" autocapitalize="none" spellcheck="false" maxlength="254"' : ' maxlength="200"'}${o.kunci ? " readonly" : " required"}${o.bantu ? ` aria-describedby="bantu-${nama}"` : ""}>${o.mata ? `<button class="mata" type="button" data-mata aria-label="Lihat password" aria-pressed="false">${ik("mata")}</button>` : ""}</span>${o.bantu ? `
            <small id="bantu-${nama}">${o.bantu}</small>` : ""}
          </div>`;
  const kirim = (label) => `<button class="btn btn--buy btn--lg btn--block" type="submit">${label}</button>`;
  const PESAN = '<div class="akun-pesan" role="alert" data-pesan hidden></div>';
  // kartu login dengan maskot mengintip di atasnya
  const pintu = (o) => `<section class="pintu"${o.id ? ` data-layar="${o.id}"` : ""}${o.sembunyi ? " hidden" : ""}>
      <div class="pintu-maskot">${o.sedih ? sedih("pintu-muka is-sedih") : B.maskot("pintu-muka")}<p class="pintu-kata">${h(o.kata)}</p></div>
      <div class="kartu pintu-kartu">
        <h1 tabindex="-1">${h(o.judul)}</h1>${o.sub ? `
        <p class="redup">${o.sub}</p>` : ""}
        ${o.isi}
      </div>
      ${o.bawah || ""}
    </section>`;
  const taut = (href, isi) => `<p class="tengah"><a class="taut" href="${href}">${isi}</a></p>`;
  const blokir = pintu({ id: "blokir", sembunyi: 1, sedih: 1, kata: d.blokir.kata, judul: d.blokir.judul, sub: h(d.blokir.sub), isi: `${wa("Chat WhatsApp", "btn btn--lg btn--block")}
        ${taut("/masuk/", "Pakai email lain")}` });
  const bantuan = wa("Butuh bantuan? Chat WhatsApp");

  const kepala = (n, s = "") => `<div class="judul-bagian"><h2>${h(n)}</h2>${s ? `<p class="redup">${h(s)}</p>` : ""}</div>`;
  const muat = `<div class="akun-muat" data-layar="muat"><p role="status">${ik("putar", "putar")}Lagi nyiapin isi paketmu…</p><i></i><i></i><i class="besar"></i><i></i><i></i></div>`;
  const gagal = `<section class="akun-gagal" data-layar="gagal" hidden>${sedih("pintu-muka is-sedih")}<h1 tabindex="-1">${h(d.gagal.judul)}</h1><p class="redup">${h(d.gagal.sub)}</p><button class="btn btn--buy btn--lg" type="button" data-ulang>Coba lagi</button>${wa("Masih gagal? Chat WhatsApp")}</section>`;
  // potongan yang dipakai beberapa halaman dashboard; angkanya diisi assets/js/akun.js
  const maju = '<div class="maju"><div class="maju-bar" aria-hidden="true" data-bar></div><p data-kemajuan></p></div>';
  const tahap = `<div class="kepala-langkah"><a class="balik" href="/dashboard/panduan/">${ik("kiri")}Semua langkah</a><nav class="tahap" aria-label="Langkah" data-tahap></nav></div>`;
  const poin = (daftar, ikon) => `<ul class="poin">${daftar.map((x) => `<li>${ik(ikon)}<span>${h(x)}</span></li>`).join("")}</ul>`;
  const ubin = (href, ikon, judul, sub, warna = "", lain = "") => `<a class="kartu ubin" href="${href}"${lain}><span class="ubin-ikon${warna ? " ubin-ikon--" + warna : ""}">${ik(ikon)}</span><span class="teks-dua"><b>${h(judul)}</b><span>${h(sub)}</span></span>${ik("kanan")}</a>`;
  // kaki = isi bar tombol yang menempel di bawah layar (halaman langkah saja)
  const dalam = (isi, kelas = "", kaki = "") => `<main id="isi-halaman" class="wrap akun${kelas ? " " + kelas : ""}">
  ${muat}
  ${gagal}
  <div data-layar="blokir" hidden>${blokir.replace(' data-layar="blokir" hidden', "")}</div>
  <div data-layar="isi" hidden>
${isi}
  </div>
</main>${kaki ? `
<div class="kaki" data-layar="isi" hidden><div class="wrap">${kaki}</div></div>` : ""}`;
  const luar = (isi) => `<main id="isi-halaman" class="akun-luar">
    ${isi}
</main>`;

  const promptUpdate = (label, kelas = "") => `<button class="btn btn--block${kelas}" type="button" data-prompt>${ik("salin")}<span>${h(label)}</span></button>`;
  const caraUpdate = (u) => `<section class="blok update" id="update-skill">
      <div class="judul-bagian"><h2>${h(u.judul)}</h2><p class="redup"><b>${h(u.versi)}: <span data-versi></span>.</b> <span data-baru></span></p></div>
      <p class="hp-saja akun-info">${ik("laptop")}<span>${h(u.laptop)}</span></p>
      <ol class="update-langkah">${u.langkah.map(([j, s], i) => `<li class="kartu">${GAMBAR_UPDATE[i]}<h3><span class="nomor" aria-hidden="true">${i + 1}</span>${h(j)}</h3><p>${h(s)}</p>${i ? "" : promptUpdate(u.tombol, " btn--kuning")}</li>`).join("")}</ol>
      <div class="lipat"><details><summary><span>${h(u.zip)}</span>${ik("turun")}</summary><div class="lipat-isi"><ol>${u.caraZip.map((x) => `<li>${h(x)}</li>`).join("")}</ol><a class="btn btn--kecil" href="/api/unduh?f=zip">${ik("unduh")}<span>Unduh zip · <span data-ukuran></span></span></a></div></details></div>
      <div class="kartu"><h3>${h(u.judulLama)}</h3>
        <div class="versi-dua"><div class="versi versi--lama"><b>${h(u.lama[0])}</b><span>${h(u.lama[1])}</span><em>${h(u.lama[2])}</em></div>${ik("kanan")}<div class="versi versi--baru"><b>${h(u.baru[0])}</b><span>${h(u.baru[1])} <span data-versi></span></span><em>${h(u.baru[2])}</em></div></div>
        ${poin(u.catatan, "cek")}
      </div>
    </section>`;

  const HAL = {
    masuk: () => luar(`${pintu({ id: "form", kata: t.kata, judul: t.judul, isi: `<form data-form="masuk" novalidate>
          ${PESAN}
          ${medan("email", "Email", { jenis: "email", auto: "username", contoh: "nama@email.com", bantu: "Email yang kamu pakai waktu beli" })}
          ${medan("sandi", "Password", { auto: "current-password", mata: 1, contoh: "Password kamu" })}
          ${kirim(t.tombol)}
          <a class="btn btn--kuning btn--lg btn--block" href="/lupa/" data-bikin hidden>Bikin password baru</a>
        </form>
        ${taut("/lupa/", h(t.lupa))}`, bawah: bantuan })}
    ${blokir}`),
    lupa: () => luar(`${pintu({ id: "form", kata: t.kata, judul: t.judul, sub: h(t.sub), isi: `<form data-form="lupa" novalidate>
          ${PESAN}
          ${medan("email", "Email waktu beli", { jenis: "email", auto: "email", contoh: "nama@email.com" })}
          ${kirim(t.tombol)}
        </form>
        ${taut("/masuk/", h(t.balik))}` })}
    ${pintu({ id: "terkirim", sembunyi: 1, kata: t.kataTerkirim, judul: t.judulTerkirim, sub: "Kalau <b data-email></b> terdaftar, link-nya udah dikirim. Berlaku 60 menit.", isi: `<p class="akun-info">${ik("surat")}<span>${h(t.spam)}</span></p>
        ${PESAN}
        <button class="btn btn--lg btn--block" type="button" data-kirim-ulang disabled></button>
        ${wa("Tanya lewat WhatsApp", "btn btn--lg btn--block")}
        ${taut("/lupa/", "Emailnya salah? Ganti")}` })}`),
    "buat-password": () => luar(`<p class="akun-tunggu" role="status" data-layar="muat">${ik("putar", "putar")}Lagi ngecek link-mu…</p>
    ${pintu({ id: "form", sembunyi: 1, kata: t.kata, judul: t.judul, sub: h(t.sub), isi: `<form data-form="buat" novalidate>
          ${PESAN}
          ${medan("email", "Email login", { jenis: "email", auto: "username", kunci: 1 })}
          ${medan("sandi", "Password baru", { auto: "new-password", mata: 1, contoh: "Minimal 8 karakter" })}
          ${medan("ulang", "Ulangi password", { auto: "new-password", contoh: "Ketik sekali lagi" })}
          <ul class="syarat"><li data-syarat="panjang">${ik("cek")}Minimal 8 karakter</li><li data-syarat="sama">${ik("cek")}Dua-duanya sama</li></ul>
          ${kirim(t.tombol)}
        </form>`, bawah: bantuan })}
    ${pintu({ id: "habis", sembunyi: 1, sedih: 1, kata: t.kataHabis, judul: t.judulHabis, sub: h(t.subHabis), isi: `<a class="btn btn--buy btn--lg btn--block" href="/lupa/">Minta link baru</a>
        ${taut("/masuk/", "Udah punya password? Masuk")}`, bawah: bantuan })}
    ${pintu({ id: "gagal", sembunyi: 1, sedih: 1, kata: "Hmm.", judul: "Belum bisa dicek", sub: h(d.pesan.putus), isi: `<button class="btn btn--buy btn--lg btn--block" type="button" data-ulang>Coba lagi</button>`, bawah: bantuan })}
    ${blokir}`),
    "berhenti-email": () => luar(`${pintu({ id: "form", kata: t.kata, judul: t.judul, sub: h(t.sub), isi: `<form data-form="berhenti" novalidate>
          ${PESAN}
          ${kirim(t.tombol)}
        </form>` })}
    ${pintu({ id: "beres", sembunyi: 1, kata: t.kataBeres, judul: t.judulBeres, sub: h(t.subBeres).replace("(email)", "<b data-email></b>"), isi: `<p class="akun-info">${ik("cek")}<span>${h(t.tetap)}</span></p>
        ${taut("/dashboard/", "Ke dashboard")}`, bawah: wa("Berubah pikiran? Chat WhatsApp") })}
    ${pintu({ id: "habis", sembunyi: 1, sedih: 1, kata: t.kataHabis, judul: t.judulHabis, sub: h(t.subHabis), isi: wa("Chat WhatsApp", "btn btn--lg btn--block") })}`),
    dashboard: () => dalam(`    <section class="sapa">${B.maskot("sapa-muka")}<div><h1 data-sapa></h1><p class="redup">${h(t.sub)}</p></div></section>
    <section class="blok">${kepala(t.punya)}
      <article class="kartu produk">
        <div class="produk-seni" aria-hidden="true">${["lubang-hitam", "tidur", "uang"].map((n) => `<img src="/assets/img/v-${n}-360.webp" width="360" height="640" alt="">`).join("")}</div>
        <div class="produk-isi">
          <p class="tag tag--ink">${h(t.produk.jenis)}</p>
          <div><h3>${h(t.produk.nama)}</h3><p class="redup">${h(t.produk.sub)}</p></div>
          ${maju}
          <a class="btn btn--buy btn--lg" href="/dashboard/panduan/"><span data-tombol></span>${ik("kanan")}</a>
        </div>
      </article>
    </section>
    <div class="dua">
      <section class="kartu kartu--kuning"><p class="tag tag--ink">${h(t.kabar)}</p><h2>${h(t.judulKabar)} <span data-versi></span></h2><p data-baru></p><a class="taut-panah" href="/dashboard/bantuan/#update-skill">${h(t.tautKabar)}${ik("kanan")}</a></section>
      <div class="ubin-dua">${ubin("/dashboard/unduhan/", "unduh", t.unduhan, t.subUnduhan)}${ubin("/dashboard/bantuan/", "tanya", t.bantuan, t.subBantuan, "hijau")}</div>
    </div>`),
    panduan: () => dalam(`    <div class="kepala-langkah"><a class="balik" href="/dashboard/">${ik("kiri")}Beranda</a><h1>${h(t.judul)}</h1><p class="redup">${h(t.sub)}</p>${maju}</div>
    <section class="kartu kartu--hijau" data-beres hidden><h2>${h(t.beres)}</h2><p>${h(t.subBeres)}</p><a class="btn btn--buy btn--lg" href="/dashboard/beres/">${h(t.tombolBeres)}${ik("kanan")}</a></section>
    <ol class="jalur" data-jalur></ol>
    <template data-muka>${B.maskot("jalur-muka")}</template>`, "sempit"),
    baca: () => dalam(`    ${tahap}
    <div class="kepala-langkah"><h1>${h(t.judul)}</h1><p class="redup">${h(t.sub)}</p></div>
    <section class="blok">${kepala(t.butuh)}
      <div class="butuh">
        <label class="siap"><input type="checkbox"><span><b>${h(t.laptop[0])}</b>${h(t.laptop[1])}</span></label>
        ${t.nanti.map(([kapan, nama, ket]) => `<div class="siap siap--nanti"><em>${h(kapan)}</em><span><b>${h(nama)}</b>${h(ket)}</span></div>`).join("\n        ")}
      </div>
      <p class="catatan-biaya">${h(t.biaya)}</p>
    </section>
    <section class="blok">${kepala(t.aturan)}
      <div class="dua"><div class="kartu kartu--hijau"><h3>${h(t.judulBoleh)}</h3>${poin(t.boleh, "cek")}</div><div class="kartu kartu--merah"><h3>${h(t.judulLarang)}</h3>${poin(t.larang, "silang")}</div></div>
      <p><a class="taut" href="/syarat/#:~:text=Lisensi%20pemakaian" target="_blank" rel="noopener">${h(t.lisensi)}</a></p>
    </section>
    <section class="blok">${kepala(t.kaget)}<div class="kartu">${poin(t.tahu, "kanan")}</div></section>`, "", `<p>${h(t.kaki)}</p><a class="btn btn--buy btn--lg" href="/dashboard/video/?v=1" data-maju>${h(t.lanjut)}${ik("kanan")}</a>`),
    video: () => dalam(`    ${tahap}
    <div class="nonton">
      <div class="nonton-utama">
        <div class="layar"><video controls playsinline preload="metadata" data-pemutar></video></div>
        <p class="akun-pesan" role="alert" data-pesan hidden></p>
        <div class="kepala-langkah"><p class="nonton-ke" data-ke></p><h1 data-judul></h1><p class="dengan-ikon hasil">${ik("cek")}<span><b>Hasilnya:</b> <span data-hasil></span></span></p></div>
      </div>
      <div class="nonton-sisi">
        <section class="blok" data-dipakai><h2>${h(t.dipakai)}</h2><ul class="salin" data-kalimat></ul></section>
        <section class="blok"><div class="blok" data-macet-blok><h2>${h(t.macet)}</h2><div data-macet></div></div>${wa("Masih macet? Chat WhatsApp")}</section>
      </div>
    </div>`, "", `<a class="btn btn--lg mundur" aria-label="Langkah sebelumnya" data-mundur>${ik("kiri")}<span>Sebelumnya</span></a><a class="btn btn--buy btn--lg" data-maju><span></span>${ik("kanan")}</a>`),
    beres: () => dalam(`    <div class="kepala-beres">${B.maskot("sapa-muka")}<h1>${h(t.judul)}</h1><p class="redup">${h(t.sub)}</p></div>
    <section class="kartu"><h2>${h(t.bikin)}</h2><p>${h(t.subBikin)}</p><ul class="salin" data-kalimat></ul></section>
    <div class="ubin-dua ubin-dua--sejajar">${ubin("/api/unduh?f=bonus", "berkas", t.ide, t.subIde, "kuning", ' target="_blank" rel="noopener"')}${ubin("/dashboard/bantuan/", "tanya", t.macet, t.subMacet, "hijau")}</div>
    <p class="tengah"><a class="btn btn--lg" href="/dashboard/">Balik ke Beranda</a></p>`, "sempit"),
    unduhan: () => dalam(`    <div class="kepala-langkah"><h1>${h(t.judul)}</h1><p class="redup">${h(t.sub)}</p></div>
    <section class="blok">${kepala(t.produk)}
      <div class="dua">
        <div class="kartu kartu--kuning">
          <p class="tag tag--ink">Versi <span data-versi></span></p>
          <h3>${h(t.skill)}</h3>
          <p>${h(t.subSkill)}</p>
          <a class="btn btn--lg btn--block" href="/api/unduh?f=zip">${ik("unduh")}<span>Unduh zip · <span data-ukuran></span></span></a>
          <p class="hp-saja kecil dengan-ikon">${ik("laptop")}<span>${h(t.laptop)}</span></p>
          <div class="putus"><p>${h(t.update)}</p>${promptUpdate("Salin prompt update")}<a class="taut-panah" href="/dashboard/bantuan/#update-skill">${h(t.caraUpdate)}${ik("kanan")}</a></div>
        </div>
        <div class="tumpuk">
          <div class="kartu"><ul class="berkas" data-dokumen></ul></div>
          <div class="kartu" data-beta hidden>
            <p class="tag">Versi <span data-beta-isi="versi"></span></p>
            <h3>${h(t.beta.judul)}</h3>
            <p class="kecil">${h(t.beta.sub)}</p>
            <p class="kecil redup">${h(t.beta.laptop)}</p>
            <div class="beta-aksi"><button class="btn btn--kecil" type="button" data-prompt-beta>${ik("salin")}<span>${h(t.beta.tombol)}</span></button><a class="btn btn--kecil" href="/api/unduh?f=beta">${ik("unduh")}<span>Unduh zip · <span data-beta-isi="ukuranZip"></span></span></a></div>
            <p class="kecil redup">${h(t.beta.cara)}</p>
          </div>
        </div>
      </div>
    </section>`),
    bantuan: () => dalam(`    <div class="kepala-langkah"><h1>${h(t.judul)}</h1><p class="redup">${h(t.sub)}</p><a class="taut-panah" href="#update-skill">${h(t.update.pintas)}${ik("turun")}</a></div>
    <div class="dua">
      <section class="blok">${kepala(t.macet)}<div data-macet></div></section>
      <section class="blok">${kepala(t.kalimat, t.subKalimat)}<ul class="salin" data-kalimat></ul></section>
    </div>
    ${caraUpdate(t.update)}
    <section class="bantuan">${B.maskot("bantuan-muka")}<div><h2>${h(t.masih)}</h2><p>${h(t.subMasih)}</p></div>${wa(esc(d.waNomor), "btn btn--lg")}</section>`),
    profil: () => dalam(`    <h1>${h(t.judul)}</h1>
    <div class="dua">
      <section class="kartu"><h2>${h(t.akun)}</h2><dl class="data-akun" data-akun></dl><p class="kotak-info">${h(t.gantiEmail)} <a class="taut" href="${esc(d.waLink)}" target="_blank" rel="noopener">Chat WhatsApp</a>, ${h(t.alasanEmail)}</p></section>
      <section class="kartu"><h2>${h(t.sandi)}</h2><form data-form="ganti" novalidate>
          ${PESAN}
          <input class="visually-hidden" type="text" name="email" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>
          ${medan("lama", "Password sekarang", { auto: "current-password", mata: 1, contoh: "Password yang sekarang" })}
          ${medan("sandi", "Password baru", { auto: "new-password", contoh: "Minimal 8 karakter" })}
          ${medan("ulang", "Ulangi password baru", { auto: "new-password", contoh: "Ketik sekali lagi" })}
          ${kirim("Simpan password")}
          <p class="redup kecil">${h(t.catatan)}</p>
        </form></section>
    </div>
    <p><button class="btn btn--lg keluar" type="button" data-keluar>Keluar</button></p>`),
  };

  const LANGKAH = ["baca", "video"], login = ["dashboard", "panduan", ...LANGKAH, "beres", "unduhan", "bantuan", "profil"].includes(hal);
  const menu = [["dashboard", "/dashboard/", "Beranda", "rumah"], ["unduhan", "/dashboard/unduhan/", "Unduhan", "unduh"], ["bantuan", "/dashboard/bantuan/", "Bantuan", "tanya"]];
  const isiMenu = (ikon) => menu.map(([k, u, l, i]) => `<a href="${u}"${k === hal ? ' aria-current="page"' : ""}>${ikon ? ik(i) : ""}${l}</a>`).join("");
  return `<!doctype html>
<!-- File ini dibuat otomatis oleh build.js dari data/*.json. Edit JSON-nya, jangan file ini. -->
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${polos(t.judulTab, ctx)} · Harinesia Motion</title>
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="same-origin">
<meta name="theme-color" content="#e75562">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/poppins-800.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/poppins-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/style.css">
<link rel="stylesheet" href="/assets/css/akun.css">
<script src="/assets/js/akun.js" defer></script>
</head>
<body${login ? ' class="ruang"' : ""} data-halaman="${hal}">

${SPRITE}

<a class="skip" href="#isi-halaman">Langsung ke isi</a>
<header class="site-header">
  <div class="wrap header-inner">
    <a class="brand" href="${login ? "/dashboard/" : "/"}" aria-label="${login ? "Beranda Harinesia Motion" : "Harinesia, ke beranda"}"><svg class="brand-mark" aria-hidden="true"><use href="#i-topeng"/></svg><span class="brand-name">harinesia</span></a>
    ${login ? `<nav class="nav akun-nav" aria-label="Menu">${isiMenu()}</nav>
    <a class="inisial" href="/profil/" aria-label="Profil"${hal === "profil" ? ' aria-current="page"' : ""} data-inisial></a>` : `<a class="belum-beli" href="/panduan/">Belum beli?</a>`}
  </div>
</header>

${HAL[hal]()}${login && !LANGKAH.includes(hal) ? `
<nav class="tab-bawah" aria-label="Menu bawah">${isiMenu(true)}</nav>` : ""}

<noscript><p class="wrap akun-pesan">Halaman ini butuh JavaScript. Nyalakan dulu di browsermu, ya.</p></noscript>
<div class="toast" role="status" data-toast></div>
<script type="application/json" id="teks">${JSON.stringify({ ...d.pesan, nol: d.langkahNol }).replace(/</g, "\\u003c")}</script>
</body>
</html>
`;
};

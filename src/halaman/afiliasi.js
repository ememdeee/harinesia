// Template /afiliasi/: daftar jadi affiliator, atau (kalau akunnya sudah aktif) lihat UID + link siap salin.
// Teksnya di data/afiliasi.json. Data disimpan di Google Sheet (tab Afiliasi) lewat fungsi Vercel /api/situs
// (alat/apps-script-afiliasi.gs). Cuma SATU form yang tampil; tombol di atasnya ganti antara "Daftar" dan "Sudah punya akun".
const { esc, html, polos } = require("../teks");
const B = require("../bagian");

module.exports = function afiliasi(ctx) {
  const d = ctx.data;
  const h = (s) => html(s, ctx);
  const ke = ctx.beranda;
  const domain = String(ctx.situs.domain || "").replace(/\/+$/, "");
  // teks yang dipakai main.js (hasil, error, label) lewat satu atribut JSON
  const teks = {};
  for (const k of [
    "suksesDaftar", "suksesDaftarJudul", "sudahTerdaftar", "hasilHalo", "labelStatus", "labelUid", "judulLink", "catatanLink",
    "linkWeb", "linkProduk", "linkCheckout", "tombolSalin", "tersalin", "belumAktifBaru", "belumAktifDihubungi", "nonaktif", "tidakAda", "tombolKeDaftar",
    "tombolKeMasuk", "loading", "errorNama", "errorEmail", "errorWa", "errorSibuk", "errorKirim",
  ]) teks[k] = B.teksPolos(d[k], ctx);   // tanpa markup; di-escape sekali pas masuk atribut
  const atr = {
    endpoint: ctx.situs.endpointNewsletter,
    "link-beli": ctx.situs.linkBeli,
    web: `${domain}/panduan/`,
    teks: JSON.stringify(teks),
  };

  const medan = (nama, label, o = {}) => `
          <label class="kupon-field">
            <span>${h(label)}</span>
            <input name="${nama}" type="${o.type || "text"}"${o.wajib ? " required" : ""}${o.max ? ` maxlength="${o.max}"` : ""} autocomplete="${o.auto || "off"}"${o.mode ? ` inputmode="${o.mode}"` : ""}${o.ph ? ` placeholder="${esc(o.ph)}"` : ""} spellcheck="false"${o.bantu ? ` aria-describedby="bantu-${nama}"` : ""}>${o.bantu ? `
            <small id="bantu-${nama}">${h(o.bantu)}</small>` : ""}
          </label>`;

  return `${B.head(ctx, d.meta)}

${B.header(
  ctx,
  [
    { label: "Beranda", href: ke },
    { label: "Panduan", href: `${ke}panduan/` },
  ],
  "",
  "Menu utama",
)}

<main id="isi-halaman" class="legal-page">
  <div class="wrap">
    <div class="legal afiliasi" data-afiliasi ${Object.entries(atr).map(([n, v]) => `data-${n}="${esc(v)}"`).join(" ")}>
      <p class="tag tag--ink">${h(d.tag)}</p>
      <h1>${h(d.judul)}</h1>
      <p class="legal-intro">${h(d.lead)}</p>

      <div class="aff-tab" role="tablist" aria-label="${polos(d.labelTab, ctx)}">
        <button class="aff-tab-btn" type="button" role="tab" id="aff-tab-daftar" aria-selected="true" aria-controls="aff-panel-daftar" data-aff-tab="daftar">${h(d.tabDaftar)}</button>
        <button class="aff-tab-btn" type="button" role="tab" id="aff-tab-masuk" aria-selected="false" aria-controls="aff-panel-masuk" tabindex="-1" data-aff-tab="masuk">${h(d.tabMasuk)}</button>
      </div>

      <section class="alat-panel aff-panel" id="aff-panel-daftar" role="tabpanel" aria-labelledby="aff-tab-daftar" data-aff-panel="daftar">
        <div data-aff-daftar-isi>
          <h2>${h(d.judulDaftar)}</h2>
          <p>${h(d.leadDaftar)}</p>
          <form class="aff-form" data-aff-daftar novalidate>${medan("nama", d.labelNama, { wajib: true, max: 100, auto: "name" })}${medan("email", d.labelEmail, { type: "email", wajib: true, max: 254, auto: "email", mode: "email", bantu: d.bantuEmail })}${medan("wa", d.labelWa, { type: "tel", wajib: true, max: 20, auto: "tel", mode: "tel", bantu: d.bantuWa })}
            <div class="aff-channel" role="group" aria-labelledby="aff-channel-judul">
              <p class="aff-channel-judul" id="aff-channel-judul">${h(d.judulChannel)}</p>${medan("website", d.labelWebsite, { max: 200, mode: "url", ph: d.phWebsite })}${medan("instagram", d.labelInstagram, { max: 100, ph: d.phInstagram })}${medan("tiktok", d.labelTiktok, { max: 100, ph: d.phTiktok })}${medan("youtube", d.labelYoutube, { max: 200, mode: "url", ph: d.phYoutube })}
            </div>
            <input class="kupon-jebakan" name="perusahaan" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
            <p class="aff-pesan" role="alert" data-aff-pesan></p>
            <button class="btn btn--buy btn--lg" type="submit">${h(d.tombolDaftar)}</button>
          </form>
        </div>
        <div class="aff-sukses" data-aff-sukses hidden tabindex="-1">
          <h2 data-aff-sukses-judul></h2>
          <p data-aff-sukses-teks></p>
          <button class="btn btn--sm" type="button" data-aff-ke="masuk">${h(d.tombolKeMasuk)}</button>
        </div>
      </section>

      <section class="alat-panel aff-panel" id="aff-panel-masuk" role="tabpanel" aria-labelledby="aff-tab-masuk" data-aff-panel="masuk" hidden>
        <h2>${h(d.judulMasuk)}</h2>
        <p>${h(d.leadMasuk)}</p>
        <form class="aff-form aff-form--cek" data-aff-cek novalidate>${medan("email", d.labelEmail, { type: "email", wajib: true, max: 254, auto: "email", mode: "email" })}
          <p class="aff-pesan" role="alert" data-aff-cek-pesan></p>
          <button class="btn btn--buy btn--lg" type="submit">${h(d.tombolCek)}</button>
        </form>
        <div class="aff-hasil" data-aff-hasil aria-live="polite" tabindex="-1" hidden></div>
      </section>
    </div>
  </div>
</main>

${B.footer(ctx, [
  { label: "Beranda", href: ke },
  { label: "Panduan", href: `${ke}panduan/` },
  { label: "Afiliasi", href: `${ke}afiliasi/`, kini: true },
])}

</body>
</html>
`;
};

// Section testimoni pembeli untuk halaman uji /panduan-testi-v1/, -v2/, -v3/.
// Isinya dari data/testimoni.json. Halaman /panduan/ asli tidak memakai file ini.
const { esc, html, polos } = require("./teks");
const B = require("./bagian");

module.exports = function testimoni(ctx, versi) {
  const t = ctx.testimoni;
  const h = (s) => html(s, ctx);
  const isi = (s, o = {}) => String(s || "").replace(/\{(dicek|nama)\}/g, (_, k) => (k === "dicek" ? t.dicek : o.nama || ""));
  const img = (nama) => `${ctx.base}assets/img/testi/${nama}`;
  const [paisal, bayu] = t.orang;
  const catatan = `<p class="note testi-note">${h(isi(t.catatan))}</p>`;

  const thumb = (v, kelas = "") => `<li><a class="tvid ${kelas}" href="https://www.youtube.com/shorts/${esc(v.youtube)}" target="_blank" rel="noopener" data-testi-video>
            <img src="${img(`${v.gambar}-360.jpg`)}" width="360" height="640" loading="lazy" decoding="async" alt="${esc(v.judul)}">
            <span class="tvid-views">${B.ikon("play")}${esc(v.views)}</span>
          </a></li>`;
  const deretVideo = (o, n = 3, kelas = "") => `<ul class="tvids ${kelas}" aria-label="Video bikinan ${esc(o.nama)}">
          ${o.video.slice(0, n).map((v) => thumb(v)).join("\n          ")}
        </ul>`;
  const identitas = (o) => `<div class="tperson">
          <img class="tavatar" src="${img(o.avatar)}" width="56" height="56" loading="lazy" alt="">
          <div>
            <p class="tname">${esc(o.nama)} <span class="tverif" title="Pembeli terverifikasi">${B.ikon("youtube")}Pembeli</span></p>
            <a class="thandle" href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.channel)} · ${esc(o.handle)}</a>
          </div>
        </div>`;
  const kepala = (v, tengah) => `<div class="section-head${tengah ? " section-head--center" : ""}">
        <p class="tag">${h(v.tag)}</p>
        <h2 id="testi-judul">${h(v.judul)}</h2>
        <p class="lead">${h(v.lead)}</p>
      </div>`;

  // ---------- v1: dua kartu sejajar, tepat di bawah hero ----------
  if (versi === 1) {
    const v = t.v1;
    const kartu = (o) => `<article class="tcard">
        ${identitas(o)}
        <blockquote class="tquote"><p>${esc(o.kutipan)}</p></blockquote>
        <p class="tstat"><b>${esc(o.sorotan.angka)}</b> ${esc(o.sorotan.teks)}</p>
        ${deretVideo(o)}
      </article>`;
    return `<section class="section section--paper testi testi--v1" id="testimoni" aria-labelledby="testi-judul">
    <div class="wrap">
      ${kepala(v)}
      <div class="tgrid">
      ${kartu(paisal)}
      ${kartu(bayu)}
      </div>
      ${catatan}
    </div>
  </section>`;
  }

  // ---------- v2: studi kasus besar + bukti screenshot, setelah contoh video ----------
  if (versi === 2) {
    const v = t.v2;
    return `<section class="section testi testi--v2" id="testimoni" aria-labelledby="testi-judul">
    <div class="wrap">
      ${kepala(v)}
      <div class="tcase">
        <figure class="tproof">
          <div class="tproof-phone"><img src="${img(paisal.bukti)}" width="540" height="1049" loading="lazy" alt="Screenshot channel YouTube Catatan Naib Muda: video Menikah dengan sepupu ditonton 131 ribu kali saat screenshot diambil"></div>
          <figcaption class="tproof-label">${h(v.labelBukti)}</figcaption>
        </figure>
        <div class="tcase-body">
          ${identitas(paisal)}
          <p class="tcase-role">${esc(paisal.peran)}</p>
          <ul class="tbig">
            <li><b>${esc(paisal.sorotan.angka)}</b><span>${esc(paisal.sorotan.teks)}</span></li>
            <li><b>${esc(paisal.sorotanKedua.angka)}</b><span>${esc(paisal.sorotanKedua.teks)}</span></li>
          </ul>
          <blockquote class="tquote tquote--big"><p>${esc(paisal.kutipan)}</p><footer>${esc(paisal.nama)}, ${esc(paisal.channel)}</footer></blockquote>
          ${deretVideo(paisal, 4, "tvids--4")}
        </div>
      </div>

      <article class="tcard tcard--row">
        <div class="tcard-row-text">
          <p class="tag tag--ink">${h(v.judulKedua)}</p>
          ${identitas(bayu)}
          <blockquote class="tquote"><p>${esc(bayu.kutipan)}</p></blockquote>
          <p class="tstat"><b>${esc(bayu.sorotan.angka)}</b> ${esc(bayu.sorotan.teks)}</p>
        </div>
        ${deretVideo(bayu)}
      </article>

      <div class="testi-cta">
        ${B.tombolBeli(ctx, "btn btn--buy btn--lg", polos(v.tombol, ctx))}
        <p>${h(v.bawahTombol)}</p>
      </div>
      ${catatan}
    </div>
  </section>`;
  }

  // ---------- v3: gaya chat WhatsApp, tepat sebelum harga ----------
  const v = t.v3;
  const chat = (o) => `<article class="tchat">
        <div class="tchat-top">
          <img src="${img(o.avatar)}" width="40" height="40" loading="lazy" alt="">
          <div><p class="tchat-name">${esc(o.nama)}</p><p class="tchat-sub">${esc(o.channel)} · pembeli</p></div>
        </div>
        <div class="tchat-body">
          <p class="tchat-day">21 Nov 2026</p>
          ${o.kutipanChat.map((x) => `<p class="tbubble">${esc(x)}</p>`).join("\n          ")}        </div>
        <div class="tchat-vids">
          <p class="tchat-label">${h(isi(v.labelVideo, { nama: o.nama }))} <a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.handle)} ↗</a></p>
          ${deretVideo(o)}
        </div>
      </article>`;
  return `<section class="section section--paper testi testi--v3" id="testimoni" aria-labelledby="testi-judul">
    <div class="wrap">
      ${kepala(v, true)}
      <div class="tchats">
      ${chat(paisal)}
      ${chat(bayu)}
      </div>
      ${catatan}
    </div>
  </section>`;
};

// kutipan kecil di kartu harga (khusus v3)
module.exports.kutipanHarga = function (ctx) {
  const t = ctx.testimoni;
  const o = t.orang[1];
  return `<figure class="tprice">
            <img src="${ctx.base}assets/img/testi/${o.avatar}" width="36" height="36" loading="lazy" alt="">
            <blockquote><p>“${esc(o.kutipanPendek)}”</p><figcaption>${esc(o.nama)}, pembeli · <a href="#testimoni">baca chatnya</a></figcaption></blockquote>
          </figure>`;
};

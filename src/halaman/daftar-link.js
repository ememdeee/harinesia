// Template /daftar-link/: daftar link pendek dari data/link.json, buat pemilik. Alamatnya nggak ditautkan dari mana pun.
// CSS dan JS-nya ditulis di sini supaya filenya juga bisa dibuka langsung dari PC. Nggak ada statistik.
const { esc } = require("../teks");
const { UTM, alamat } = require("../../server/link");

module.exports = function daftarLink(ctx) {
  const daftar = ctx.data.link;
  const domain = String(ctx.situs.domain).replace(/\/+$/, "");
  const polosDomain = domain.replace(/^https?:\/\//, "");
  const tgl = (t) => new Date(t + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const salin = (teks, label, kelas) => `<button type="button" class="${kelas}" data-salin="${esc(teks)}">${label}</button>`;

  const baris = (l) => {
    // link panjang langsung ke www, supaya nggak lewat redirect sama sekali
    const panjang = l.tujuan[0] === "/" ? `https://www.${polosDomain}${alamat(l)}` : alamat(l);
    return `      <li class="link">
        <div class="apa">
          <h3><span class="dom">${esc(polosDomain)}</span>/${esc(l.kode)}</h3>
          <p><b>${esc(l.nama)}.</b> ${esc(l.pasang)}</p>
        </div>
        <dl>
          <div><dt>Tujuan</dt><dd>${esc(l.tujuan)}</dd></div>
${UTM.filter((n) => l[n]).map((n) => `          <div><dt>${n[0].toUpperCase() + n.slice(1)}</dt><dd>${esc(l[n])}</dd></div>`).join("\n")}
          <div><dt>Dibuat</dt><dd>${tgl(l.dibuat)}</dd></div>
        </dl>
        <div class="aksi">
          ${salin(`${domain}/${l.kode}`, "Salin link", "utama")}
          ${salin(panjang, "Salin link panjang", "kedua")}
        </div>
      </li>`;
  };
  const kelompok = [...new Set(daftar.map((l) => l.kelompok))];

  return `<!doctype html>
<!-- File ini dibuat otomatis oleh build.js dari data/link.json. Edit JSON-nya, jangan file ini. -->
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Daftar link Harinesia</title>
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<style>
@font-face { font-family: Poppins; font-weight: 400; src: url(../assets/fonts/poppins-400.woff2) format("woff2"); }
@font-face { font-family: Poppins; font-weight: 600; src: url(../assets/fonts/poppins-600.woff2) format("woff2"); }
@font-face { font-family: Poppins; font-weight: 800; src: url(../assets/fonts/poppins-800.woff2) format("woff2"); }
:root { --ink: #0f1a30; --ink-soft: #4a5672; --bg: #eef3f8; --paper: #fff; --garis: #d3dce8; --accent: #cf3c4b; --accent-hover: #b8323f; }
* { box-sizing: border-box; margin: 0; }
body { font: 400 1rem/1.55 Poppins, system-ui, sans-serif; color: var(--ink); background: var(--bg); padding: 40px 16px 64px; }
main { max-width: 1000px; margin: 0 auto; }
h1 { font-size: 1.9rem; font-weight: 800; line-height: 1.15; letter-spacing: -.015em; }
.intro { margin-top: 8px; color: var(--ink-soft); max-width: 62ch; }
h2 { font-size: 1.1rem; font-weight: 800; margin: 36px 0 10px; }
ul { list-style: none; padding: 0; background: var(--paper); border: 2.5px solid var(--ink); border-radius: 16px; overflow: hidden; }
.link { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr) 190px; gap: 12px 28px; align-items: center; padding: 18px 20px; }
.link + .link { border-top: 1.5px solid var(--garis); }
h3 { font-size: 1.3rem; font-weight: 800; line-height: 1.3; overflow-wrap: anywhere; }
.dom { font-weight: 400; color: var(--ink-soft); }
.apa p { font-size: .92rem; color: var(--ink-soft); }
.apa b { font-weight: 600; color: var(--ink); }
dl { font-size: .86rem; }
dl div { display: flex; gap: 10px; }
dt { width: 74px; flex: none; color: var(--ink-soft); }
dd { font-weight: 600; overflow-wrap: anywhere; }
.aksi { display: grid; gap: 8px; }
button { font: 600 .9rem/1.2 Poppins, system-ui, sans-serif; min-height: 42px; padding: 8px 12px; border-radius: 10px; cursor: pointer; border: 2px solid var(--ink); }
.utama { background: var(--accent); color: #fff; }
.utama:hover { background: var(--accent-hover); }
.kedua { background: var(--paper); color: var(--ink); }
.kedua:hover { background: var(--bg); }
:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.catatan { max-width: 68ch; }
.catatan p + p { margin-top: 10px; }
.catatan b { font-weight: 600; }
@media (max-width: 760px) {
  body { padding-top: 24px; }
  .link { grid-template-columns: minmax(0, 1fr); }
  .aksi { grid-template-columns: 1fr 1fr; }
}
</style>
</head>
<body>
<main>
  <h1>Daftar link Harinesia</h1>
  <p class="intro">${daftar.length} link pendek. Tiap link menuju halamannya sambil membawa UTM, jadi asal pengunjung dan order langsung kecatat.</p>
${kelompok.map((k) => `
  <section>
    <h2>${esc(k)}</h2>
    <ul>
${daftar.filter((l) => l.kelompok === k).map(baris).join("\n")}
    </ul>
  </section>`).join("\n")}

  <section class="catatan">
    <h2>Pakai yang mana?</h2>
    <p><b>Link pendek</b> buat bio, story, chat, dan apa pun yang dilihat atau diketik orang.</p>
    <p><b>Link panjang</b> buat kolom URL di Meta Ads. Isinya sama, tapi langsung ke halaman tanpa redirect.</p>
    <h2>Lihat hasilnya</h2>
    <p><b>Pengunjung:</b> Umami atau GA4, lihat per source dan medium.</p>
    <p><b>Order:</b> Lynk.id, Statistics, kartu URL Param Overview, filter Purchased.</p>
    <h2>Butuh link baru?</h2>
    <p>Bilang ke Claude, misalnya: “tambah link buat promo Ramadan di story”. Halaman ini ikut berubah, dan linknya aktif sesudah di-push.</p>
  </section>
</main>
<script>
document.addEventListener("click", function (e) {
  var t = e.target.closest("[data-salin]");
  if (!t) return;
  var teks = t.getAttribute("data-salin"), label = t.dataset.label || (t.dataset.label = t.textContent);
  var kabar = function (isi) { t.textContent = isi; clearTimeout(t.jeda); t.jeda = setTimeout(function () { t.textContent = label; }, 1600); };
  var cadangan = function () {
    var a = document.createElement("textarea"); a.value = teks; document.body.appendChild(a); a.select();
    var ok = false; try { ok = document.execCommand("copy"); } catch (x) { /* diblokir */ }
    a.remove(); t.focus(); kabar(ok ? "Tersalin" : "Gagal menyalin");
  };
  if (navigator.clipboard) navigator.clipboard.writeText(teks).then(function () { kabar("Tersalin"); }, cadangan); else cadangan();
});
</script>
</body>
</html>
`;
};

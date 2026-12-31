// Template /rate-card/: harga dan aturan kerja sama buat brand. Isi teksnya di data/rate-card.json.
// Gayanya punya file sendiri (assets/css/rate-card.css, assets/js/rate-card.js) biar halaman lain tetap ringan.
const { esc, html, polos } = require("../teks");
const B = require("../bagian");

// ikon yang cuma dipakai di halaman ini
const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
  <symbol id="i-threads" viewBox="0 0 322.4 375.6"><path d="M267.149,173.742c-.469-54.261-29.885-86.958-79.575-86.958-33.166,0-61.058,15.001-75.708,38.909l32.111,22.384c8.321-13.126,19.806-24.025,40.901-24.025,23.791,0,36.096,13.243,39.612,37.854-11.485-1.758-22.97-2.695-34.807-2.695-64.223,0-94.459,29.064-94.459,67.504,0,39.143,30.236,62.113,74.77,62.113,48.87,0,78.052-32.932,90.005-73.715,12.423,5.625,20.978,18.751,20.978,38.44,0,52.738-60.824,81.45-112.39,81.45-76.059,0-125.75-49.925-125.75-131.141,0-99.498,65.746-163.252,154.111-163.252,59.301,0,88.599,26.017,108.522,60.941l32.815-22.97C316.605,33.342,268.204.997,195.543.997,79.755.997,1,83.15,1,202.337c0,108.991,77.114,172.276,168.995,172.276,75.942,0,152.705-44.3,152.705-120.125,0-39.612-22.736-65.863-55.55-80.747ZM168.588,249.332c-16.759,0-31.525-7.969-31.525-22.619,0-23.087,28.361-30.119,56.136-30.119,10.548,0,20.861.703,30.002,2.696-6.563,30.002-26.017,50.042-54.613,50.042Z"/></symbol>
  <symbol id="i-wa" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></symbol>
</svg>`;

// payung bermerek buat contoh penempatan produk
const PAYUNG = `<g stroke="#0f1a30" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
        <path d="M90 74v112c0 16 24 16 24 0" fill="none" stroke-width="6"/>
        <path d="M14 84C18 38 50 12 90 12s72 26 76 72c-9-9-20-9-28 0-8-9-20-9-28 0-9-9-31-9-40 0-8-9-20-9-28 0-8-9-19-9-28 0z" fill="#e75562"/>
        <path d="M70 84c-2-32 6-56 20-72 14 16 22 40 20 72-9-9-31-9-40 0z" fill="#ffc83d"/>
        <path d="M90 12V4" fill="none" stroke-width="6"/>
      </g>`;
const HUJAN = [[18, 40], [44, 96], [150, 30], [166, 110], [12, 190], [160, 210], [30, 270], [120, 66], [70, 24], [148, 290]]
  .map(([x, y]) => `<path d="M${x} ${y}l-5 17"/>`).join("");
const ADEGAN = {
  produk: `<svg viewBox="0 0 180 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="180" height="320" fill="#7f95ad"/><path d="M0 236h180v84H0z" fill="#5d7289"/>
      <g stroke="#dcecff" stroke-width="3" stroke-linecap="round" opacity=".75">${HUJAN}</g>
      <g transform="translate(0 52)">${PAYUNG}</g>
      <ellipse cx="86" cy="266" rx="50" ry="8" fill="#0f1a30" opacity=".25"/>
      <use href="#rc-maskot" x="34" y="170" width="104" height="96"/>
    </svg>`,
  ajakan: `<svg viewBox="0 0 180 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="180" height="320" fill="#ffc83d"/><circle cx="90" cy="150" r="104" fill="#ffdb7d"/>
      <g transform="translate(27 66) scale(.7)">${PAYUNG}</g>
      <g stroke="#0f1a30" stroke-width="3.5"><rect x="22" y="222" width="136" height="38" rx="19" fill="#fff"/></g>
      <text x="90" y="246" text-anchor="middle" font-family="Poppins,sans-serif" font-weight="800" font-size="14" fill="#0f1a30">@brandkamu</text>
    </svg>`,
};

module.exports = function rateCard(ctx) {
  const d = ctx.data;
  const h = (s) => html(s, ctx);
  const linkWa = (pesan) => `https://wa.me/${d.wa.nomor}?text=${encodeURIComponent(pesan)}`;
  const tombolWa = (kelas, tempat, label = d.wa.label, pesan = d.wa.pesan) =>
    `<a class="${kelas}" href="${esc(linkWa(pesan))}" target="_blank" rel="noopener" data-wa="${tempat}">${B.ikon("wa")}${h(label)}</a>`;

  // ---------- hero ----------
  const he = d.hero;
  const secHero = `<section class="hero rc-hero" aria-labelledby="rc-judul" data-anim>
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="tag tag--paper">${h(he.tag)}</p>
        <h1 id="rc-judul">${h(he.judul)}</h1>
        <p class="lead">${h(he.lead)}</p>
        <div class="rc-harga">
          <p class="rc-harga-angka"><b>${h(d.harga)}</b> <span>${h(he.satuan)}</span></p>
          <a class="rc-segel" href="#garansi">${h(he.garansi)}</a>
        </div>
        <div class="cta-row" data-hero-cta>
          ${tombolWa("btn btn--lg rc-btn-kuning", "hero")}
          <a class="btn btn--lg" href="#paket">${h(he.tombolKedua)}</a>
        </div>
      </div>
      <div class="hero-art rc-art" aria-hidden="true">
        <div class="phone" data-feed>
          ${B.deretKlip(ctx, he.klip, { sizes: "(min-width: 960px) 300px, 230px", indent: "          ", prioritas: true })}
        </div>
${d.angka.akun.map((a, i) => `        <span class="rc-pin rc-pin-${i + 1}">${B.ikon(a.id)}</span>`).join("\n")}
        <span class="bubble" data-feed-bubble>${esc(B.teksPolos(he.klip[0].gelembung, ctx))}</span>
        <div class="hero-mascot">${B.maskot("mascot")}</div>
      </div>
    </div>
  </section>`;

  // ---------- angka ----------
  const an = d.angka;
  const tp = an.tigapuluh;
  const kotak = Array.from({ length: tp.jumlah }, (_, i) => {
    const v = tp.views[i];
    const jenis = i < tp.sejuta ? "juta" : v ? "ratus" : "kecil";
    return `<li class="rc-kotak rc-kotak--${jenis}">${esc(v || tp.kecil)}</li>`;
  });
  if (tp.views.length - tp.sejuta !== +tp.legenda[1].angka || tp.jumlah - tp.views.length !== +tp.legenda[2].angka || tp.sejuta !== +tp.legenda[0].angka) {
    throw new Error("data/rate-card.json: jumlah di angka.tigapuluh.legenda nggak cocok dengan daftar views.");
  }
  const secAngka = `<section class="section" id="angka" aria-labelledby="angka-judul">
    <div class="wrap">
      <div class="section-head">
        <p class="tag tag--ink">${h(an.tag)}</p>
        <h2 id="angka-judul">${h(an.judul)}</h2>
      </div>
      <ul class="rc-akun">
${an.akun.map((a) => `        <li class="rc-akun-kartu rc-akun--${a.id}">
          <a href="${esc(a.url)}" target="_blank" rel="noopener"><span class="rc-akun-ikon">${B.ikon(a.id)}</span><span><b>${h(a.nama)}</b> ${h(a.handle)}</span></a>
          <p class="rc-akun-angka"><span><b data-count="${a.angka.replace(",", ".")}">${esc(a.angka)}</b> rb</span> ${h(a.followers)}</p>
          <p class="rc-akun-views">${h(a.views)}</p>
        </li>`).join("\n")}
      </ul>

      <div class="rc-tiga">
        <div class="rc-tiga-teks">
          <h3>${h(tp.judul)}</h3>
          <p>${h(tp.lead)}</p>
          <ul class="rc-legenda">
${tp.legenda.map((l, i) => `            <li class="rc-legenda--${["juta", "ratus", "kecil"][i]}"><b>${esc(l.angka)}</b> <span>${h(l.teks)}</span></li>`).join("\n")}
          </ul>
        </div>
        <ol class="rc-kotak-grid" aria-label="Total views 30 video terakhir">
          ${kotak.join("")}
        </ol>
      </div>
      <p class="note">${h(tp.catatan)}</p>
    </div>
  </section>`;

  // ---------- video ----------
  const vi = d.video;
  const secVideo = `<section class="section section--night" id="video" aria-labelledby="video-judul">
    <div class="wrap">
      <div class="section-head">
        <p class="tag">${h(vi.tag)}</p>
        <h2 id="video-judul">${h(vi.judul)}</h2>
        <p class="lead">${h(vi.lead)}</p>
      </div>
      <ul class="reel rc-reel">
        ${vi.video.map((x) => B.kartuVideo(ctx, x, "(min-width: 1024px) 200px, 240px")).join("\n        ")}
      </ul>
    </div>
  </section>`;

  // ---------- contoh penempatan ----------
  const co = d.contoh;
  const gambar = [
    B.thumb(ctx, "contoh-tanya", { sizes: "(min-width: 900px) 250px, 40vw" }),
    B.thumb(ctx, "contoh-fakta", { sizes: "(min-width: 900px) 250px, 40vw" }),
    ADEGAN.produk,
    ADEGAN.ajakan,
  ];
  const secContoh = `<section class="section" id="contoh" aria-labelledby="contoh-judul">
    <svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><symbol id="rc-maskot" viewBox="0 0 140 130">${B.maskot("x").replace(/^<svg[^>]*>|<\/svg>$/g, "")}</symbol></svg>
    <div class="wrap">
      <div class="section-head">
        <p class="tag">${h(co.tag)}</p>
        <h2 id="contoh-judul">${h(co.judul)}</h2>
        <p class="lead">${h(co.lead)}</p>
      </div>
      <ol class="rc-papan">
${co.langkah.map((l, i) => `        <li${i === 2 ? ' class="is-produk"' : ""}>
          <div class="rc-papan-gambar">${gambar[i]}</div>
          <div><h3>${h(l.judul)}</h3><p>${h(l.teks)}</p></div>
        </li>`).join("\n")}
      </ol>
      <p class="note">${h(co.catatan)}</p>
    </div>
  </section>`;

  // ---------- paket ----------
  const pk = d.paket;
  const secPaket = `<section class="section rc-paket" id="paket" aria-labelledby="paket-judul" data-hide-buybar>
    <div class="wrap">
      <div class="section-head">
        <p class="tag tag--ink">${h(pk.tag)}</p>
        <h2 id="paket-judul">${h(pk.judul)}</h2>
      </div>
      <div class="rc-paket-grid">
        <div class="rc-tiket">
          <div class="rc-tiket-isi">
            <ul class="ticks">
${pk.isi.map((x) => `              <li>${h(x)}</li>`).join("\n")}
            </ul>
            <h3>${h(pk.bonusJudul)}</h3>
            <ul class="rc-bonus">
${pk.bonus.map((x) => `              <li>${h(x)}</li>`).join("\n")}
            </ul>
          </div>
          <div class="rc-tiket-harga">
            <p class="rc-tiket-nama">${h(pk.nama)}</p>
            <p class="rc-tiket-angka">${h(d.harga)}</p>
            ${tombolWa("btn btn--buy btn--lg btn--block", "paket", pk.tombol)}
            <p class="rc-tiket-luar">${h(pk.luar)}</p>
          </div>
        </div>
        <aside class="rc-custom" aria-labelledby="custom-judul">
          <h3 id="custom-judul">${h(pk.custom.judul)}</h3>
          <p>${h(pk.custom.teks)}</p>
          <ul>
${pk.custom.isi.map((x) => `            <li>${h(x)}</li>`).join("\n")}
          </ul>
          ${tombolWa("btn", "custom", pk.custom.tombol, d.wa.pesanCustom)}
        </aside>
      </div>
    </div>
  </section>`;

  // ---------- garansi ----------
  const ga = d.garansi;
  const secGaransi = `<section class="section section--night rc-garansi" id="garansi" aria-labelledby="garansi-judul">
    <div class="wrap" data-rc-garansi data-zona="0">
      <div class="section-head">
        <p class="tag">${h(ga.tag)}</p>
        <h2 id="garansi-judul">${h(ga.judul)}</h2>
      </div>
      <div class="rc-ukur" data-rc-ukur hidden>
        <p class="lead" id="geser-bantu">${h(ga.lead)}</p>
        <div class="rc-ukur-atas">
          <div class="rc-ukur-maskot" aria-hidden="true">${B.maskot("mascot")}<span class="bubble" data-rc-gelembung>${h(ga.zona[0].gelembung)}</span></div>
          <p class="rc-ukur-angka"><output for="rc-geser" data-rc-angka>40 rb</output> <span>views</span></p>
        </div>
        <label class="visually-hidden" for="rc-geser">${h(ga.labelGeser)}</label>
        <input id="rc-geser" type="range" min="4" max="7.3" step="0.01" value="4.6" aria-describedby="geser-bantu">
        <div class="rc-ukur-skala" aria-hidden="true"><span>100 rb</span><span>1 jt</span></div>
      </div>
      <ol class="rc-zona">
${ga.zona.map((z, i) => `        <li data-rc-zona="${i}" data-gelembung="${polos(z.gelembung, ctx)}">
          <p class="rc-zona-rentang">${h(z.rentang)}</p>
          <h3>${h(z.judul)}</h3>
          <p>${h(z.teks)}</p>
        </li>`).join("\n")}
      </ol>
      <p class="rc-garansi-catatan">${h(ga.catatan)}</p>
    </div>
  </section>`;

  // ---------- alur ----------
  const al = d.alur;
  const secAlur = `<section class="section" id="alur" aria-labelledby="alur-judul">
    <div class="wrap">
      <div class="section-head">
        <p class="tag tag--ink">${h(al.tag)}</p>
        <h2 id="alur-judul">${h(al.judul)}</h2>
      </div>
      <ol class="rc-alur">
${al.langkah.map((l) => `        <li><h3>${h(l.judul)}</h3><p>${h(l.teks)}</p></li>`).join("\n")}
      </ol>
    </div>
  </section>`;

  const fa = d.faq;
  const secFaq = `<section class="section section--paper" id="faq" aria-labelledby="faq-judul">
    <div class="wrap">
      <div class="section-head section-head--center"><h2 id="faq-judul">${h(fa.judul)}</h2></div>
      <div class="faq">
${fa.daftar.map((f) => `        <details><summary>${h(f.t)}</summary><div class="faq-a"><p>${h(f.j)}</p></div></details>`).join("\n")}
      </div>
    </div>
  </section>`;

  const pe = d.penutup;
  const secPenutup = `<section class="section closing rc-penutup" aria-labelledby="penutup-judul" data-hide-buybar data-anim>
    <div class="wrap">
      ${B.maskot("mascot")}
      <h2 id="penutup-judul">${h(pe.judul)}</h2>
      <p class="lead">${h(pe.lead)}</p>
      <div class="cta-row">${tombolWa("btn btn--lg rc-btn-kuning", "penutup")}</div>
    </div>
  </section>`;

  const kepala = B.head(ctx, d.meta).replace("</head>", `<link rel="stylesheet" href="${ctx.base}assets/css/rate-card.css">
<script src="${ctx.base}assets/js/rate-card.js" defer></script>
</head>`);

  return `${kepala}

${SPRITE}

${B.header(ctx, d.menu, tombolWa("btn btn--buy btn--sm header-buy", "header"), "Menu rate card")}

<main id="isi-halaman" class="rc">

  ${[secHero, secAngka, secVideo, secContoh, secPaket, secGaransi, secAlur, secFaq, secPenutup].join("\n\n  ")}

</main>

${B.footer(ctx, [
    { label: "Beranda", href: ctx.beranda },
    { label: "Panduan", href: `${ctx.beranda}panduan/` },
    { label: "Rate card", href: "./", kini: true },
  ], " data-hide-buybar")}

<div class="buybar" data-buybar>
  <div class="buybar-info">
    <span class="buybar-name">${h(he.garansi)}</span>
    <span class="buybar-price">${h(d.harga)}</span>
  </div>
  ${tombolWa("btn btn--buy", "bar-bawah")}
</div>

</body>
</html>
`;
};

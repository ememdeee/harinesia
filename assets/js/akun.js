// Halaman pembeli. Isi paket diambil dari /api/akun sesudah login, jadi tidak ada isi berbayar di HTML atau di file ini.
(() => {
  "use strict";
  const $ = (s, a = document) => a.querySelector(s), $$ = (s, a = document) => [...a.querySelectorAll(s)];
  const TEKS = JSON.parse($("#teks").textContent), hal = document.body.dataset.halaman;
  const DALAM = ["dashboard", "panduan", "baca", "video", "beres", "unduhan", "bantuan", "profil"].includes(hal);

  // ---------- alat kecil ----------
  // el("a", { class, href, onclick }, anak...). Teks selalu masuk sebagai teks, bukan HTML.
  function el(nama, atr, ...anak) {
    const e = document.createElement(nama);
    for (const [k, v] of Object.entries(atr || {})) { if (v == null || v === false) continue; if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v); }
    e.append(...anak.flat().filter((x) => x != null && x !== false));
    return e;
  }
  const tebal = (s) => String(s || "").split(/\*\*(.+?)\*\*/).map((x, i) => (i % 2 ? el("b", null, x) : x));
  function ik(nama) {
    const NS = "http://www.w3.org/2000/svg", s = document.createElementNS(NS, "svg"), u = document.createElementNS(NS, "use");
    s.setAttribute("class", "ik"); s.setAttribute("aria-hidden", "true"); u.setAttribute("href", "#i-" + nama); s.append(u);
    return s;
  }
  async function api(aksi, lain) {
    try {
      const r = await fetch("/api/akun", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi, ...lain }) });
      return await r.json();
    } catch { return { ok: false, error: "putus" }; }
  }
  function layar(nama) {
    $$("[data-layar]").forEach((x) => { x.hidden = x.dataset.layar !== nama; });
    const j = $(`[data-layar="${nama}"] h1[tabindex]`);
    if (j) j.focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  let waktuToast;
  function toast(t) { const x = $("[data-toast]"); x.textContent = t; x.classList.add("is-on"); clearTimeout(waktuToast); waktuToast = setTimeout(() => x.classList.remove("is-on"), 3200); }
  const kalimatSalah = (h) => (h.pesan || TEKS[h.error] || TEKS.putus).replace("{menit}", h.menit || 15);
  function pesan(form, teks, jenis) {
    const p = $("[data-pesan]", form);
    p.className = "akun-pesan" + (jenis ? " is-" + jenis : ""); p.textContent = teks || ""; p.hidden = !teks;
  }
  function tandaiSalah(form, ...nama) {
    $$("input", form).forEach((i) => i.removeAttribute("aria-invalid"));
    nama.forEach((n, i) => { const x = form.elements[n]; x.setAttribute("aria-invalid", "true"); if (!i) x.focus(); });
  }
  // ?ke=... di /masuk/ dan /buat-password/: sesudah masuk langsung ke cara update skill, ke Unduhan, atau ke daftar link (admin). Hanya alamat di daftar ini yang dikenal.
  const TUJUAN = { update: "/dashboard/bantuan/#update-skill", unduhan: "/dashboard/unduhan/", link: "/daftar-link/" }, ke = new URLSearchParams(location.search).get("ke");
  const tujuan = Object.hasOwn(TUJUAN, ke || "") ? TUJUAN[ke] : "/dashboard/";
  const masukLagi = (sebab) => {
    const q = new URLSearchParams(); if (sebab) q.set("sesi", sebab);
    if (sebab !== "keluar" && location.pathname + location.hash === TUJUAN.update) q.set("ke", "update");
    lupakan(); location.replace("/masuk/" + (q.size ? "?" + q : ""));
  };

  // Isi paket diingat 30 menit di tab ini saja, supaya pindah langkah tidak menunggu lagi. Hilang saat tab ditutup, keluar, atau sesi habis.
  const INGAT = "hm-isi", UMUR = 30 * 60000;
  function lupakan() { try { sessionStorage.removeItem(INGAT); } catch { /* mode privat */ } }
  function ingat(h) { try { sessionStorage.setItem(INGAT, JSON.stringify({ kapan: Date.now(), h })); } catch { /* penuh atau mode privat: selalu ambil dari server */ } }
  function ingatan() { try { const x = JSON.parse(sessionStorage.getItem(INGAT)); return x && Date.now() - x.kapan < UMUR ? x.h : null; } catch { return null; } }

  // Tombol simpan: sekali tekan, dengan putaran selama menunggu
  function pasangForm(nama, jalan) {
    const form = $(`[data-form="${nama}"]`);
    if (!form) return null;
    const t = $('[type="submit"]', form), asli = t.textContent; let sibuk = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (sibuk) return;
      sibuk = true; pesan(form, ""); tandaiSalah(form);
      t.setAttribute("aria-busy", "true"); const p = ik("putar"); p.classList.add("putar"); t.replaceChildren(p, "Sebentar…");
      try { await jalan(form.elements, form); } finally { sibuk = false; t.removeAttribute("aria-busy"); t.replaceChildren(asli); }
    });
    return form;
  }
  $$("[data-mata]").forEach((b) => b.addEventListener("click", () => {
    const lihat = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", lihat); b.setAttribute("aria-label", lihat ? "Sembunyikan password" : "Lihat password");
    $$('input[type="password"], input[data-sandi]', b.closest("form")).forEach((i) => { i.dataset.sandi = ""; i.type = lihat ? "text" : "password"; });
  }));
  const ulangi = (fn) => $$("[data-ulang]").forEach((b) => b.addEventListener("click", fn));

  // ---------- /masuk/ ----------
  function masuk() {
    const sebab = new URLSearchParams(location.search).get("sesi"), form = pasangForm("masuk", async (f, form) => {
      if (!f.email.value.trim() || !f.sandi.value) { pesan(form, TEKS.kosong); return tandaiSalah(form, ...["email", "sandi"].filter((n) => !f[n].value.trim())); }
      const h = await api("masuk", { email: f.email.value, sandi: f.sandi.value });
      if (h.ok) return location.assign(tujuan);
      if (h.error === "blokir") return layar("blokir");
      $("[data-bikin]").hidden = h.error !== "kunci";
      pesan(form, kalimatSalah(h), h.error === "kunci" || h.error === "sibuk" ? "info" : "");
      if (h.error === "salah") tandaiSalah(form, "sandi", "email");
    });
    if (sebab === "habis") pesan(form, TEKS.sesiHabis, "info");
    if (sebab === "keluar") pesan(form, TEKS.keluar, "ok");
    if (sebab) history.replaceState(null, "", "/masuk/");
    else api("cek").then((h) => { if (h.ok) location.replace(tujuan); });
  }

  // ---------- /lupa/ ----------
  function lupa() {
    let alamat = "", sisa = 0;
    const tombol = $("[data-kirim-ulang]"), kotak = $('[data-layar="terkirim"]');
    function hitung() {
      tombol.disabled = sisa > 0; tombol.textContent = sisa > 0 ? `Kirim ulang dalam ${sisa} detik` : "Kirim ulang";
      if (sisa-- > 0) setTimeout(hitung, 1000);
    }
    const mulai = () => { sisa = 60; hitung(); };
    pasangForm("lupa", async (f, form) => {
      alamat = f.email.value.trim().toLowerCase();
      const h = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(alamat) ? await api("lupa", { email: alamat }) : { error: "email" };
      if (!h.ok) { pesan(form, kalimatSalah(h), h.error === "sibuk" ? "info" : ""); if (h.error === "email") tandaiSalah(form, "email"); return; }
      $("[data-email]").textContent = alamat; layar("terkirim"); mulai();
    });
    tombol.addEventListener("click", async () => {
      tombol.disabled = true; tombol.textContent = "Lagi ngirim…"; pesan(kotak, "");
      const h = await api("lupa", { email: alamat });
      if (h.ok) { toast("Link-nya udah dikirim ulang."); return mulai(); }
      pesan(kotak, kalimatSalah(h), "info"); sisa = 0; hitung();
    });
  }

  // ---------- /buat-password/ ----------
  const samaKah = (f) => f.sandi.value && f.sandi.value === f.ulang.value;
  function cekBaru(f, form) {   // true kalau dua password baru sudah layak dikirim
    if ([...f.sandi.value].length < 8) { pesan(form, "Password minimal 8 karakter."); tandaiSalah(form, "sandi"); return false; }
    if (!samaKah(f)) { pesan(form, TEKS.beda); tandaiSalah(form, "ulang"); return false; }
    return true;
  }
  function buat() {
    const tanda = location.hash.slice(1);
    const form = pasangForm("buat", async (f, form) => {
      if (!cekBaru(f, form)) return;
      const h = await api("buat", { tanda, sandi: f.sandi.value });
      if (h.ok) return location.replace(tujuan);
      if (h.error === "link") return layar("habis");
      if (h.error === "blokir") return layar("blokir");
      pesan(form, kalimatSalah(h)); if (h.error === "sandi") tandaiSalah(form, "sandi");
    });
    form.addEventListener("input", () => {
      const f = form.elements;
      $('[data-syarat="panjang"]').classList.toggle("is-ok", [...f.sandi.value].length >= 8);
      $('[data-syarat="sama"]').classList.toggle("is-ok", !!samaKah(f));
    });
    async function cek() {
      layar("muat");
      const h = tanda ? await api("cek-link", { tanda }) : { error: "link" };
      if (h.ok) { form.elements.email.value = h.email; return layar("form"); }
      layar(h.error === "link" ? "habis" : h.error === "blokir" ? "blokir" : "gagal");
    }
    ulangi(cek); addEventListener("hashchange", () => location.reload()); cek();
  }

  // ---------- /berhenti-email/ ----------
  function berhenti() {
    const tanda = location.hash.slice(1);
    pasangForm("berhenti", async (f, form) => {
      const h = await api("berhenti", { tanda });
      if (h.ok) { $("[data-email]").textContent = h.email; return layar("beres"); }
      if (h.error === "link") return layar("habis");
      pesan(form, kalimatSalah(h), h.error === "sibuk" ? "info" : "");
    });
    addEventListener("hashchange", () => location.reload());
    if (!tanda) layar("habis");
  }

  // ---------- tanda selesai (disimpan di browser ini saja) ----------
  const KUNCI = "hm-selesai";
  const selesai = () => { try { return JSON.parse(localStorage.getItem(KUNCI)) || []; } catch { return []; } };
  function setSelesai(n, ya) { try { localStorage.setItem(KUNCI, JSON.stringify([...new Set(selesai().filter((x) => x !== n).concat(ya ? n : []))])); } catch { /* mode privat: tandanya hilang saat ditutup */ } }

  // ---------- potongan bersama ----------
  const detik = (s) => String(s).split(":").reduce((a, b) => a * 60 + +b, 0);
  const gambar = (v) => el("img", { src: `/api/unduh?f=gambar-${v.n}`, alt: "", decoding: "async", onerror: (e) => e.target.remove() });
  // Langkah 0 = Baca dulu, langkah 1 dan seterusnya = video
  const semua = (video) => [{ n: 0, ...TEKS.nol }, ...video];
  const alamat = (n, video) => (n === 0 ? "/dashboard/baca/" : video.some((v) => v.n === n) ? `/dashboard/video/?v=${n}` : "/dashboard/beres/");
  const kini = (video) => { const s = selesai(); return semua(video).find((l) => !s.includes(l.n)); };   // langkah pertama yang belum selesai
  function isiMaju(video) {
    const s = selesai(), l = semua(video), n = l.filter((x) => s.includes(x.n)).length, menit = 2 + Math.round(video.reduce((a, v) => a + detik(v.durasi), 0) / 60);
    $("[data-bar]").replaceChildren(...l.map((x) => el("i", { class: s.includes(x.n) ? "is-selesai" : null })));
    $("[data-kemajuan]").textContent = !n ? `Belum mulai · ${l.length} langkah, sekitar ${menit} menit` : n < l.length ? `${n} dari ${l.length} langkah selesai` : "Semua langkah selesai";
    return n;
  }
  function isiTahap(video, di) {
    const s = selesai();
    $("[data-tahap]").replaceChildren(...semua(video).map((l) => { const ya = s.includes(l.n); return el("a", { href: alamat(l.n, video), class: ya ? "is-selesai" : null, "aria-current": l.n === di ? "step" : null, "aria-label": `Langkah ${l.n}: ${l.judul}${ya ? ", selesai" : ""}` },
      ya && l.n !== di ? ik("cek") : String(l.n), el("span", null, l.pendek || l.judul)); }));
  }
  const lipat = (arr) => el("div", { class: "lipat" }, arr.map(([j, s]) => el("details", null, el("summary", null, el("span", null, j), ik("turun")), el("p", null, tebal(s)))));
  async function salin(teks, label) {
    try { await navigator.clipboard.writeText(teks); } catch { return toast(TEKS.tidakTersalin); }
    const asli = label.dataset.asli || (label.dataset.asli = label.textContent);
    label.textContent = "Tersalin"; clearTimeout(label.t); label.t = setTimeout(() => { label.textContent = asli; }, 1800);
  }
  const barisSalin = ([t, s]) => el("li", null, el("span", { class: "teks-dua" }, el("b", null, t), el("span", null, s)),
    el("button", { class: "btn btn--kuning btn--kecil", type: "button", "aria-label": "Salin: " + t, onclick: (e) => salin(t, e.currentTarget) }, "Salin"));
  const tanpaDobel = (arr) => arr.filter((x, i) => arr.findIndex((y) => y[0] === x[0]) === i);   // masalah atau kalimat yang sama muncul sekali saja

  // nomor versi, isi versi baru, ukuran zip, dan tombol salin prompt update, di halaman mana pun yang memakainya
  function isiVersi(isi) {
    $$("[data-versi]").forEach((x) => { x.textContent = isi.versi; }); $$("[data-ukuran]").forEach((x) => { x.textContent = isi.ukuranZip; });
    $$("[data-baru]").forEach((x) => { x.textContent = isi.baru.charAt(0).toUpperCase() + isi.baru.slice(1); });
    $$("[data-prompt]").forEach((x) => x.addEventListener("click", () => salin(isi.promptUpdate, $("span", x))));
    if (isi.beta) {   // kartu versi beta cuma muncul kalau isi.json punya "beta"
      $$("[data-beta]").forEach((x) => { x.hidden = false; }); $$("[data-beta-isi]").forEach((x) => { x.textContent = isi.beta[x.dataset.betaIsi]; });
      $$("[data-prompt-beta]").forEach((x) => x.addEventListener("click", () => salin(isi.beta.prompt, $("span", x))));
    }
  }

  // ---------- /dashboard/ ----------
  function dashboard({ akun, isi }) {
    const nama = akun.nama.split(/\s+/)[0], n = isiMaju(isi.video);
    $("[data-sapa]").textContent = nama ? `Halo, ${nama}!` : "Halo!";
    $("[data-tombol]").textContent = !n ? "Buka panduan" : kini(isi.video) ? "Lanjutkan panduan" : "Buka lagi panduan";
    isiVersi(isi);
  }

  // ---------- /dashboard/panduan/ ----------
  function panduan({ isi: { video } }) {
    const s = selesai(), k = kini(video), n = isiMaju(video), waktu = (l) => (l.n ? "Video " : "") + l.durasi;
    $("[data-beres]").hidden = !!k;
    $("[data-jalur]").replaceChildren(...semua(video).map((l) => {
      const ya = s.includes(l.n), ini = l === k || (k && k.n === l.n), nomor = el("span", { class: "nomor" + (ya ? " is-selesai" : ini ? " is-kini" : ""), "aria-hidden": "true" }, ya ? ik("cek") : String(l.n));
      if (ini) return el("li", null, nomor, el("div", { class: "kartu jalur-kini" }, el("span", { class: "jalur-gambar" + (l.n ? "" : " jalur-gambar--nol") }, l.n ? gambar(l) : $("[data-muka]").content.cloneNode(true)),
        el("div", { class: "jalur-isi" }, el("p", { class: "jalur-ket" }, `${n ? "Lanjut" : "Mulai"} di sini · ${waktu(l)}`), el("h2", null, l.judul), el("p", { class: "redup" }, l.hasil),
          el("a", { class: "btn btn--buy btn--lg", href: alamat(l.n, video) }, l.n ? `Tonton video ${l.n}` : "Baca sekarang"))));
      return el("li", null, nomor, el("a", { class: "jalur-baris", href: alamat(l.n, video), "aria-label": `Langkah ${l.n}: ${l.judul}, ${waktu(l)}${ya ? ", selesai" : ""}` }, el("span", { class: "teks-dua" }, el("b", null, l.judul), el("span", null, waktu(l) + (ya ? " · selesai" : ""))), ik("kanan")));
    }));
  }

  // ---------- /dashboard/baca/ (langkah 0) ----------
  function baca({ isi: { video } }) {
    isiTahap(video, 0);
    $("[data-maju]").addEventListener("click", () => setSelesai(0, true));
  }

  // ---------- /dashboard/video/ ----------
  function nonton({ isi }) {
    const { video } = isi, minta = +new URLSearchParams(location.search).get("v"), s = selesai();
    const v = video.find((x) => (minta ? x.n === minta : !s.includes(x.n))) || video[0], p = $("[data-pemutar]"), sumber = `/api/unduh?f=video-${v.n}`;
    document.title = `${v.n}. ${v.judul} · Harinesia Motion`;
    $("[data-ke]").textContent = `Video ${v.n} dari ${video.length} · ${v.durasi}`; $("[data-judul]").textContent = v.judul; $("[data-hasil]").textContent = v.hasil;
    // Link video cuma berlaku 3 jam. Kalau habis di tengah jalan, minta lagi dan lanjut dari menit yang sama.
    let coba = 0, posisi = 0;
    p.addEventListener("timeupdate", () => { if (p.currentTime) { posisi = p.currentTime; coba = 0; } });
    p.addEventListener("error", async () => {
      if (coba++ >= 2) return pesan($(".nonton-utama"), TEKS.videoGagal);
      const h = await api("cek");
      if (h.error === "masuk-lagi") return masukLagi("habis");
      const main = posisi > 0;
      p.addEventListener("loadedmetadata", () => { p.currentTime = posisi; if (main) p.play().catch(() => {}); }, { once: true });
      p.src = sumber + "&ulang=" + Date.now();
    });
    p.poster = `/api/unduh?f=gambar-${v.n}`; p.src = sumber; p.setAttribute("aria-label", `Video ${v.n}: ${v.judul}`);
    // Satu tombol: menandai video ini selesai, lalu pindah ke langkah berikutnya
    const lanjut = video.find((x) => x.n === v.n + 1), t = $("[data-maju]");
    function segar() {
      const ya = selesai().includes(v.n);
      $("span", t).textContent = lanjut ? `${ya ? "Lanjut" : "Selesai, lanjut"} video ${lanjut.n}` : ya ? "Lanjut bikin videomu" : "Selesai semua";
      isiTahap(video, v.n);
    }
    t.href = alamat(v.n + 1, video); $("[data-mundur]").href = alamat(v.n - 1, video);
    t.addEventListener("click", () => setSelesai(v.n, true)); p.addEventListener("ended", () => { setSelesai(v.n, true); segar(); }); segar();
    const zip = v.pakaiZip && el("li", { class: "salin-zip" }, el("span", { class: "teks-dua" }, el("b", null, "harinesia-motion.zip"), el("span", null, `Versi ${isi.versi} · ${isi.ukuranZip} · jangan diekstrak`)), el("a", { class: "btn btn--kecil", href: "/api/unduh?f=zip" }, "Unduh"));
    const pakai = [zip, ...v.kalimat.map(barisSalin)].filter(Boolean);
    $("[data-dipakai]").hidden = !pakai.length; $("[data-kalimat]").replaceChildren(...pakai);
    $("[data-macet-blok]").hidden = !v.macet.length; $("[data-macet]").replaceChildren(lipat(v.macet));
  }

  // ---------- /dashboard/beres/, /dashboard/unduhan/, /dashboard/bantuan/ ----------
  function beres({ isi }) { $("[data-kalimat]").replaceChildren(...isi.kalimat.map(barisSalin)); }
  function unduhan({ isi }) {
    isiVersi(isi);
    $("[data-dokumen]").replaceChildren(...isi.dokumen.map((x) => el("li", null, ik("berkas"), el("span", { class: "teks-dua" }, el("b", null, x.judul), el("span", null, x.ket)),
      el("a", { class: "btn btn--kecil", href: "/api/unduh?f=" + encodeURIComponent(x.id), target: "_blank", rel: "noopener", "aria-label": "Buka " + x.judul }, "Buka"))));
  }
  function bantuan({ isi }) {
    const { video } = isi; isiVersi(isi);
    $("[data-macet]").replaceChildren(lipat(tanpaDobel(video.flatMap((v) => v.macet))));
    $("[data-kalimat]").replaceChildren(...tanpaDobel(video.flatMap((v) => v.kalimat)).map(barisSalin));
  }

  // ---------- /profil/ ----------
  function profil({ akun }) {
    const BULAN = "Januari Februari Maret April Mei Juni Juli Agustus September Oktober November Desember".split(" "), m = /^(\d{4})-(\d\d)-(\d\d)/.exec(akun.tanggal);
    const baris = [["Nama", akun.nama || "-"], ["Email login", akun.email], ["Produk", akun.produk], ["Tanggal beli", m ? `${+m[3]} ${BULAN[m[2] - 1]} ${m[1]}` : akun.tanggal || "-"]];
    $("[data-akun]").replaceChildren(...baris.map(([a, b]) => el("div", null, el("dt", null, a), el("dd", null, b))));
    const form = pasangForm("ganti", async (f, form) => {
      if (!f.lama.value) { pesan(form, TEKS.kosong); return tandaiSalah(form, "lama"); }
      if (!cekBaru(f, form)) return;
      const h = await api("ganti", { lama: f.lama.value, sandi: f.sandi.value });
      if (h.ok) { form.reset(); f.email.value = akun.email; return pesan(form, TEKS.tersimpan, "ok"); }
      if (h.error === "masuk-lagi") return masukLagi("habis");
      pesan(form, h.error === "salah" ? TEKS.lamaSalah : kalimatSalah(h), h.error === "kunci" || h.error === "sibuk" ? "info" : "");
      if (h.error === "salah") tandaiSalah(form, "lama");
      if (h.error === "sandi") tandaiSalah(form, "sandi");
    });
    form.elements.email.value = akun.email;
    $("[data-keluar]").addEventListener("click", async () => { const h = await api("keluar"); if (h.ok) masukLagi("keluar"); else toast(TEKS.putus); });
  }

  // ---------- mulai ----------
  function tampil(h) {
    const i = $("[data-inisial]"); i.textContent = (h.akun.nama || h.akun.email).slice(0, 1).toUpperCase();
    ({ dashboard, panduan, baca, video: nonton, beres, unduhan, bantuan, profil })[hal](h);
    layar("isi");
    const t = location.hash.length > 1 && document.getElementById(location.hash.slice(1));   // isinya baru tampil sekarang, jadi lompatnya juga sekarang
    if (t) t.scrollIntoView({ behavior: "instant" });
  }
  async function buka() {
    const lama = ingatan();
    if (lama) tampil(lama); else layar("muat");
    const h = await api("data");
    if (h.error === "masuk-lagi") return masukLagi("habis");
    if (h.error === "blokir") { lupakan(); return layar("blokir"); }
    if (h.ok) ingat(h);
    if (!lama) h.ok ? tampil(h) : layar("gagal");
  }
  if (DALAM) {
    ulangi(buka); buka();
    addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });   // tombol kembali sesudah keluar tidak menampilkan isi lama
  } else { lupakan(); ({ masuk, lupa, "buat-password": buat, "berhenti-email": berhenti })[hal](); }
})();

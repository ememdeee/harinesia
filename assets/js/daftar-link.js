// /daftar-link/: daftar link pendek. Datanya dari /api/akun { aksi: "link" }, yang cuma menjawab akun admin.
(() => {
  "use strict";
  const status = document.querySelector("[data-status]"), wadah = document.querySelector("[data-isi]");
  function el(nama, atr, ...anak) {   // teks selalu masuk sebagai teks, bukan HTML
    const e = document.createElement(nama);
    for (const [k, v] of Object.entries(atr || {})) k.startsWith("on") ? e.addEventListener(k.slice(2), v) : e.setAttribute(k, v);
    e.append(...anak.flat().filter((x) => x != null && x !== false));
    return e;
  }
  async function api(aksi) {
    try { return await (await fetch("/api/akun", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aksi }) })).json(); } catch { return { error: "putus" }; }
  }
  function kabar(teks, tombol) { wadah.hidden = true; wadah.replaceChildren(); status.hidden = false; status.replaceChildren(teks, el("br"), tombol); }
  const tombolKeluar = (label) => el("button", { type: "button", class: "kedua", onclick: async () => { if ((await api("keluar")).ok) location.replace("/masuk/?ke=link"); } }, label);

  function tombolSalin(teks, label, kelas) {
    let jeda;
    return el("button", { type: "button", class: kelas, onclick: async (e) => {
      const t = e.currentTarget; let ok = true;
      try { await navigator.clipboard.writeText(teks); } catch { ok = false; }
      t.textContent = ok ? "Tersalin" : "Gagal menyalin"; clearTimeout(jeda); jeda = setTimeout(() => { t.textContent = label; }, 1600);
    } }, label);
  }
  const tanggal = (t) => new Date(t + "T00:00:00Z").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  function baris(l) {
    const isi = [["Tujuan", l.tujuan], ["Source", l.source], ["Medium", l.medium], ["Campaign", l.campaign], ["Content", l.content], ["Term", l.term], ["Dibuat", tanggal(l.dibuat)]];
    return el("li", { class: "link" },
      el("div", { class: "apa" }, el("h3", null, el("span", { class: "dom" }, "harinesia.id"), "/" + l.kode), el("p", null, el("b", null, l.nama + "."), " " + l.pasang)),
      el("dl", null, isi.filter(([, v]) => v).map(([k, v]) => el("div", null, el("dt", null, k), el("dd", null, v)))),
      el("div", { class: "aksi" }, tombolSalin(l.pendek, "Salin link", "utama"), tombolSalin(l.panjang, "Salin link panjang", "kedua")));
  }
  const alinea = (tebal, teks) => el("p", null, tebal && el("b", null, tebal + " "), teks);
  function tampil(daftar) {
    document.title = "Daftar link Harinesia";
    wadah.replaceChildren(
      el("div", { class: "atas" }, el("h1", null, "Daftar link Harinesia"), tombolKeluar("Keluar")),
      el("p", { class: "intro" }, daftar.length + " link pendek. Tiap link menuju halamannya sambil membawa UTM, jadi asal pengunjung dan order langsung kecatat."),
      ...[...new Set(daftar.map((l) => l.kelompok))].map((k) => el("section", null, el("h2", null, k), el("ul", null, daftar.filter((l) => l.kelompok === k).map(baris)))),
      el("section", { class: "catatan" },
        el("h2", null, "Pakai yang mana?"), alinea("Link pendek", "buat bio, story, chat, dan apa pun yang dilihat atau diketik orang."), alinea("Link panjang", "buat kolom URL di Meta Ads. Isinya sama, tapi langsung ke halaman tanpa redirect."),
        el("h2", null, "Lihat hasilnya"), alinea("Pengunjung:", "Umami atau GA4, lihat per source dan medium."), alinea("Order:", "Lynk.id, Statistics, kartu URL Param Overview, filter Purchased."),
        el("h2", null, "Butuh link baru?"), alinea("", "Bilang ke Claude, misalnya: “tambah link buat promo Ramadan di story”. Halaman ini ikut berubah, dan linknya aktif sesudah di-push.")));
    status.hidden = true; wadah.hidden = false;
  }
  async function buka() {
    const h = await api("link");
    if (h.ok) return tampil(h.link);
    if (h.error === "masuk-lagi") return location.replace("/masuk/?ke=link");
    if (h.error === "bukan-admin" || h.error === "blokir") return kabar("Halaman ini khusus admin. Akun yang lagi masuk bukan admin.", tombolKeluar("Masuk pakai akun lain"));
    kabar("Daftarnya belum kebuka. Cek internetmu, terus coba lagi.", el("button", { type: "button", class: "kedua", onclick: () => location.reload() }, "Coba lagi"));
  }
  buka();
  addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });   // tombol kembali sesudah keluar tidak menampilkan isi lama
})();

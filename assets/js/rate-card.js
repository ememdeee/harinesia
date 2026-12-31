// Halaman /rate-card/: penggeser views di bagian Garansi. Tanpa JS, tiga kartunya tetap terbaca semua.
(function () {
  var akar = document.querySelector('[data-rc-garansi]');
  var alat = akar && akar.querySelector('[data-rc-ukur]');
  if (!alat) return;
  var geser = alat.querySelector('input'), angka = alat.querySelector('[data-rc-angka]');
  var gelembung = alat.querySelector('[data-rc-gelembung]');
  var zona = akar.querySelectorAll('[data-rc-zona]');
  var kini = -1;

  // penggesernya memakai skala log (10 rb sampai 20 jt), jadi angkanya dibulatkan biar enak dibaca
  function teks(v) {
    if (v >= 1e6) return (v / 1e6).toFixed(v < 1e7 ? 1 : 0).replace('.', ',').replace(',0', '') + ' jt';
    var rb = v / 1000;
    return (rb >= 100 ? Math.round(rb / 10) * 10 : Math.round(rb)) + ' rb';
  }
  function perbarui() {
    var p = +geser.value, z = p < 5 ? 0 : p < 6 ? 1 : 2;
    // pembulatan nggak boleh menyeberang batas: 996 rb jangan tampil "1000 rb"
    var v = Math.pow(10, p);
    if (z === 0) v = Math.min(v, 99000);
    if (z === 1) v = Math.min(v, 990000);
    angka.textContent = teks(v);
    geser.setAttribute('aria-valuetext', angka.textContent + ' views: ' + zona[z].querySelector('h3').textContent);
    if (z === kini) return;
    kini = z;
    akar.setAttribute('data-zona', z);
    gelembung.textContent = zona[z].getAttribute('data-gelembung');
    for (var i = 0; i < zona.length; i++) zona[i].classList.toggle('is-kini', i === z);
  }
  alat.hidden = false;
  geser.addEventListener('input', perbarui);
  // kartunya juga bisa diketuk: penggesernya pindah ke tengah zona itu
  for (var i = 0; i < zona.length; i++) (function (el, nilai) {
    el.addEventListener('click', function () { geser.value = nilai; perbarui(); });
  })(zona[i], [4.6, 5.5, 6.7][i]);
  perbarui();
})();

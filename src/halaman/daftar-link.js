// Template /daftar-link/: daftar link pendek, khusus admin.
// HTML ini publik, jadi daftarnya TIDAK boleh ditulis di sini: assets/js/daftar-link.js mengambilnya dari /api/akun sesudah login.
module.exports = function daftarLink() {
  return `<!doctype html>
<!-- File ini dibuat otomatis oleh build.js dari src/halaman/daftar-link.js. Jangan edit file ini. -->
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="same-origin">
<title>Khusus admin · Harinesia</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/assets/css/daftar-link.css">
<script src="/assets/js/daftar-link.js" defer></script>
</head>
<body>
<main>
  <p class="status" role="status" data-status>Sebentar, lagi ngecek akunmu…</p>
  <div data-isi hidden></div>
</main>
<noscript><p>Halaman ini butuh JavaScript.</p></noscript>
</body>
</html>
`;
};

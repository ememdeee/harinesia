# Harinesia

Situs harinesia.id. Cara kerja lengkapnya di `README.md`; baca bagian yang relevan sebelum mengubah sesuatu.

## Link yang disebar

Setiap kali pemilik butuh link (bio, story, chat, iklan, promo, kolaborasi), jangan tulis UTM manual. Pakai link pendek:

1. Cek `data/link.json`. Kalau sudah ada yang cocok, berikan link itu.
2. Kalau belum, tambah satu baris di `data/link.json` sesuai README bagian "Link pendek", lalu jalankan `node build.js` dan `node alat/uji-link.js`. Halaman daftar `harinesia.id/daftar-link/` (wajib login admin) ikut diperbarui sesudah push. Jangan menulis isi daftarnya di HTML atau JS publik.
3. Link baru aktif sesudah di-push. Sampaikan itu, dan berikan link jadinya (`harinesia.id/<kode>`; untuk Meta Ads, link panjangnya).

Saat merencanakan iklan atau promo, tawarkan kode link untuk tiap tempat pasangnya.

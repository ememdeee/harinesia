# Situs Harinesia

Website statik untuk Harinesia. Konten ada di file JSON, lalu `build.js` mengubahnya jadi HTML biasa. Tanpa backend, tanpa CMS, dan tanpa `npm install`.

| Halaman | Dibuat dari | URL |
|---|---|---|
| Panduan (halaman jualan, prioritas) | `data/panduan.json` | `/panduan/` |
| Home | `data/beranda.json` | `/` |
| Kebijakan Privasi | `data/privasi.json` | `/privasi/` |
| Syarat & Ketentuan | `data/syarat.json` | `/syarat/` |
| 404 | `data/situs.json` → `halaman404` | otomatis di Netlify, Cloudflare Pages, dan Vercel |

## Edit konten

1. Edit file di folder `data/`:
   - `situs.json`: **link beli**, akun sosial, email kontak, angka statistik, dan pengaturan (sorotan placeholder, index Google, domain).
   - `produk.json`: nama produk, harga, isi paket, bonus, dan pembayaran. Dipakai di dua halaman sekaligus.
   - `panduan.json` dan `beranda.json`: semua teks per halaman, daftar video, modul, FAQ, dll.
   - `rate-card.json`: harga, angka akun, garansi, dan FAQ kerja sama brand (lihat **Rate card**).
2. Jalankan build:

   ```bash
   node build.js           # sekali
   node build.js --watch   # build ulang otomatis tiap file disimpan (enak dipakai bareng Live Server)
   ```

**Kalau perubahan JSON nggak muncul di halaman, berarti build-nya belum jalan.** Paling praktis, buka terminal VS Code (Ctrl+`) lalu biarkan `node build.js --watch` menyala selama kamu mengedit. Setiap JSON disimpan, HTML dibuat ulang dan Live Server ikut refresh.

`index.html`, `panduan/index.html`, `rate-card/index.html`, dan `404.html` adalah **hasil build**. Jangan edit langsung, karena bakal tertimpa build berikutnya.

### Format teks di JSON

| Tulis | Hasil |
|---|---|
| `**tebal**` | **tebal** |
| `==kata==` | caption merah bergaris ala video Harinesia |
| `[teks](https://...)`, `[teks](../syarat/)`, `[teks](mailto:...)` | link (link keluar otomatis dibuka di tab baru) |
| `[TEKS APA PUN]` | placeholder yang disorot kuning sampai diganti |
| `\n` | pindah baris |
| `{produk.nama}`, `{produk.harga}`, `{statistik.likesTikTok}` | diisi otomatis dari `produk.json` / `situs.json` |

Kosongkan sebuah isian (`""`) kalau barisnya nggak dipakai, misalnya `hargaNormal` kalau nggak ada harga coret. Baris itu otomatis hilang dari halaman.

### Link pembelian (Link ID)

Di `data/situs.json`:

```json
"linkBeli": "https://link-pembelian-yang-asli",
```

Lalu `node build.js`. Semua tombol beli (header, hero, kartu harga, penutup, bar bawah di HP) langsung pakai link itu dengan label `labelBeli`. Selama masih `"#"`, tombol tetap tampil "Beli sekarang" (`labelBeliBelumAda`), tapi kalau diklik cuma muncul pesan `pesanBeliBelumAda`.

### Tambah atau ganti video

> **ATURAN WAJIB: di web cuma boleh animasi baru.** Artinya video kalender No 69 ke atas (tayang mulai 5 Nov 2026, rig karakter baru). Animasi lama (No 68 ke bawah) jangan dipasang, berapa pun views-nya. Section Contoh (Panduan) berisi 8 video dan Home berisi 6 video, semuanya animasi baru dengan views TikTok terbesar, urut dari yang terbesar. Susun ulang tiap update stat.

Di `panduan.json` (bagian `contoh.video`) atau `beranda.json` (bagian `video.video`):

```json
{ "youtube": "ID_SHORTS", "gambar": "nama-gambar", "views": "12 rb", "judul": "..." }
```

Thumbnail diambil dari `assets/img/v-nama-gambar-360.webp` (dan `-540.webp` untuk layar tajam), ukuran 9:16. Kalau filenya belum ada, build tetap jalan pakai thumbnail YouTube dan memberi peringatan.

### Video di hero

Hero memutar klip pendek dari video Harinesia, gantian ganti topik kayak geser video di TikTok. Klip berikutnya naik dari bawah, dan maskot bereaksi tiap ganti topik (gelembungnya ganti kata, kepalanya geleng).

- **Panduan**: klipnya diputar di layar HP, dengan bar progres per topik di bawahnya. Ketuk HP buat lompat ke topik berikutnya.
- **Home**: dua kartu di kiri-kanan maskot memutar klip sendiri-sendiri. Kartu kiri dapat topik ke-1, 3, 5; kartu kanan ke-2, 4, 6.

Daftar klipnya ada di bagian `hero` → `topik` pada `panduan.json` / `beranda.json`:

```json
"topik": [
  { "klip": "klip-pelangi", "gelembung": "kok bisa?" },
  { "klip": "klip-jendela", "gelembung": "lho, bolong?" }
]
```

- `klip` = file `assets/video/<klip>.mp4`, plus posternya `<klip>-360.webp` dan `<klip>-540.webp`. Klip pertama juga jadi gambar yang tampil sebelum videonya jalan.
- `gelembung` = kata maskot pas topik itu muncul.

Klip tanpa suara, 100–180 KB per buah, baru diunduh setelah halaman selesai dimuat dan bagiannya kelihatan, dan berhenti kalau discroll lewat. Pengunjung yang memilih "kurangi gerakan" atau mode hemat data cuma lihat poster + tombol play (ketuk buat muter).

**Bikin atau ganti klip.** Pakai `alat/klip-video.py` (Python 3). Sekali saja, pasang paketnya:

```bash
python -m venv .venv-alat
.venv-alat/Scripts/python -m pip install yt-dlp imageio-ffmpeg pillow   # Mac/Linux: .venv-alat/bin/python
```

Lalu potong dari ID Shorts (atau file `.mp4` dari tim video, hasilnya lebih bersih), mis. mulai detik ke-0,5 sepanjang 4,6 detik:

```bash
.venv-alat/Scripts/python alat/klip-video.py 7-3_2FWEih0 klip-pelangi --mulai 0.5 --durasi 4.6
```

Hasilnya langsung masuk `assets/video/`. Tambahkan namanya di `topik`, lalu `node build.js`.

### Rate card (`/rate-card/`)

Halaman harga kerja sama buat brand. Isinya `data/rate-card.json`, tampilannya `assets/css/rate-card.css` dan `assets/js/rate-card.js`.

- **Memperbarui angka:** ganti `tanggal`, `angka.akun`, `angka.tigapuluh`, dan `video.video`. `tigapuluh.views` diurutkan dari yang terbesar dan cuma berisi video 100 rb ke atas; `sejuta` = berapa yang tembus 1 juta. Kalau jumlahnya nggak cocok dengan `legenda`, build berhenti dan bilang.
- **Mengganti harga:** cari `789.000` di `data/rate-card.json` (harga, meta, pesan WA, garansi), lalu samakan tab **Admin Info** di Google Sheet.
- Tombol WhatsApp memakai `wa.nomor`; isi pesannya `wa.pesan` dan `wa.pesanCustom`. Tiap klik tercatat sebagai event `klik-wa`.
- Preview link di WhatsApp memakai `assets/img/og-rate-card.jpg` (1200x630, `meta.gambarShare`). Kalau harganya berubah, gambar ini harus dibuat ulang karena harganya tertulis di situ.

### Popup pengumpul data (Panduan): saklar newsletter / kupon / mati

`data/panduan.json` → `popup.aktif` menentukan popup yang tampil, lalu `node build.js`:

| Nilai | Hasil |
|---|---|
| `"newsletter"` (sekarang) | popup "dapat kabar terbaru" (blok `newsletter`), tanpa kupon. Sesudah daftar muncul "Sip, kamu udah masuk daftar!" |
| `"kupon"` | popup kupon 15% (blok `kupon`, dijelaskan di bawah). Kode kupon tetap disimpan, tinggal dinyalakan lagi |
| `"mati"` | tanpa popup |

Dua-duanya memakai mekanisme yang sama (waktu muncul, cek email, Google Sheet tab **Newsletter**; beda di kolom Sumber). Event statistik `kupon-*` membawa `popup` (newsletter/kupon) supaya bisa dibedakan. Cek tampilannya di `/panduan/?kupon`.

### Counter "Terjual X dari 100"

> Disembunyikan sejak 24 Des 2026 (`terjual: ""`), diganti hitung mundur.

Di `data/produk.json`: ubah `terjual` (mis. `47` → `52`) sesuai pesanan di Lynk.id, lalu `node build.js` dan push. Muncul di hero, kartu harga, dan bar bawah HP. `kuota` = 100, `terjual: ""` menyembunyikan counter. Kalau slot habis, lihat bagian hitung mundur di bawah.

### Hitung mundur harga perkenalan

Di `data/produk.json` → `promo`. `berakhir` = saat harga balik ke `hargaNormal` (sekarang `2027-01-01T00:00:00+07:00`, jadi hari terakhirnya 31 Desember 23.59 WIB). Tampil di pita atas (Home dan Panduan), kartu harga, dan bar beli HP.

- **Pas waktunya habis**, web otomatis menampilkan `hargaNormal`; hitung mundur, counter, dan tulisan promo hilang, tanpa build ulang.
- **Harga di Lynk.id tetap diganti manual** di jam yang sama.
- **Mau berhentiin promo lebih cepat**: ganti `promo.aktif` jadi `false`, `node build.js`, push, lalu ganti harga di Lynk.id.
- **Cek tampilan sesudah promo** di komputer sendiri: `/panduan/?promo=habis` (cuma jalan di localhost).
- Kalau tanggalnya diubah, ubah juga tulisan "31 Desember" di `produk.json` dan `panduan.json` → `penutup`.

### Testimoni pembeli (Panduan)

Teks, angka views, dan daftar video ada di `data/testimoni.json`; gambar di `assets/img/testi/`; gaya di `assets/css/testi.css`. Ada 3 desain:

| Versi | Posisi | Halaman uji (noindex) |
|---|---|---|
| 1 · dua kartu | setelah hero | `/panduan-testi-v1/` |
| 2 · studi kasus + screenshot (**dipakai sekarang**) | setelah Contoh | `/panduan-testi-v2/` |
| 3 · gaya chat WhatsApp + kutipan di kartu harga | sebelum Harga | `/panduan-testi-v3/` |

Ganti versi di `/panduan/`: ubah `testi: 2` di baris `panduan` pada `build.js` (hapus `testi` buat tanpa testimoni), lalu `node build.js`. Angka views ditulis manual, jadi update sesekali dan ganti tanggal di `dicek`.

### Popup kupon 15% (Panduan)

> Sedang dimatikan selama harga perkenalan. Nyalakan lewat `popup.aktif = "kupon"`.

Popup muncul **sekali**, setelah pengunjung scroll sampai bagian "Resep 60 detik" **dan** sudah minimal 25 detik di halaman. Pengunjung isi nama & email, datanya masuk ke Google Sheet (tab **Newsletter**), lalu kode kuponnya tampil dengan tombol "Salin" dan "Pakai sekarang" (ke link beli).

- **Kode kupon**: diambil langsung dari Google Sheet (tab **Kupon**, baris paling bawah) tiap ada yang daftar, dan diganti dari halaman `/buat-kupon/` (lihat di bawah), tanpa build atau push. `data/panduan.json` → `kupon.kode` cuma **kode cadangan**, dipakai kalau tab Kupon masih kosong atau Sheet lagi nggak bisa dihubungi. Dua-duanya harus sudah dibuat di checkout Lynk.id.
- **Kapan muncul**: `kupon.munculDiBagian` (id bagian), `kupon.munculSetelahDetik`, dan `kupon.jedaHari` (kalau ditutup, baru muncul lagi setelah sekian hari). Yang sudah daftar nggak dikasih popup lagi di browser yang sama.
- **Teks popup**: semua ada di `kupon` (judul, label, pesan error, dll.).
- **Alamat Google Sheet**: `data/situs.json` → `endpointNewsletter`. Fungsinya `api/situs.js` (lihat **Fungsi server**). Tiap pendaftar masuk sebagai satu baris di tab **Newsletter**: Tanggal, Full Name, Email, Sumber (`/panduan/ · popup kupon 15%`), dan Kode Kupon yang dia dapat. Fungsi itu yang nentuin kodenya: jawabannya `{"ok": true, "kupon": "KODE"}`.
- **Cek email**: formatnya dicek dulu di browser; salah ketik domain populer (`gmial.con`, `yaho.com`, …) ditanyain "Maksudnya …@gmail.com?"; lalu dicek lagi oleh Google Sheet. Kuponnya baru muncul kalau datanya benar-benar tersimpan. Formulir juga punya jebakan bot (kolom `website` yang tersembunyi).
- **Domain email harus bisa nerima email**: sebelum dikirim, domainnya (bagian setelah @) dicek ke DNS publik Google (`dns.google`). Domain yang nggak ada (`budi@eekjf.com`) atau sengaja nggak nerima email (`@example.com`) ditolak. Kalau DNS-nya lagi gangguan, emailnya tetap diterima biar pengunjung asli nggak kejebak.
- **Email sementara (temp mail) ditolak**: dicek ke daftar ±10 rb domain di `assets/data/email-sementara.txt` (sumber: [disposable-email-domains](https://github.com/disposable-email-domains/disposable-email-domains), CC0) plus kata kunci seperti `tempmail`, `10minute`, `yopmail`. Daftarnya baru diunduh browser pas popup kebuka. Layanan temp mail sering bikin domain baru, jadi perbarui daftarnya sesekali: `node alat/update-email-sementara.js`, lalu build & push.
- **Buat ngecek tampilannya**: buka `/panduan/?kupon`. Popup langsung muncul walau browser sudah pernah nutup/daftar, dan nutup/daftar di mode ini nggak dicatat browser. Kalau popup aslinya nggak muncul lagi di browser kamu (karena pernah ditutup/daftar), hapus ingatannya lewat Console (F12): `localStorage.removeItem('harinesia-kupon')`. Kalau beneran dikirim, datanya ikut masuk ke Sheet, jadi hapus barisnya setelah tes.

### Bikin & ganti kode kupon (`/buat-kupon/`)

Halaman internal buat ganti kode kupon tanpa build atau push:

1. **Bikin kode baru**: atur awalan (mis. `HARI15`), panjang bagian acak, jumlah kode, tanda hubung, dan hindari huruf yang gampang ketuker (0/O, 1/I/L). Kodenya dibikin di browser (`crypto.getRandomValues`).
2. **Daftarkan kodenya di Lynk.id** sebagai kupon diskon 15%.
3. Isi **PIN**, klik **Jadikan kode aktif** di kode itu. Kodenya ditambah sebagai baris baru di tab **Kupon** di Google Sheet, dan pendaftar berikutnya langsung dapat kode itu. Tombol **Cek kode aktif** nunjukin kode yang lagi dipakai.

- **PIN** disetel di environment variable Vercel (`KUPON_PIN`, minimal 8 karakter) dan nggak pernah ada di kode website. Setelah 10 kali salah PIN, halaman ini dikunci 10 menit. PIN diingat browser selama tab-nya masih terbuka.
- Kode aktif juga bisa diganti langsung di Sheet: tambah baris di paling bawah tab **Kupon**. Riwayat kode yang pernah aktif tetap kelihatan di sana.
- Halaman ini nggak ditautkan dari mana pun dan nggak diindex Google, tapi alamatnya tetap bisa dibuka siapa saja; yang ngelindungin cuma PIN-nya.

### Link pendek (`harinesia.id/ig`, `/tt`, `/yt`, …)

**Aturan: semua link yang disebar (bio, story, chat, iklan, promo, kolaborasi) didaftarkan dulu di `data/link.json`.** Jangan menulis UTM manual di tempat lain.

Daftarnya dilihat di `harinesia.id/daftar-link/`, wajib login sebagai **admin**. Loginnya sama dengan halaman pembeli (`/masuk/`), dan role admin ditentukan di `server/pembeli.js` → `ADMIN` (sekarang cuma `hello@harinesia.id`). HTML-nya cuma kerangka; daftarnya dikirim `/api/akun` sesudah role-nya dicek di server, jadi jangan pernah menulis isi daftar di HTML atau JS. Coba di PC: `node alat/server-lokal.js contoh`, lalu buka `/masuk-contoh/?admin`.

**Tambah link:**

1. Tambah satu baris di `data/link.json`:

   ```json
   { "kode": "ramadan", "kelompok": "Promo", "nama": "Promo Ramadan", "pasang": "Story dan caption selama promo", "tujuan": "/panduan/", "source": "instagram", "medium": "story", "campaign": "ramadan-2027", "dibuat": "2027-02-10" }
   ```

2. `node build.js`. Build berhenti kalau kodenya bentrok dengan halaman lain, dobel, tujuannya nggak ada, atau UTM-nya sama persis dengan link lain.
3. Commit dan push. Link aktif sesudah deploy selesai.

| Isian | Aturan |
|---|---|
| `kode` | pendek, huruf kecil, gampang disebut. Yang sudah disebar jangan dihapus atau dipakai ulang; kalau promonya selesai, ganti `tujuan`-nya saja |
| `source` | nama tempatnya, selalu sama: `instagram`, `tiktok`, `youtube`, `threads`, `facebook`, `whatsapp`, `meta` (iklan Meta). Jangan `ig` atau `fb` |
| `medium` | jenis tempatnya: `bio`, `story`, `deskripsi`, `halaman`, `chat`, `dm`, `paid` (iklan) |
| `campaign` | wajib buat iklan dan promo, mis. `ramadan-2027` |
| `content`, `term` | opsional, buat membedakan versi |

- **Satu tempat, satu link.** Promo yang dipasang di story dan di TikTok butuh dua kode (mis. `ramadan-ig`, `ramadan-tt`), supaya kelihatan mana yang jalan.
- **Meta Ads** pakai "Salin link panjang": isinya sama, tapi langsung ke halaman tanpa redirect.
- Parameter lain yang dibawa pengunjung (`fbclid`, `uid` afiliasi) ikut diteruskan. UTM dari daftar selalu menang atas `utm_source=ig` yang ditempel Instagram sendiri.
- Cara kerja: `vercel.json` (`rewrites`) mengirim alamat satu kata yang bukan halaman ke `api/link.js`, yang menjawab redirect 302. Tes: `node alat/uji-link.js` (link) dan `node alat/uji-akun.js` (kunci admin).
- Repo GitHub ini publik, jadi isi `data/link.json` tetap bisa dibaca orang di sana, walau halamannya sudah dikunci login. Jangan tulis hal rahasia.

### Statistik pengunjung (Umami + GA4) & survei "kenapa belum beli"

Dua alat statistik, dua-duanya dapat event yang sama:

- **Umami** (cloud.umami.is, akun `hello@harinesia.id`, region EU, tanpa cookie): dashboard simpel buat dilihat sehari-hari. ID: `data/situs.json` → `umamiWebsiteId`.
- **Google Analytics 4 lewat Google Tag Manager** (`gtmId` = `GTM-TR2NCHL3`): GA4 diatur di dalam GTM, bukan di kode website. GA4 pakai cookie (sudah disebut di Kebijakan Privasi). GTM dimuat setelah halaman selesai tampil biar website tetap cepat, dan tiap event juga dikirim ke `dataLayer` dengan nama pakai garis bawah (`klik_beli`, `sampai_bagian`, …) karena GA4 nggak nerima tanda hubung.

Statistik cuma jalan di `domainStatistik` (`harinesia.id`), jadi tes di komputer sendiri nggak ikut kehitung; di localhost tiap event ditampilin di Console (F12) sebagai `[statistik] …`. Halaman `/buat-kupon/` sengaja nggak dihitung. Buat ngetes GTM dari komputer sendiri, pakai **Preview** di GTM dengan alamat lokal (GTM nambahin `?gtm_debug=…`, dan mode itu kebawa ke halaman berikutnya).

**Asal pengunjung.** Pasang link pendek di tiap sosmed, mis. `harinesia.id/ig` (lihat **Link pendek**). UTM-nya ditambahkan otomatis.

Asalnya dicatat sekali pas pertama masuk dan dibawa ke halaman berikutnya selama tab-nya kebuka (jadi yang masuk lewat Home terus beli di Panduan tetap kecatat). Tanpa `?utm_source`, asal ditebak dari browser bawaan TikTok/Instagram/Facebook, lalu dari situs asalnya; kalau nggak ketahuan, `langsung`.

**Pengunjung dari iklan** dihitung dari Umami, bukan GA4: di Kampanye 01, GA4 mencatat kurang dari setengahnya. Filter Umami: Query contains `utm_source=meta`, lalu Referrer contains `facebook` atau `instagram`. Ini jumlah pengunjung; buat ordernya lihat **Asal order**.

**Event** (Umami → Events, GA4 → Reports → Engagement → Events; tiap event bawa properti `sumber` = asal pengunjung):

| Event | Properti | Artinya |
|---|---|---|
| `sampai-bagian` | `bagian` (tebak, contoh, resep, isi, kurikulum, buat-siapa, tentang, harga, faq) | sampai mana orang baca |
| `klik-beli` | `tombol` (header, hero, harga, penutup, bar-bawah, popup-kupon) | klik "Beli sekarang"; bandingkan jumlahnya dengan pesanan di Lynk.id |
| `klik-wa` | `tombol` (header, hero, paket, custom, penutup, bar-bawah) | klik tombol WhatsApp di `/rate-card/` |
| `buka-faq` | `tanya` | pertanyaan FAQ yang dibuka, biasanya itu keraguan pengunjung |
| `kupon-muncul`, `kupon-tutup`, `kupon-daftar` | | popup kupon |
| `kupon-ditolak` | `alasan` (nama-kosong, format-email, temp-mail, domain-mati, gagal-kirim) | kenapa daftar kupon gagal |
| `survei-muncul`, `survei-tutup`, `survei-jawab` | `momen`, `alasan` | survei "kenapa belum beli" |

**Survei "kenapa belum beli"** (`data/panduan.json` → `survei`): kartu kecil di pojok bawah dengan satu pertanyaan, "Apa yang bikin kamu belum beli?". Muncul sekali di salah satu momen: 30 detik setelah bagian Harga kelihatan tanpa klik Beli (`setelah-harga`), 8 detik setelah sampai bagian penutup (`penutup`), atau pas pengunjung balik lagi setelah klik Beli tapi nggak jadi bayar (`balik-dari-checkout`). Jawabannya anonim dan masuk ke tab **Survei** di Google Sheet (lewat fungsi yang sama) plus event `survei-jawab` di Umami. Cek tampilannya di `/panduan/?survei` (nggak dicatat di statistik).

### Asal order: dari iklan mana

Lynk nerima UTM di link checkout tapi nggak ngirimnya balik (di webhook dan export selalu "Direct"), jadi dicatat sendiri:

1. Pengunjung datang lewat link ber-UTM. Situs mengingatnya 90 hari di cookie `harinesia-asal`. Iklan (`utm_medium=paid`) nggak ditimpa kunjungan biasa.
2. Link beli selalu membawa UTM itu ke Lynk.
3. Tombol bayar di Lynk ditekan: tag GTM `Lynk - Kirim UTM waktu bayar` mengirim UTM dan kode acak dari email pembeli ke tab **Asal Bayar**.
4. Order sukses masuk dengan email yang sama: UTM-nya ditulis lengkap di tab **Order Lynk** kolom U dan di notif Telegram (📍), mis. `utm_source=meta&utm_medium=paid&utm_campaign=promo-v3&utm_content=video-a`.

`utm_source=langsung` = buka harinesia.id langsung, tanpa link ber-UTM. `Tanpa UTM` = checkout dibuka tanpa lewat harinesia.id. `Tidak terbaca` = skripnya nggak jalan, mis. diblokir browser. Orang yang lihat iklan di satu perangkat lalu beli di perangkat lain nggak ketahuan iklannya.

**Di GTM (sekali saja).** Pakai container yang sama, `GTM-TR2NCHL3`, dengan syarat domain:

- Tag `Lynk - Kirim UTM waktu bayar` (**Custom HTML**, isinya salinan `alat/gtm-lynk.html`), cuma jalan kalau Page Hostname = `lynk.id`.
- `GA4 - Tag Google` dan `Meta Pixel - Base` dikasih pengecualian: nggak jalan kalau Page Hostname = `lynk.id`. Pixel yang sama sudah dipasang langsung di Lynk, jadi tanpa ini kunjungannya kehitung dobel. Tag baru yang jalan di semua halaman juga perlu pengecualian ini.

Container ID-nya diisi di Lynk → Settings → Advance Settings → Google Tag Manager (kalau produknya punya GTM sendiri di tab Integrations, yang itu yang dipakai).

Status: aktif sejak 31 Des 2026 (GTM versi 5). Kodenya di `server/asal.js`, tesnya `node alat/uji-asal.js`.

**Cara baca order per iklan.** Buka tab **Order Lynk**, saring kolom U yang berisi `utm_campaign=<nama kampanye>`, lalu bedakan videonya lewat `utm_content`. Jadi satu video butuh satu link sendiri.

- Kolom U kosong = order dari sebelum 31 Des 2026 13:15, waktu pencatatannya belum ada.
- Order dengan `utm_campaign=tes-pelacakan` itu percobaan, jangan dihitung sebagai penjualan.
- **Asal Bayar** cuma catatan perantara, termasuk orang yang menekan tombol bayar tapi nggak jadi beli. Jangan dihapus dan jangan dihitung sebagai order. Kolom "Kode email" dipakai buat mencocokkan UTM dengan ordernya: email yang sama selalu jadi kode yang sama.
- Kartu URL Param Overview dan Order Source di Lynk nggak lengkap, jadi pakai kolom U.

**Tes ulang** (mis. sesudah mengubah tag): di GTM klik **Preview**, isi link iklan di **harinesia.id** (bukan link Lynk), klik "Beli sekarang", bayar pakai voucher, lalu cek kolom U. Total akhirnya jangan Rp0, karena order Rp0 lewat jalur lain di Lynk.

### Meta Pixel: situs dan Lynk

Pixel "Harinesia Pixel", ID `1533698891934859`, dipasang di dua tempat:

| Tempat | Cara pasang | Event |
|---|---|---|
| harinesia.id | lewat GTM, bukan di kode situs | `PageView` (tag `Meta Pixel - Base`), `InitiateCheckout` waktu klik Beli (tag `Meta Pixel - InitiateCheckout`, trigger `klik_beli`) |
| lynk.id | fitur bawaan Lynk: Settings → Advance Settings → Facebook Pixel | `PageView`, `ViewContent`, `InitiateCheckout` waktu tekan Buy, `Purchase` waktu pembayaran sukses |

- `Purchase` dikirim Lynk dari servernya (Conversions API), jadi Lynk butuh **Pixel Access Token**, bukan cuma ID. Token dibuat di Events Manager → dataset → Settings. **Token itu rahasia: tempel di Lynk saja, jangan di chat, README, atau file lain.**
- `lynk.id` dan `harinesia.id` harus ada di **Allow list** dataset itu.
- `InitiateCheckout` datang dari dua tahap berbeda (klik Beli di situs, tekan Buy di Lynk). Waktu baca laporan Meta, bedakan keduanya.
- Jumlah `Purchase` di Meta bisa lebih sedikit dari order sebenarnya. Patokannya tab Order Lynk.
- Pixel lain (`420009169767777`) yang kelihatan di halaman Lynk bukan punya kita, biarkan.
- `AddToCart` nggak muncul, karena tombol Beli langsung ke halaman checkout tanpa keranjang.
- Pixel dan GTM di Lynk itu fitur akun PRO. Lynk nggak menyediakan event Purchase buat GTM, jadi Purchase tetap lewat fitur bawaannya.
- Buat ngetes: salin Testing Code dari Events Manager → Test events, tempel di kolom test Lynk, hapus lagi sesudah selesai.
- Yakin Pixel jalan = event-nya muncul di Events Manager, bukan cuma `fbq` ada di halaman.

### Setelah semua placeholder diisi

Output `node build.js` menampilkan jumlah placeholder yang tersisa per halaman. Setelah nol, set `"sorotPlaceholder": false` di `situs.json`.

## Lihat di komputer sendiri

```bash
node build.js --watch
node alat/server-lokal.js       # http://localhost:8080, cuma bisa dibuka dari PC ini dan menolak .env
node alat/server-lokal.js contoh  # halaman pembeli jalan penuh dengan data palsu; emailnya tampil di /email-uji/
node alat/server-lokal.js contoh beta  # sama, ditambah versi beta yang belum dirilis (laporan/isi-paket/beta-draf.json); email pengumumannya di /email-beta/
# buka http://localhost:8080/panduan/
```

## Warna, animasi, dan performa

- Warna ada di `assets/css/style.css` bagian `:root`:
  - `--accent: #cf3c4b` untuk tombol dan label, selalu dengan teks putih (kontras 4,8:1, lolos standar WCAG AA).
  - `--accent-soft: #e75562` adalah merah topeng logo versi lembut, untuk caption, hiasan, dan teks merah di latar gelap.
  - Kuning cuma dipakai untuk sorotan placeholder.
- Animasi: elemen muncul saat discroll, caption dicap, maskot berkedip, video di hero (lihat "Video di hero"), playhead "Resep 60 detik", angka statistik naik, dan FAQ & kartu tebak yang buka/tutup dengan tinggi memanjang/menyusut halus. Animasi di bagian yang sedang di luar layar otomatis dijeda.
- Hover sengaja sedikit dan cuma di elemen yang bisa diklik (tombol, menu, kartu tebak, kartu video, FAQ). Isi kartu nggak pernah digeser. Hover cuma aktif di perangkat yang punya kursor.
- Semua gerak mati kalau pengunjung mengaktifkan "kurangi gerakan" di perangkatnya. Klip di hero juga nggak diputar sendiri (cukup ketuk buat muter).
- Supaya ringan di Android, header nggak pakai efek blur dan nggak ada animasi dekoratif yang jalan terus.

## Angka yang perlu dicek berkala

Angka akun di `data/situs.json` → `statistik` (likes & jumlah video TikTok, views Short terbanyak), plus `views` di tiap video. Semua per **22 November 2026**. Ubah juga `statistik.tanggal` saat memperbarui.

## Sebelum pindah ke domain final

- [ ] Di `situs.json`: isi `"domain": "https://domain-asli.com"` (untuk og:image & canonical) dan set `"bolehDiindexGoogle": true`. Sekarang skor SEO Lighthouse 63 hanya karena halaman sengaja di-noindex.
- [ ] Isi `linkBeli` dan semua placeholder.
- [ ] Minta klien membaca `/privasi/` dan `/syarat/`, terutama bagian **Pengembalian dana** (sekarang: pembelian final, kendala teknis dibantu). Ini draf yang ditulis dari cara situs bekerja, bukan nasihat hukum.

## Fungsi server (`api/`): bot Telegram, formulir, notif order Lynk

Pengganti Apps Script. Jalan di Vercel, datanya tetap di Google Sheet yang sama, semua rahasia ada di environment variable Vercel.

| Alamat | Isinya | Pengamannya |
|---|---|---|
| `/api/situs` | newsletter & kupon, `/buat-kupon/`, survei, afiliasi | PIN (kupon), pemeriksaan isi, jebakan bot |
| `/api/telegram` | perintah dan tombol bot, kiriman `telegram.py` / `sheet_script.py` dari PC | `TELEGRAM_WEBHOOK_SECRET` |
| `/api/lynk` | order Lynk yang sudah dibayar → tab `Order Lynk`, email welcome (`EMAIL_WELCOME`: mati, uji, nyala), notif Telegram + tombol "Chat WA" | tanda tangan Lynk (`LYNK_MERCHANT_KEY`) |
| `/api/link` | redirect link pendek dari `data/link.json` | tujuannya cuma dari daftar |
| `/api/pengingat` | pengingat video Drafted, tiap hari antara 19:00 dan 19:59 WIB (Vercel Cron) | `CRON_SECRET` |

**Berhenti dapat email pengumuman.** Email pengumuman (sekarang: `beta` di `server/email.js`) wajib punya link berhenti dari `sandi.linkBerhenti(email)`. Link-nya membuka `/berhenti-email/`, dan sesudah tombolnya diklik tanggalnya ditulis di tab Order Lynk **kolom V, judulnya harus "Berhenti email"** (tanpa judul itu, tidak ada yang ditulis). Alat kirim pengumuman wajib melewati email yang `berhenti` di `order.semuaOrder()`. Email akses dan password tetap dikirim.

**Environment variable:** `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_WEBHOOK_SECRET`, `KUPON_PIN` (min. 8 karakter), `CRON_SECRET`, `SHEET_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON`, `LYNK_MERCHANT_KEY` (muncul di Lynk setelah URL webhook disimpan). Setelah mengubah salah satunya, deploy ulang. Salinannya ada di `.env` folder ini (tidak ikut ke Git); yang dipakai situs tetap yang di Vercel.

- Sheet harus di-share ke email service account sebagai **Editor**.
- Sapaan di tombol "Chat WA" = baris ber-ID `order` di tab **Admin Template**.
- Tab tersembunyi **Bot Data** dibuat otomatis: catatan video terkirim, order yang sudah dinotif, dan hitungan PIN salah. Jangan dihapus.
- Kolom link di tab **Afiliasi** (L:N) sekarang rumus, jadi terisi sendiri begitu UID diisi.
- Tes: `node alat/uji-api.js`, `node alat/uji-link.js`, `node alat/uji-akun.js`, `node alat/uji-order.js`, `node alat/uji-asal.js`, `node alat/uji-unggah.js`, dan `node alat/uji-sandi.js` (offline, tidak menyentuh data asli). Pasang: `alat/siapkan-env.js`, lalu `alat/pasang-bot.js`.

**Satu bot dengan mesin produksi (29 Des 2026):** situs dan mesin (`D:\Work-or-ticket\kantor-agent`) memakai `@harinesia_agents_bot`. Bot itu **tidak boleh punya webhook**: mesin yang membaca pesannya, lalu meneruskan perintah dan tombol situs ke `/api/telegram`. Jadi `/ide`, `/sisa`, `/template`, dan tombol Published baru dijawab saat PC menyala (Telegram menahannya maksimal 24 jam); notif Lynk, pengingat, dan formulir tetap 24 jam. Berlaku sesudah `node alat/pasang-bot.js satu`; kembali ke dua bot: `pisah`.

**Status (28 Des 2026):** bot Telegram dan semua formulir situs jalan di Vercel. Notif Lynk aktif begitu `LYNK_MERCHANT_KEY` terisi. Apps Script lama tinggal dimatikan setelah semuanya terbukti jalan.

## Deploy

Build command: `node build.js`. Output/publish directory: root folder (`.` atau `/`).

- **Netlify:** lewat Git, `netlify.toml` sudah mengatur build. Lewat app.netlify.com/drop, jalankan `node build.js` dulu lalu seret folder ini.
- **Cloudflare Pages:** isi build command `node build.js` dan output directory `/`. Bisa juga "Upload assets" setelah build lokal.
- **Vercel:** `vercel.json` sudah berisi `buildCommand`. Pilih framework "Other".

Folder `data/`, `src/`, `alat/`, `build.js`, `brief-harinesia.md`, dan `README.md` ikut terunggah. Isinya nggak rahasia, tapi pindahkan brief kalau nggak mau bisa diakses publik.

## Struktur

```
data/          konten (JSON), yang diedit sehari-hari
src/           template HTML (teks.js, bagian.js, halaman/*.js)
build.js       pembuat HTML
api/, server/  fungsi Vercel (bot Telegram, formulir, notif Lynk)
alat/          skrip pembantu: potong klip video hero (Python), daftar temp mail, tes & pasang bot (Node)
assets/        css, js, font Poppins, gambar WebP, klip video (assets/video/)
index.html, panduan/index.html, 404.html   hasil build
```

## Aset

- Thumbnail video dari YouTube Shorts @harinesia_id, dikonversi ke WebP. Klip di hero (`assets/video/`) dipotong dari Shorts yang sama pakai `alat/klip-video.py`.
- Logo topeng, favicon, dan maskot (termasuk di bagian "Kenalan dulu") berupa SVG yang digambar ulang dari avatar Harinesia, jadi tetap tajam di ukuran berapa pun.
- Font Poppins (SIL Open Font License), di-host sendiri, subset latin. Ikon sosial dari Simple Icons (CC0).

## Hasil cek (28 Okt 2026)

Lighthouse 12 mobile, server lokal:

| | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|
| `/panduan/` | 99 | 100 | 100 | 100 |
| `/` | 99 | 100 | 100 | 100 |

Simulasi Android (CPU 4× lebih lambat, layar 360 px, scroll satu halaman Panduan sambil klip di hero jalan): frame p95 8,4 ms, 0% frame tersendat.

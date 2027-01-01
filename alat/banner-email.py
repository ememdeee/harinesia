# Membuat banner email dari HTML di bawah: assets/img/email-umum.jpg, email-update.jpg, dan email-beta.jpg (1200 x 480, tampil 600 x 240).
#   python alat/banner-email.py              semua banner
#   python alat/banner-email.py email-beta   satu banner saja
# Butuh Pillow dan Playwright (python -m playwright install chromium)
# Gambar video ikut aturan situs: hanya animasi baru (No 69 ke atas). Jangan tulis nomor versi di sini, supaya bannernya bisa dipakai lagi.
# Gambar banner beta ada di alat/banner-3d/, hasil render skill beta 3D itu sendiri.
import os, pathlib, sys, tempfile
from PIL import Image
from playwright.sync_api import sync_playwright
AKAR = pathlib.Path(__file__).resolve().parent.parent
MASKOT = '''<svg class="maskot" viewBox="-28 0 170 130"><path d="M30 50C20 42 12 44 4 38M30 62c-10 2-16 9-25 9" fill="none" stroke="#e75562" stroke-width="7" stroke-linecap="round"/><ellipse cx="76" cy="68" rx="58" ry="56" fill="#fff" stroke="#0f1a30" stroke-width="5"/><path d="M42 108c16 10 52 11 68 0" fill="none" stroke="#dde6f1" stroke-width="6" stroke-linecap="round"/><rect x="26" y="38" width="100" height="36" rx="18" fill="#e75562" stroke="#0f1a30" stroke-width="5"/><circle cx="55" cy="56" r="13" fill="#fff" stroke="#0f1a30" stroke-width="4"/><circle cx="97" cy="56" r="13" fill="#fff" stroke="#0f1a30" stroke-width="4"/><circle cx="57" cy="57" r="5.5" fill="#0f1a30"/><circle cx="99" cy="57" r="5.5" fill="#0f1a30"/><circle cx="59" cy="54.500" r="1.800" fill="#fff"/><circle cx="101" cy="54.500" r="1.800" fill="#fff"/><ellipse cx="42" cy="92" rx="10" ry="6" fill="#ffc2cd"/><ellipse cx="110" cy="92" rx="10" ry="6" fill="#ffc2cd"/><ellipse cx="76" cy="97" rx="12" ry="10" fill="#0f1a30"/><ellipse cx="76" cy="102" rx="6" ry="3.500" fill="#ff7a90"/></svg>'''
BANNER = {
    'email-umum': dict(latar='#ffc93c', tag='HARINESIA MOTION', judul='Bikin video<br>animasi sendiri', video=['lubang-hitam', 'tidur', 'uang']),
    'email-update': dict(latar='#ffc2cd', tag='SKILL HARINESIA MOTION', judul='Versi baru<br>udah ada!', video=['kucing-mandi', 'smartwatch', 'ayam']),
    'email-beta': dict(latar='#b9e3ff', tag='HARINESIA MOTION · BETA', judul='Sekarang<br>bisa 3D!', video3d=['kota-malam', 'singa', 'astronaut']),
}
BANNER = {n: b for n, b in BANNER.items() if n in (sys.argv[1:] or BANNER)}
GAYA = f'''@font-face {{ font-family: P; font-weight: 800; src: url("{(AKAR / 'assets/fonts/poppins-800.woff2').as_uri()}"); }}
* {{ box-sizing: border-box; margin: 0; }}
.b {{ position: relative; width: 1200px; height: 480px; overflow: hidden; font: 800 78px/1.08 P; color: #0f1a30; letter-spacing: -2px; background-image: radial-gradient(rgba(15,26,48,.13) 3px, transparent 3.5px); background-size: 34px 34px; }}
.kiri {{ position: absolute; left: 56px; top: 0; height: 480px; width: 640px; display: flex; flex-direction: column; justify-content: center; gap: 20px; }}
.tag {{ align-self: flex-start; padding: 8px 20px; font-size: 24px; letter-spacing: 1.5px; color: #fff; background: #0f1a30; border-radius: 12px; transform: rotate(-2deg); }}
.maskot {{ position: absolute; width: 190px; left: 585px; bottom: -22px; z-index: 5; }}
img {{ position: absolute; width: 196px; height: 348px; object-fit: cover; border: 6px solid #0f1a30; border-radius: 26px; box-shadow: 9px 9px 0 #0f1a30; }}
img:nth-of-type(1) {{ left: 680px; top: 58px; transform: rotate(-8deg); }} img:nth-of-type(2) {{ left: 826px; top: 74px; z-index: 2; }} img:nth-of-type(3) {{ left: 974px; top: 58px; transform: rotate(8deg); z-index: 1; }}'''
def satu(b):
    file = [f'alat/banner-3d/{v}.webp' for v in b['video3d']] if 'video3d' in b else [f'assets/img/v-{v}-540.webp' for v in b['video']]
    gambar = ''.join(f'<img src="{AKAR.as_uri()}/{f}">' for f in file)
    return f'''<div class="b" style="background-color:{b['latar']}"><div class="kiri"><span class="tag">{b['tag']}</span><div>{b['judul']}</div></div>{gambar}{MASKOT}</div>'''
with tempfile.TemporaryDirectory() as d, sync_playwright() as p:
    d = pathlib.Path(d); html = d / 'banner.html'
    html.write_text('<!doctype html><meta charset="utf-8"><style>' + GAYA + '</style>' + ''.join(satu(b) for b in BANNER.values()), encoding='utf-8')
    chrome = p.chromium.launch(); hal = chrome.new_page(viewport={'width': 1200, 'height': 480 * len(BANNER)}); hal.goto(html.as_uri()); hal.evaluate('document.fonts.ready')
    for i, nama in enumerate(BANNER):
        hal.locator('.b').nth(i).screenshot(path=d / 'b.png'); keluar = AKAR / 'assets/img' / (nama + '.jpg')
        with Image.open(d / 'b.png') as g: g.convert('RGB').save(keluar, quality=86, optimize=True, subsampling=0)
        print(keluar.name, round(keluar.stat().st_size / 1024), 'KB')
    sys.stdout.flush(); os._exit(0)   # di PC ini Chromium kadang macet saat ditutup, padahal gambarnya sudah tersimpan

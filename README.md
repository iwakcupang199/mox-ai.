# MOX AI — Personal Workspace

Fondasi website statis untuk workspace AI pribadi, dengan backend gateway terpisah.

## Modul
- Dashboard navigasi responsif
- AI Chat dan endpoint AI generatif melalui backend (aktif setelah Worker + secret provider dikonfigurasi)
- Writer, Coding, dan Data Analyst: sebagian masih berupa kerangka/alat lokal dan belum semuanya memakai model
- Media Studio: brief produksi, bukan editor/render engine
- TikTok Manager untuk akun target @zzzznand0; kalkulasi dan strategi saat ini masih berbasis input/manual, bukan analytics TikTok otomatis
- Tools kalkulator dasar
- Settings untuk preferensi lokal

## Backend AI
Panduan Groq + Cloudflare Worker ada di [api/README.md](api/README.md). API key harus disimpan sebagai Worker Secret, bukan di frontend atau repository.

## Menjalankan
Buka index.html di browser atau aktifkan GitHub Pages dari Settings → Pages → Deploy from a branch → main → /(root). Untuk chat AI sungguhan, deploy backend Worker dan konfigurasi secret provider terlebih dahulu.

## Batasan
GitHub Pages hanya menyajikan website statis. Ia tidak menjalankan backend atau menyimpan secret. Integrasi TikTok resmi, generator gambar, dan editor/render video belum tersedia. Worker awal belum memiliki autentikasi atau rate limiting; tambahkan proteksi sebelum endpoint dibuka untuk publik.

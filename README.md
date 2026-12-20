# MOX AI — Personal Workspace

Fondasi website statis untuk workspace AI pribadi.

## Modul
- Dashboard navigasi responsif
- AI Chat, Writer, Coding (kerangka lokal; belum terhubung ke model)
- Media Studio (brief produksi; bukan editor/render engine)
- Data Analyst (kerangka analisis)
- TikTok Manager untuk akun target @zzzznand0 (input manual; belum ada analytics API)
- Tools kalkulator dasar
- Settings untuk preferensi lokal

## Menjalankan
Buka `index.html` di browser atau aktifkan GitHub Pages dari Settings → Pages → Deploy from a branch → main → /(root).

## Batasan dan keamanan
Versi ini belum memiliki backend, autentikasi, penyimpanan cloud, AI generatif, analytics TikTok otomatis, generator gambar, atau editor/render video. Untuk AI sungguhan, buat backend yang menyimpan API key sebagai environment secret; jangan pernah commit API key ke repository atau frontend.

## Roadmap
1. Backend AI gateway + secret management.
2. Riwayat chat dan workspace persistence.
3. Writer/Coding/Data tools dengan model AI.
4. Media pipeline untuk image/video dengan layanan yang sesuai.
5. Integrasi analytics TikTok resmi/partner yang memiliki izin.
6. Testing, aksesibilitas, dan deployment hardening.

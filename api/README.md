# MOX AI API

Backend API pusat untuk proyek pribadi MOX AI. Starter ini bisa dijalankan sebagai Cloudflare Worker.

## Endpoint
- GET /health — status API dan apakah koneksi AI sudah dikonfigurasi.
- POST /v1/tools/calculate — body JSON: {"a":12,"b":5,"op":"*"}.
- POST /v1/text/outline — body JSON: {"topic":"Ekonomi Islam","brief":"..."}.
- POST /v1/tiktok/metrics — body JSON: {"views":1000,"likes":80,"comments":5,"shares":10}. Menghasilkan engagement rate dari input manual.
- POST /v1/ai/chat — body JSON: {"message":"Halo"}. Memerlukan penyedia AI kompatibel OpenAI.

## Deploy
1. Buat akun Cloudflare, buka Workers & Pages, lalu buat Worker bernama mox-ai-api.
2. Salin isi worker.js ke editor Worker dan deploy.
3. Untuk mengaktifkan route AI, buka Settings → Variables and Secrets:
   - AI_API_URL: URL endpoint chat-completions penyedia AI.
   - AI_API_KEY: simpan sebagai Secret, bukan variable biasa.
   - AI_MODEL: nama model yang didukung.
4. Tes GET /health pada URL Worker.

## Keamanan dan batasan
- Jangan pernah menaruh API key di index.html atau GitHub.
- Starter ini belum memiliki autentikasi, rate limiting, atau pembatasan pemakaian; jangan buka untuk publik/produksi sebelum proteksi ditambahkan.
- CORS * bukan autentikasi.
- Route TikTok hanya menghitung data yang dimasukkan manual; bukan integrasi resmi TikTok.
- Route outline memakai template sederhana; bukan AI generatif.
- MOX API ini belum menjadi model AI sendiri. Route AI meneruskan permintaan ke penyedia model yang dikonfigurasi.
- Paket gratis Cloudflare dan penyedia AI dapat memiliki batas penggunaan atau biaya.

## Pengembangan berikutnya
Tambahkan autentikasi, rate limiting, validasi skema yang lebih ketat, logging tanpa menyimpan data sensitif, lalu hubungkan frontend MOX AI ke endpoint ini.

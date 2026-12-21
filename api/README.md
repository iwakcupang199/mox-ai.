# MOX AI API

Backend Cloudflare Worker untuk AI Groq dan koneksi TikTok resmi.

## Groq (sudah diuji sebelumnya)
Cloudflare Worker → Settings → Variables and Secrets:
- `AI_API_URL` = `https://api.groq.com/openai/v1/chat/completions`
- `AI_API_KEY` = Groq API key (Secret)
- `AI_MODEL` = `openai/gpt-oss-120b`

## Integrasi TikTok OAuth + Display API

### Syarat wajib dari TikTok
1. Daftarkan aplikasi di [TikTok for Developers](https://developers.tiktok.com/).
2. Tambahkan produk **Login Kit (Web)** dan **Display API**.
3. Ajukan/aktifkan scope `user.info.basic`, `user.info.stats`, dan `video.list`. Scope statistik dan video memerlukan persetujuan TikTok.
4. Daftarkan Redirect URI persis: `https://mox-ai-api.zhxnando.workers.dev/v1/tiktok/callback`.
5. Tunggu review/approval TikTok. Kode MOX AI tidak bisa melewati proses persetujuan platform.

Dokumentasi resmi: [Login Kit Web](https://developers.tiktok.com/doc/login-kit-web/), [Display API](https://developers.tiktok.com/doc/display-api-get-started/), [Scopes](https://developers.tiktok.com/doc/tiktok-api-scopes/).

### Cloudflare Worker configuration
Buat KV namespace, misalnya `MOX_TIKTOK_KV`, lalu di Worker → Settings → Bindings tambahkan:
- Type: **KV namespace**
- Variable name: `TIKTOK_KV`
- Namespace: `MOX_TIKTOK_KV`

Tambahkan Variables/Secrets:
- `TIKTOK_CLIENT_KEY` = Client key dari TikTok Developer (Variable)
- `TIKTOK_CLIENT_SECRET` = Client secret dari TikTok Developer (**Secret**)
- `TIKTOK_REDIRECT_URI` = `https://mox-ai-api.zhxnando.workers.dev/v1/tiktok/callback` (Variable)

Jangan pernah memasukkan Client Secret atau access/refresh token ke GitHub, frontend, screenshot, atau chat. KV menyimpan token di sisi server.

### Routes
- `GET /health` — status konfigurasi AI dan TikTok.
- `GET /v1/tiktok/connect` — mulai OAuth TikTok dengan state anti-CSRF.
- `GET /v1/tiktok/callback` — tukar authorization code dan simpan token di KV.
- `GET /v1/tiktok/status` — status koneksi dan profil.
- `GET /v1/tiktok/analytics` — statistik profil + hingga 20 video publik terakhir yang diizinkan Display API.
- `POST /v1/ai/chat` — chat AI Groq.
- `POST /v1/tools/calculate` — kalkulator.

### Batasan dan keamanan penting
- TikTok hanya mengirim data sesuai scope yang disetujui dan diberikan oleh pengguna. Tidak semua analytics TikTok Studio (misalnya retention/watch time, traffic source, monetization earnings, atau seluruh video) tersedia melalui Display API.
- Endpoint analytics saat ini belum dilindungi autentikasi aplikasi tambahan. Sebelum penggunaan publik, batasi akses Worker dengan Cloudflare Access atau mekanisme autentikasi server-side. CORS bukan autentikasi.
- Jangan membagikan URL endpoint analytics bila belum diproteksi.
- TikTok dapat menolak scope atau aplikasi saat review; tidak ada cara teknis untuk menjamin approval.
- AI dapat menganalisis data yang tersedia dan membantu ide/skrip/strategi, tetapi skor FYP bukan prediksi atau jaminan viral.
- API key Groq dan TikTok Client Secret hanya disimpan sebagai Worker Secrets.


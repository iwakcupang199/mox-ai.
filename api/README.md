# MOX AI API

Backend gateway untuk proyek pribadi MOX AI. Starter ini berjalan sebagai Cloudflare Worker dan meneruskan chat ke provider yang kompatibel dengan OpenAI API.

## Provider Groq (konfigurasi yang disiapkan)

Gunakan nilai berikut pada **Cloudflare Worker → Settings → Variables and Secrets**:

| Name | Value | Jenis |
|---|---|---|
| AI_API_URL | https://api.groq.com/openai/v1/chat/completions | Variable |
| AI_API_KEY | API key Groq yang BARU | **Secret** |
| AI_MODEL | openai/gpt-oss-120b | Variable |

Jangan memasukkan API key ke GitHub, file frontend, atau chat. Key yang pernah ditempel di chat harus di-revoke dan diganti.

## Endpoint
- GET /health — status API dan apakah konfigurasi AI tersedia.
- POST /v1/ai/chat — body JSON: {"message":"Halo"}; meneruskan pesan ke model yang dikonfigurasi.
- POST /v1/tools/calculate — body JSON: {"a":12,"b":5,"op":"*"}.
- POST /v1/text/outline — body JSON: {"topic":"Ekonomi Islam","brief":"..."}; template sederhana, bukan generatif.
- POST /v1/tiktok/metrics — body JSON: {"views":1000,"likes":80,"comments":5,"shares":10}; hitung dari input manual, bukan data TikTok otomatis.

## Deploy dan pengujian
1. Buat Worker bernama mox-ai-api di Cloudflare Workers & Pages.
2. Deploy isi file worker.js.
3. Tambahkan tiga pengaturan Groq di atas; simpan AI_API_KEY sebagai Secret.
4. Buka URL Worker + /health. Hasil yang diharapkan: "ok": true dan "aiConfigured": true.
5. Kirim POST /v1/ai/chat dengan body {"message":"Balas persis: MOX AI AKTIF"}. Respons sukses harus berisi "ok": true dan jawaban model.

Contoh pengujian dari terminal (ganti URL Worker milikmu):
```bash
curl -s https://URL-WORKER-KAMU/health

curl -s https://URL-WORKER-KAMU/v1/ai/chat \
  -H "Content-Type: application/json" \
  -d '{"message":"Balas persis: MOX AI AKTIF"}'
```

## Keamanan dan batasan
- API key provider hanya disimpan sebagai Worker Secret. Jangan pernah commit secret.
- Worker starter ini belum memiliki autentikasi pengguna atau rate limiting. Jangan publikasikan endpoint chat tanpa menambahkan proteksi dan batas pemakaian; CORS bukan autentikasi.
- Route TikTok masih memakai input manual; belum terhubung ke API resmi TikTok.
- Route outline masih template; bukan AI generatif.
- MOX AI menggunakan model Groq sebagai provider; ini bukan model AI yang dilatih sendiri.
- Kuota, batas rate, dan ketersediaan model mengikuti kebijakan Groq.


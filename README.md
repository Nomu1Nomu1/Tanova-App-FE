# Tanova - App (Frontend)

Aplikasi web monitoring hidroponik **Tanova** berbasis **Vue 3** dan **Vite**, terhubung ke Tanova Backend API (`/api/v1`) untuk pemantauan sensor realtime, kontrol aktuator, peringatan, dan diagnosis kesehatan tanaman berbasis AI.

## Fitur Utama

- **Autentikasi & Role-based Access** ([SignInView.vue](src/views/SignInView.vue), [App.vue](src/App.vue))
  - Login dengan username dan password (`POST /auth/login`) serta auto-refresh token (`POST /auth/refresh`) saat `401` di [api.js](src/services/api.js).
  - Pemisahan tampilan untuk `admin` ([AdminView.vue](src/views/AdminView.vue)) dan pengguna operasional (`operator` / `viewer`).
- **Dashboard Perangkat** ([DashboardView.vue](src/views/DashboardView.vue))
  - Metrik realtime (pH larutan, EC/TDS, suhu air, level tangki) melalui SSE (`/dashboard/stream`) dengan fallback polling tiap 5 detik.
  - Kontrol mode **Otomatis / Manual** dan pompa air, status kalibrasi sensor, daftar peringatan & tambah aturan peringatan ([AddAlertModal.vue](src/components/AddAlertModal.vue)), ekspor CSV, serta kartu **Diagnosis AI Tanaman** terbaru (dari kamera ESP32 maupun upload manual).
- **Manajemen Perangkat** ([TanovaDeviceView.vue](src/components/TanovaDeviceView.vue))
  - Daftar perangkat, pencarian, filter status koneksi (`Terhubung` / `Terputus`), serta pengaturan koneksi ThingsBoard.
- **Tanova AI** ([AiView.vue](src/views/AiView.vue), [aiService.js](src/services/aiService.js))
  - Grafik tren pertumbuhan, prediksi hama & penyakit, galeri riwayat diagnosis dengan pencarian, filter hasil & tanggal, serta pagination (6 item per halaman).
  - Upload foto tanaman langsung (`POST /ai/analyze`) dengan pembatasan role (`admin`/`operator`), format (`JPG`, `PNG`, `WebP`), dan ukuran maksimal `5 MB`.

## Prasyarat

- **Node.js** `^22.18.0` atau `>=24.12.0` (lihat `engines` di [package.json](package.json))
- **Tanova Backend** berjalan dan dapat diakses

## Konfigurasi Environment

Salin [.env-example](.env-example) menjadi `.env`, lalu sesuaikan URL backend:

```env
VITE_API_BASE_URL=http://localhost:3000/api/v1
```

## Menjalankan Aplikasi

```sh
# 1. Install dependencies
npm install

# 2. Jalankan mode development (Vite)
npm run dev

# 3. Build untuk production
npm run build

# 4. Preview hasil build
npm run preview
```

## Linting & Formatting

```sh
# Jalankan oxlint dan eslint
npm run lint

# Format kode di src/
npm run format
```

## Struktur Proyek

```text
Frontend/Tanova-App-FE/
├── public/tanova-logo.png      # Favicon / logo aplikasi
├── src/
│   ├── assets/                 # Ikon SVG, gambar contoh, dan tokens.css
│   ├── components/             # AppLayout, TanovaDeviceView, modal, dan komponen UI
│   ├── services/               # api.js, aiService.js, aiMappers.js
│   ├── views/                  # SignInView, DashboardView, AiView, AdminView, ProfileView
│   ├── App.vue
│   └── main.js
├── index.html
└── package.json
```

# Duitku — Catatan Keuangan Pribadi

Aplikasi pencatatan pemasukan & pengeluaran dengan dashboard ringkasan, grafik
per kategori, arus kas 6 bulan, dan riwayat transaksi yang bisa difilter.

Dibangun ulang dari Next.js menjadi **React + Vite** supaya jauh lebih ringan,
dengan API **Express + Prisma** dan database **SQLite** lokal (tanpa perlu
menjalankan server database terpisah). Versi Android dibungkus **Capacitor**
dan berjalan **offline** — data transaksi disimpan di perangkat lewat
`localStorage`, jadi APK bisa dipakai tanpa server.

## Fitur

- Registrasi & login (online: sesi JWT cookie; APK: akun lokal perangkat).
- Catat pemasukan/pengeluaran beserta kategori, tanggal, dan catatan.
- Edit dan hapus transaksi dengan dialog konfirmasi.
- Ringkasan saldo, total pemasukan, dan total pengeluaran.
- Donut chart pengeluaran per kategori + insight cepat.
- Bar chart arus kas 6 bulan terakhir.
- Filter transaksi berdasarkan jenis, bulan, dan pencarian teks.
- UI premium bertema gelap "nocturne" (glassmorphism, aksen emerald-gold), sidebar desktop, app bar + bottom navigation ala Android, dan dukungan `prefers-reduced-motion`.
- APK Android dengan ikon & splash screen Duitku.

## Teknologi

| Bagian    | Stack                                                        |
| --------- | ------------------------------------------------------------ |
| Frontend  | React 19, Vite 7, TypeScript, Tailwind CSS 4, React Router 7 |
| Chart     | Recharts (dimuat lazy untuk bundle awal kecil)               |
| Ikon      | lucide-react                                                 |
| Backend   | Express 4, Prisma 6, SQLite                                  |
| Auth      | jose (JWT), bcryptjs, cookie-parser                          |
| Validasi  | zod                                                          |
| Android   | Capacitor 7, Gradle 8.11, Android SDK 35                     |

## Struktur

```text
catatan-keuangan/
├─ server/index.js          # API Express (auth, transaksi, statistik)
├─ prisma/schema.prisma     # Model User, Category, Transaction (SQLite)
├─ src/
│  ├─ components/           # Halaman auth, dashboard, chart, modal, list
│  ├─ context/AuthContext   # Status sesi & logout
│  ├─ lib/
│  │  ├─ api.ts             # Pilih mode online / offline
│  │  └─ offlineApi.ts      # API lokal (localStorage) untuk APK
│  ├─ App.tsx               # Routing + route guard
│  ├─ main.tsx
│  └─ index.css             # Tailwind theme (paper, moss, clay)
├─ android/                 # Project Capacitor Android
├─ .github/workflows/       # Build APK + GitHub Release otomatis
├─ index.html
└─ vite.config.ts           # Proxy /api -> http://localhost:5177
```

## Menjalankan

```powershell
npm install
npm run db:push
npm run dev
```

- Web (Vite): http://localhost:5173
- API (Express): http://localhost:5177

`npm run dev` menjalankan keduanya sekaligus. Database SQLite otomatis dibuat di
`prisma/dev.db` saat `npm run db:push` pertama kali.

### Build produksi

```powershell
npm run build
npm start
```

`npm run build` menghasilkan folder `dist/`. Server Express akan menyajikan file
statis tersebut sekaligus API di port `5177` (ubah lewat `PORT` di `.env`).

## APK Android (offline)

APK memakai build `--mode offline` (`VITE_OFFLINE=true`). Pada mode ini semua
data (akun, kategori, transaksi) disimpan di `localStorage` perangkat, jadi
aplikasi tidak membutuhkan server sama sekali.

Build APK debug secara lokal:

```powershell
npm run build:apk
cd android
.\gradlew.bat assembleDebug
```

Hasil APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
File siap-install juga disalin ke `release/Duitku-0.4.0-debug.apk`.

Prasyarat build lokal: **JDK 21** dan Android SDK (platform 35 + build-tools).
APK yang dihasilkan adalah *debug-signed* sehingga bisa langsung dipasang di HP
(aktifkan "Install unknown apps"). Untuk Play Store, tambahkan keystore release.

## GitHub Release otomatis

Workflow `.github/workflows/release.yml` akan:

1. Build web (zip) dan APK debug.
2. Mengunggah keduanya sebagai artifact pada setiap run manual.
3. Membuat **GitHub Release** otomatis saat push tag `v*`.

Langkah rilis:

```powershell
git add .
git commit -m "release: Duitku 0.4.0"
git tag v0.4.0
git push origin main --follow-tags
```

Di halaman **Releases** repo akan muncul `Duitku-v0.4.0.apk` dan
`Duitku-web-v0.4.0.zip`. Workflow juga bisa dijalankan manual dari tab
**Actions → Build & Release → Run workflow** (tanpa membuat release).

## Script

| Script                | Fungsi                                         |
| --------------------- | ---------------------------------------------- |
| `npm run dev`         | Jalankan API + Vite sekaligus                  |
| `npm run dev:api`     | Hanya API (watch mode)                         |
| `npm run dev:web`     | Hanya Vite                                     |
| `npm run dev:offline` | Vite mode offline (uji tanpa server)           |
| `npm run build`       | Typecheck + build web                          |
| `npm run build:offline` | Typecheck + build web mode offline           |
| `npm run build:apk`   | Build offline + `cap sync android`             |
| `npm run apk:debug`   | Build APK debug (butuh JDK 21 + Android SDK)   |
| `npm run cap:sync`    | Salin build web ke project Android             |
| `npm run cap:open`    | Buka project Android di Android Studio         |
| `npm start`           | Jalankan server produksi                       |
| `npm run typecheck`   | Cek TypeScript                                 |
| `npm run db:push`     | Sinkronkan schema Prisma ke SQLite             |

## Konfigurasi `.env`

```env
DATABASE_URL="file:./dev.db"
AUTH_SECRET="ganti-dengan-string-acak-yang-panjang"
PORT=5177
```

Gunakan `AUTH_SECRET` yang kuat. File `.env` tidak ikut ter-commit.

## Kembali ke PostgreSQL (opsional)

Skema saat ini memakai SQLite agar ringan. Jika ingin memakai PostgreSQL lagi:

1. Ubah `provider` di `prisma/schema.prisma` menjadi `postgresql` dan tipe
   `amount` menjadi `Decimal @db.Decimal(14, 2)`.
2. Set `DATABASE_URL` ke koneksi Postgres di `.env`.
3. Jalankan `npx prisma db push` (atau `prisma migrate`).

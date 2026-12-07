# NEXORA STAR — Full Integrated Source Package 2.0.0

Paket sumber terpadu V2.0 untuk membangun aplikasi komunitas sosial NEXORA STAR: Android WebView client, Node.js REST API, SQLite, WebSocket realtime, halaman pengguna, Admin Panel, Developer Panel, efek gift sinematik, serta integrasi client LiveKit opsional.

> **Status jujur:** ini adalah paket source yang diperluas dan diperkeras, bukan APK final siap edar atau layanan produksi yang sudah live. Build APK dan uji perangkat membutuhkan URL HTTPS milik pemilik proyek. Voice/audio, push notification, dan top-up uang sungguhan memerlukan layanan dan kredensial eksternal yang belum disediakan.

## Perubahan V2.0

- Efek gift sinematik layar penuh berbasis CSS/Web Animations yang dibuat khusus untuk NEXORA STAR (Star Burst, Rose Bloom, Galaxy Wave, Royal Arrival); tidak memakai aset Saapi Star.
- Katalog gift diambil dari endpoint server sehingga label dan harga UI mengikuti katalog resmi server.
- Kontrol mikrofon dan kamera pada room menggunakan LiveKit Web client (`livekit-client` via esm.sh). Fitur ini memerlukan URL LiveKit, API key/secret, HTTPS, izin perangkat, dan koneksi internet; tanpa konfigurasi, audio/video tidak aktif.
- Riwayat gift personal melalui `GET /api/gifts/history`.
- Pengiriman gift yang ditautkan ke room dibatasi untuk host atau pengguna yang sedang duduk di kursi room.
- Health endpoint melaporkan versi 2.0.0 dan status konfigurasi LiveKit.

## Fungsi yang tersedia pada source

- Registrasi/login berbasis email dan password hash bcrypt; JWT 12 jam.
- Profil pengguna, pencarian, permintaan pertemanan, daftar teman.
- Direct message dan room chat melalui REST + WebSocket.
- Presence online, indikator mengetik, pembuatan room komunitas.
- Live room dengan 8 kursi, klaim/lepas kursi, status kursi realtime via WebSocket, dan chat room realtime.
- Gift katalog (Star, Rose, Galaxy, Crown) dengan harga ditentukan server, dapat dikaitkan ke room dan memicu event animasi ke anggota room/penerima; efek layar saat ini merupakan efek UI orisinal, bukan tiruan SVGA Saapi Star.
- Saldo koin internal, pengiriman gift internal, VIP 1–10 selama 30 hari dengan benefit katalog, ranking. VIP menggunakan koin internal; bukan pembelian uang sungguhan.
- Laporan pengguna, pengumuman, ban/unban.
- Admin: statistik, daftar pengguna, moderasi laporan, pengumuman, perubahan role, penyesuaian koin.
- Developer: audit log, status runtime, jumlah koneksi WebSocket.
- Endpoint token LiveKit dan kontrol client audio/video berbasis LiveKit tersedia; perlu konfigurasi LiveKit/TURN dan uji lintas perangkat sebelum dianggap siap produksi.
- Perubahan password mandiri, pembatasan request sederhana, validasi origin, Helmet, dan service systemd.

## 1. Persiapan server Ubuntu 22.04/24.04

Pasang Node.js 20+, npm, Nginx, SQLite CLI, dan sertifikat TLS. Buat user Linux khusus `nexora`, lalu tempatkan folder proyek di `/opt/nexora-star`.

```bash
cd /opt/nexora-star/server
cp .env.example .env
```

Edit `.env`:

- `JWT_SECRET`: secret acak minimal 32 karakter; gunakan `openssl rand -hex 48`.
- `CORS_ORIGIN`: origin HTTPS situs, misalnya `https://app.domainmu.id` (tanpa slash akhir).
- `DB_FILE`: lokasi database persisten, misalnya `/opt/nexora-star/server/data/nexora.sqlite`.
- Isi LiveKit hanya jika layanan LiveKit benar-benar sudah disiapkan.

Install dan seed:

```bash
npm ci || npm install
npm run seed
npm start
```

Seed membuat akun bootstrap berikut hanya jika belum ada:

- `admin@nexorastar.local`
- `developer@nexorastar.local`
- Password awal keduanya: `ChangeMe123!`

**Wajib:** jalankan seed hanya saat bootstrap, segera login dan ubah password. Jangan biarkan kredensial default di server publik. Akun developer memiliki akses teknis; batasi pemilikannya.

## 2. Nginx + HTTPS

Konfigurasi contoh ada di `deploy/nginx.conf`. Ubah `server_name`, aktifkan TLS memakai Certbot, dan pastikan reverse proxy meneruskan WebSocket. API bind ke `127.0.0.1` agar tidak terbuka langsung ke internet.

## 3. Menjalankan sebagai service

Salin `deploy/systemd/nexora-star.service` ke `/etc/systemd/system/`, sesuaikan user/path, lalu:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now nexora-star
sudo systemctl status nexora-star
journalctl -u nexora-star -f
```

## 4. Android APK

Buka folder `android` di Android Studio. Untuk build, set domain HTTPS milik sendiri:

```bash
./gradlew assembleRelease -PNEXORA_BASE_URL=https://app.domainmu.id
```

Project Android ini membutuhkan Android Gradle Plugin 8.7.3 dan Gradle 8.9+ yang kompatibel. APK release harus ditandatangani dengan keystore milik pemilik aplikasi. Jangan memasukkan keystore atau password signing ke repositori.

**Belum dapat dibuild di lingkungan penyusunan paket ini:** domain VPS belum diberikan dan Gradle wrapper/Android SDK tidak tersedia di sini. Jadi tidak ada klaim APK telah berhasil dibuild atau diuji di perangkat. Instalasi dependensi backend juga belum berhasil diverifikasi di lingkungan penyusunan karena proses `npm install` mencapai batas waktu.

## 5. Backup

Pastikan `sqlite3` terpasang. Jalankan `scripts/backup.sh`; simpan backup terenkripsi di lokasi terpisah dan uji proses restore secara berkala.

## 6. Batas integrasi yang masih memerlukan keputusan/akun eksternal

- **Voice/video:** deploy LiveKit + TURN, isi kredensial, dan integrasikan LiveKit Android/Web client. Endpoint token saja tidak menghasilkan audio.
- **Push notification:** perlu Firebase project, FCM credentials, token device, dan handler Android.
- **Pembayaran/top-up:** perlu payment gateway resmi, webhook signature verification, ledger transaksi idempotent, dan rekonsiliasi. Koin yang ada saat ini hanya saldo internal; bukan uang dan jangan dijual.
- **Skala tinggi:** SQLite cocok untuk awal; migrasi PostgreSQL, Redis/pub-sub, object storage, CDN, monitoring, dan worker diperlukan sebelum beban besar.
- **Operasional:** perlu domain, VPS, backup offsite, monitoring, kebijakan privasi/ketentuan layanan, proses moderasi, dan pengujian keamanan independen.

## 7. Animasi dan VIP

- GIF orisinal `server/public/assets/vip-crown.gif` dan `star-gift.gif` digunakan untuk identitas VIP dan hadiah. UI V1.4 menambahkan layout dashboard responsif, navigasi bagian, panggung room, pilihan gift, dan ikon aplikasi.
- Animasi tambahan berbasis CSS untuk kartu VIP, glow, transisi, dan efek gift room. PWA shell dapat dipasang dari browser Android; cache offline hanya mencakup aset shell, bukan API/chat realtime.
- Sistem room memiliki 8 kursi dengan sinkronisasi status kursi melalui WebSocket.
- Arsip Saapi Star hanya digunakan sebagai referensi arah pengalaman; file SVGA/WebP/MP4 eksklusif tidak disalin. Untuk memakai file animasi dari arsip tersebut, pemilik harus memiliki izin/lisensi yang sesuai dan file perlu diintegrasikan serta diuji satu per satu.
- VIP level 1–10 ditawarkan melalui `/api/vip/plans`; aktivasi 30 hari memotong koin internal.
- Paket ini tidak menyertakan aset Saapi Star; GIF dan efek gift dibuat khusus untuk NEXORA STAR. Efek sinematik CSS bukan mesin SVGA dan tidak diklaim sebagai animasi SVGA asli.

## 8. Pemeriksaan source

Jalankan `npm run check` untuk pemeriksaan statis struktur DOM, aset PWA, dan katalog gift yang harganya ditetapkan server. Pemeriksaan ini bukan pengganti uji runtime, uji keamanan, atau uji perangkat.

## 9. Checklist sebelum rilis publik

- [ ] Domain dan HTTPS aktif; CORS dibatasi ke origin resmi.
- [ ] Secret JWT baru dan password seed diganti.
- [ ] Database persisten, backup dan restore diuji.
- [ ] Firewall hanya membuka SSH, HTTP, HTTPS; SSH diamankan.
- [ ] Admin/developer MFA atau kontrol akses tambahan disiapkan.
- [ ] Uji registrasi, login, chat, room, kursi, gift realtime, moderasi, dan akses lintas role.
- [ ] Uji WebSocket, rate limit, abuse, dan pemulihan setelah restart.
- [ ] Build APK release, sign, uji di beberapa perangkat Android.
- [ ] Voice, push, dan pembayaran hanya diaktifkan setelah integrasi serta pengujian masing-masing.

Saapi Star dipakai sebagai referensi tingkat pengalaman/fitur dan arah visual. Source, merek, dan aset eksklusif pihak lain tidak disalin ke paket ini.

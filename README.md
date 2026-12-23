# Revaldi Chess
**Developer: Rahmad Revaldi — Rev Industri**

Game catur berbasis HTML5, CSS3, dan Vanilla JavaScript tanpa framework.

## Menjalankan
1. Ekstrak file ZIP.
2. Buka `index.html` menggunakan browser modern (Chrome, Firefox, Edge, Safari).
3. Tidak membutuhkan proses build atau instalasi package.

## Fitur
- Mode 2 pemain lokal.
- Mode melawan komputer (tingkat mudah).
- Validasi langkah legal, skak, skakmat, dan stalemate.
- Rokade, en passant, promosi pion.
- Undo, petunjuk langkah, balik papan.
- Riwayat notasi SAN dan ekspor/salin PGN.
- Bahasa Indonesia dan English.
- Tema papan klasik, ocean, dan wood.
- Efek suara sederhana yang dapat dinyalakan/dimatikan.
- Timer sesi, daftar bidak yang tertangkap, dialog akhir permainan.
- Layout responsif untuk desktop, tablet, dan ponsel.

## Catatan
- Font Google Fonts digunakan jika koneksi internet tersedia; fallback font tetap disediakan.
- Seluruh logika permainan dan antarmuka ditulis dengan JavaScript, HTML, dan CSS murni.
- Mode komputer menggunakan pencarian sederhana satu langkah balasan; cocok untuk permainan santai, bukan mesin catur tingkat turnamen.


## Fitur baru
- Bot Easy, Medium, Hard; multiplayer 1 perangkat.
- Login, profil, riwayat, tingkat, leaderboard (tersimpan di localStorage browser ini, bukan server).
- Poin: menang 10/25/50 + bonus cepat (maks. 2x, di bawah 10 menit); remis 30%. Tanpa poin jika memakai Petunjuk/Undo, remis kesepakatan, atau multiplayer.


## Hosting
1. Unggah seluruh isi folder ini (termasuk `sw.js`, `manifest.webmanifest`, `developer.jpg`, ikon) ke Netlify Drop, Vercel, atau GitHub Pages. Semua gratis dan memakai HTTPS.
2. Ganti link sosmed di `SOSMED` pada `app.js`.
3. Opsional: isi `REVIEW_ENDPOINT` di `app.js` (mis. Formspree) agar ulasan pengguna juga sampai ke kamu.
4. Setelah mengubah file, naikkan nama cache `revaldi-v3` di `sw.js` agar pengguna mendapat versi baru.

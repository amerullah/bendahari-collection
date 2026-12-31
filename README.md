# e-Bendahari — Sistem Pengurusan Kutipan & Yuran

Aplikasi web ringan untuk membantu **Bendahari** (persatuan, kelab, komuniti, PIBG, surau/masjid, atau kelas) mengurus kutipan dana, yuran ahli, tunggakan, dan resit rasmi dengan mudah.

## Ciri-Ciri Utama

1. **Papan Pemuka (Dashboard)**
   - Ringkasan jumlah kutipan terkumpul, sasaran keseluruhan, peratus pencapaian, dan pecahan mengikut kaedah bayaran (**Tunai**, **DuitNow QR**, **Online Transfer**).
   - Senarai transaksi terkini dengan akses pantas ke resit.
2. **Tabung & Kutipan**
   - Cipta pelbagai kempen kutipan (cth: Yuran Tahunan, Tabung Kebajikan, Kutipan Majlis).
   - Menyokong kutipan **Kadar Tetap Setiap Ahli** atau **Sumbangan Bebas**.
3. **Ahli & Tunggakan**
   - Pantau status bayaran setiap ahli (**Sudah Bayar**, **Sebahagian**, **Belum Bayar**) bagi mana-mana tabung.
   - Butang **WhatsApp** terbina untuk menghantar peringatan mesra secara automatik dengan baki tertunggak.
4. **Rekod Transaksi & Resit Rasmi**
   - Penjanaan nombor resit automatik (cth: `RES-2026-0001`).
   - Paparan **Resit Rasmi** sedia cetak / simpan sebagai PDF.
   - Carian, penapisan, dan **Eksport CSV** (serasi dengan Microsoft Excel / Google Sheets).
5. **Laporan & Sandaran Data**
   - Penyata ringkasan kutipan sedia cetak untuk mesyuarat AJK / AGM.
   - Tetapan nama organisasi, nama bendahari, dan awalan nombor resit.
   - Data disimpan secara automatik dalam pelayar (`localStorage`) dengan fungsi **Muat Turun & Pulihkan Sandaran (JSON)**.

## Struktur Projek

- `index.html` — Antara muka utama aplikasi
- `css/styles.css` — Gaya paparan moden dan format cetakan (`@media print`)
- `js/store.js` — Pengurusan data, `localStorage`, dan data contoh
- `js/utils.js` — Pemformatan mata wang MYR, tarikh, pautan WhatsApp, dan muat turun fail
- `js/ui.js` — Paparan Papan Pemuka, Tabung, Ahli, Transaksi, dan Laporan
- `js/app.js` — Logik navigasi, borang modal, janaan resit, dan eksport CSV

## Ciri PWA & Cloudflare Pages (Percuma)

- **Progressive Web App (PWA):** Dilengkapi `manifest.webmanifest`, ikon (`icons/`), dan `sw.js` (Service Worker) untuk sokongan **luar talian (offline)** serta pemasangan terus ke telefon/komputer (*Add to Home Screen / Pasang App*).
- **Mesra Cloudflare Pages Free:** 100% fail statik tanpa *build step* dan tanpa pelayan backend (`_headers` disertakan untuk konfigurasi cache PWA yang optimum).

### Cara Deploy ke Cloudflare Pages (Percuma)
1. Log masuk ke [Cloudflare Dashboard](https://dash.cloudflare.com/) -> **Workers & Pages** -> **Create** -> **Pages** -> **Connect to Git**.
2. Pilih repositori GitHub `bendahari-collection`.
3. Tetapan binaan (*Build settings*):
   - **Framework preset:** `None`
   - **Build command:** *(biarkan kosong)*
   - **Build output directory:** `.` (atau `/`)
4. Klik **Save and Deploy**. Aplikasi PWA anda akan terus aktif secara percuma dengan HTTPS!

## Cara Menjalankan Secara Tempatan

Oleh kerana aplikasi ini menggunakan JavaScript ES Modules (`type="module"`), jalankan melalui pelayan web tempatan (local server), contohnya:

- Menggunakan sambungan **Live Server** di VS Code (klik kanan `index.html` -> *Open with Live Server*), atau
- Menggunakan terminal dalam folder projek:
  - `npx serve .` (jika Node.js dipasang), atau
  - `python -m http.server 8080` (jika Python dipasang), kemudian buka `http://localhost:8080`.

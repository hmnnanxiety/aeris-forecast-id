# Aeris Indonesia

Prakiraan PM2.5 per jam untuk 48 kota Indonesia. Next.js menyajikan antarmuka, sedangkan fungsi Python di Vercel menjalankan lima model dari `artifacts/indonesia_pm25_forecaster.joblib`.

## Menjalankan aplikasi

Gunakan Node.js yang mendukung Next.js 16 dan Python 3.12. Dari root proyek, jalankan `npm ci`, instal dependensi Python dengan `python -m pip install -r requirements.txt`, lalu jalankan `npm run dev:all` dari lingkungan Python yang sama. Next.js meneruskan permintaan `/api/*` ke server Python lokal di `127.0.0.1:8000`. Untuk menjalankan keduanya di terminal terpisah, gunakan `python scripts/dev_api.py` dan `npm run dev`.

## Data dan inferensi

`GET /api/forecast?city=Jakarta` mengambil cuaca dan PM2.5 melalui Open-Meteo. `POST /api/forecast` juga menerima objek simulasi. Jika layanan gagal, Aeris menggunakan riwayat kota terdekat dari data uji, menampilkan tanggal arsip, dan menggunakan cuaca arsip pada horizon yang sama. CSV tidak menyimpan arah angin. Dalam mode arsip, model menerima komponen angin yang hilang dan konsentrasi hulu dari CSV, kecuali pengguna menentukan arah angin.

`GET /api/analytics?city=ALL&horizon=1&limit=168` menyajikan metrik nasional, MAE untuk kota dan horizon terpilih, serta deret per jam berdasarkan waktu penerbitan prakiraan. Pilihan semua kota merata-ratakan konsentrasi per jam. Nilai yang hilang ditampilkan sebagai celah pada grafik.

Label pada pembacaan per jam bersifat indikatif. Empat label tampilan menggunakan batas konsentrasi 15, 25, dan 37,5 µg/m³ dari nilai panduan dan dua sasaran antara WHO untuk rerata 24 jam. Nama kategori merupakan interpretasi Aeris. [Tabel WHO](https://www.ncbi.nlm.nih.gov/books/NBK574591/table/ch3.tab6/). ISPU Indonesia dan pedoman WHO memiliki periode penilaian serta definisi tersendiri.

## Pemeriksaan

Jalankan `npm run lint` dan `npm run build`. Versi scikit-learn untuk inferensi mengikuti metadata model (1.6.1).

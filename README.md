# Advokastra Probstat

Dashboard probabilitas dan statistika untuk menganalisis aspirasi mahasiswa UPI Kampus Cibiru. Aplikasi memakai React + Vite, Firebase Authentication, dan Cloud Firestore.

## Setup Firebase

1. Buat Firebase Web App dan Cloud Firestore.
2. Aktifkan Authentication provider **Email/Password** dan **Anonymous**, lalu buat minimal satu akun Email/Password di Firebase Console.
3. Salin `.env.example` menjadi `.env.local`, lalu isi konfigurasi Web SDK.
4. Sediakan kredensial server Firestore melalui `GOOGLE_APPLICATION_CREDENTIALS` atau variabel `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, dan `FIREBASE_PRIVATE_KEY`.
5. Seed data awal:

```sh
npm run seed:firebase
```

6. Deploy `firestore.rules` menggunakan Firebase CLI:

```sh
firebase deploy --only firestore:rules
```

7. Jalankan aplikasi:

```sh
npm run dev
```

Seed command bersifat idempotent dan menyinkronkan koleksi default: dokumen dengan ID sama ditimpa, sedangkan dokumen default lama yang tidak lagi ada pada fixture dihapus. Detail struktur Firestore dan aturan bagi coding agents tersedia di [AGENTS.md](./AGENTS.md).

## Hosting frontend

Aplikasi memakai rute `/`, `/login`, `/signup`, dan `/dashboard`. Saat menyajikan hasil build dari `dist`, atur hosting untuk mengembalikan `index.html` bagi URL yang tidak merujuk ke file agar rute dapat dibuka langsung dan dimuat ulang.

## Akun dan dataset

Pilih **Daftar** di halaman masuk untuk membuat akun Email/Password di Firebase Authentication. Setelah pendaftaran berhasil, aplikasi langsung membuka dashboard.

**Import CSV** dan **Link Sheet** menyimpan dataset ke akun Firebase yang sedang aktif. Impor baru yang berhasil menggantikan dataset tersimpan sebelumnya. Dashboard otomatis memuat dataset tersimpan saat masuk atau memuat ulang, termasuk saat masuk dari perangkat lain.

**Kosongkan** menghapus dataset CSV atau Google Sheets yang sedang ditampilkan dari akun setelah Anda mengonfirmasi. Saat dataset simulasi aktif, **Kosongkan** menutup tampilan demo. Pilih **Dataset Akun** untuk kembali ke dataset tersimpan dari tampilan demo. Pratinjau beranda menggunakan dataset simulasi.

Penyimpanan akun memerlukan aturan `firestore.rules` terbaru. Deploy aturan tersebut dengan perintah pada langkah 6 saat memperbarui aplikasi.

## Impor Data Aspirasi

Gunakan **Import CSV** di dashboard untuk memuat data aspirasi. Untuk data dari Google Forms, ekspor respons sebagai CSV dan sesuaikan kolomnya dengan template sebelum mengimpor.

Untuk Google Sheets, buka **Link Sheet**, tempel tautan yang dapat diakses sebagai pengakses lihat, lalu tinjau pemetaan kolom dan pilih **Simpan ke Akun**. Dashboard memuat baris yang terakhir disimpan. Pilih **Refresh** untuk mengambil dan menyimpan data terbaru dengan pemetaan yang sama.

Kolom `deskripsi` tersedia di template CSV dan bisa dicari di Explorer Dataset. CSV lama tetap bisa diimpor meski kolom ini kosong atau tidak tersedia.

## Ringkasan AI

Di **Pengaturan**, pilih Google Gemini, OpenAI, Anthropic, atau OpenRouter. Masukkan kunci API dan simpan. Model bawaan bisa diganti dengan ID model pilihan. Masukkan kembali kunci setelah memuat ulang halaman atau keluar dari akun.

Di **Overview → Sampel Laporan**, pilih kategori, prodi, atau kombinasinya. **Buat Ringkasan** mengirim statistik kelompok dan hingga 20 cuplikan deskripsi ke penyedia yang dipilih. CSV tanpa deskripsi tetap dapat diringkas berdasarkan statistik.

Ringkasan disimpan di Firestore per akun dan kelompok laporan. Ringkasan yang tersimpan tersedia setelah memuat ulang halaman, dan perubahan laporan hanya memerlukan ringkasan baru untuk kelompok yang terdampak. Deploy aturan Firestore terbaru sebelum menggunakan fitur ini.

## Verifikasi

```sh
npm test
npm run lint
npm run build
```
